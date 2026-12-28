export interface ReleaseAssets {
  version: string;
  tag: string;
  releaseUrl: string;
  winX64Msi: string;
  winArm64Msi: string;
  winX64Portable: string;
  macArm64Dmg: string;
  macX64Dmg: string;
  linuxDebX64?: string;
  linuxAppImageX64?: string;
  androidApk: string;
  androidFossApk: string;
}

const FALLBACK_VERSION = "0.5.6";
const REPO = "limitcool/jiyue";
const LATEST_PAGE = `https://github.com/${REPO}/releases/latest`;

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
    macArm64Dmg: `${base}/Jiyue_${v}_aarch64.dmg`,
    macX64Dmg: `${base}/Jiyue_${v}_x64.dmg`,
    androidApk: `${base}/Jiyue-${v}-android.apk`,
    androidFossApk: `${base}/Jiyue-${v}-android-foss.apk`,
  };
}

export async function getLatestRelease(): Promise<ReleaseAssets> {
  const fallback = makeFallback();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "chuji-jiyue-build",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const tag = typeof data.tag_name === "string" ? data.tag_name : fallback.tag;
    const version = tag.replace(/^v/, "") || fallback.version;
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const findUrl = (re: RegExp) =>
      assets.find((a) => typeof a.name === "string" && re.test(a.name))
        ?.browser_download_url;

    return {
      version,
      tag,
      releaseUrl: data.html_url || LATEST_PAGE,
      winX64Msi: findUrl(/-x64\.msi$/i) || fallback.winX64Msi,
      winArm64Msi: findUrl(/-arm64\.msi$/i) || fallback.winArm64Msi,
      winX64Portable: findUrl(/-x64-portable\.zip$/i) || fallback.winX64Portable,
      macArm64Dmg: findUrl(/_aarch64\.dmg$/i) || fallback.macArm64Dmg,
      macX64Dmg: findUrl(/_x64\.dmg$/i) || fallback.macX64Dmg,
      linuxDebX64: findUrl(/(amd64|x86_64).*\.deb$/i),
      linuxAppImageX64: findUrl(/(amd64|x86_64).*\.AppImage$/i),
      androidApk: findUrl(/-android\.apk$/i) || fallback.androidApk,
      androidFossApk: findUrl(/-android-foss\.apk$/i) || fallback.androidFossApk,
    };
  } catch {
    return fallback;
  }
}
