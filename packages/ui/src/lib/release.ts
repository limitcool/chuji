export interface ReleaseAssets {
  version: string;
  tag: string;
  releaseUrl: string;
  winX64Msi?: string;
  winArm64Msi?: string;
  winX64Portable?: string;
  winArm64Portable?: string;
  macArm64Dmg?: string;
  macX64Dmg?: string;
  linuxDebX64?: string;
  linuxDebArm64?: string;
  linuxAppImageX64?: string;
  androidApk?: string;
  androidFossApk?: string;
}

const REPO = "limitcool/jiyue";
const LATEST_PAGE = `https://github.com/${REPO}/releases/latest`;
const FALLBACK_VERSION = "0.6.3";

function makeFallback(): ReleaseAssets {
  const v = FALLBACK_VERSION;
  const base = `https://github.com/${REPO}/releases/download/v${v}`;
  return {
    version: v,
    tag: `v${v}`,
    releaseUrl: LATEST_PAGE,
    winX64Msi: `${base}/Jiyue-${v}-x64.msi`,
    winArm64Msi: `${base}/Jiyue-${v}-arm64.msi`,
    winX64Portable: `${base}/Jiyue-${v}-x64-portable.zip`,
    winArm64Portable: `${base}/Jiyue-${v}-arm64-portable.zip`,
    macArm64Dmg: `${base}/Jiyue_${v}_aarch64.dmg`,
    macX64Dmg: `${base}/Jiyue_${v}_x64.dmg`,
    linuxDebX64: `${base}/jiyue_${v}_amd64.deb`,
    linuxDebArm64: `${base}/jiyue_${v}_arm64.deb`,
    androidApk: `${base}/Jiyue-${v}-android.apk`,
    androidFossApk: `${base}/Jiyue-${v}-android-foss.apk`,
  };
}

function buildFromAssetList(
  tag: string,
  releaseUrl: string,
  assets: Array<{ name: string; url: string }>
): ReleaseAssets {
  const version = tag.replace(/^v/, "") || FALLBACK_VERSION;
  const findUrl = (re: RegExp) => assets.find((a) => re.test(a.name))?.url;

  return {
    version,
    tag,
    releaseUrl,
    winX64Msi: findUrl(/-x64\.msi$/i),
    winArm64Msi: findUrl(/-arm64\.msi$/i),
    winX64Portable: findUrl(/-x64-portable\.zip$/i),
    winArm64Portable: findUrl(/-arm64-portable\.zip$/i),
    macArm64Dmg: findUrl(/_aarch64\.dmg$/i),
    macX64Dmg: findUrl(/_x64\.dmg$/i),
    linuxDebX64: findUrl(/(amd64|x86_64).*\.deb$/i),
    linuxDebArm64: findUrl(/(arm64|aarch64).*\.deb$/i),
    linuxAppImageX64: findUrl(/(amd64|x86_64).*\.AppImage$/i),
    androidApk: findUrl(/-android\.apk$/i),
    androidFossApk: findUrl(/-android-foss\.apk$/i),
  };
}

async function fetchViaApi(signal: AbortSignal): Promise<ReleaseAssets | null> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "chuji-site-release-check",
    },
    signal,
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    tag_name?: string;
    html_url?: string;
    assets?: Array<{ name?: string; browser_download_url?: string }>;
  };
  if (typeof data.tag_name !== "string" || !data.tag_name) return null;

  const assets = (Array.isArray(data.assets) ? data.assets : []).filter(
    (a): a is { name: string; browser_download_url: string } =>
      typeof a.name === "string" && typeof a.browser_download_url === "string"
  );

  return buildFromAssetList(
    data.tag_name,
    data.html_url || `${LATEST_PAGE}`,
    assets.map((a) => ({ name: a.name, url: a.browser_download_url }))
  );
}

// REST API 触发匿名限流时，改用公开重定向与 expanded_assets 片段获取最新版本号与资产
async function fetchViaWebFallback(
  signal: AbortSignal
): Promise<ReleaseAssets | null> {
  const redir = await fetch(LATEST_PAGE, {
    redirect: "manual",
    headers: { "User-Agent": "chuji-site-release-check" },
    signal,
  });
  const loc = redir.headers.get("location") || "";
  const m = loc.match(/\/releases\/tag\/([^/?#]+)/);
  if (!m) return null;

  const tag = decodeURIComponent(m[1]);
  const releaseUrl = `https://github.com/${REPO}/releases/tag/${encodeURIComponent(tag)}`;

  const exp = await fetch(
    `https://github.com/${REPO}/releases/expanded_assets/${encodeURIComponent(tag)}`,
    {
      headers: { "User-Agent": "chuji-site-release-check" },
      signal,
    }
  );
  if (!exp.ok) {
    return buildFromAssetList(tag, releaseUrl, []);
  }
  const html = await exp.text();
  const assets: Array<{ name: string; url: string }> = [];
  const hrefRe = /href="(\/[^"]+\/releases\/download\/[^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = hrefRe.exec(html)) !== null) {
    const path = match[1];
    const name = decodeURIComponent(path.split("/").pop() || "");
    if (name && !assets.some((a) => a.name === name)) {
      assets.push({ name, url: `https://github.com${path}` });
    }
  }
  return buildFromAssetList(tag, releaseUrl, assets);
}

export async function fetchLatestJiyueRelease(): Promise<{
  release: ReleaseAssets;
  live: boolean;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const viaApi = await fetchViaApi(controller.signal).catch(() => null);
    if (viaApi) return { release: viaApi, live: true };

    const viaWeb = await fetchViaWebFallback(controller.signal).catch(() => null);
    if (viaWeb) return { release: viaWeb, live: true };
  } finally {
    clearTimeout(timer);
  }
  return { release: makeFallback(), live: false };
}

export async function getLatestRelease(): Promise<ReleaseAssets> {
  const { release } = await fetchLatestJiyueRelease();
  return release;
}
