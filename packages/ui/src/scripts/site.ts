export type Lang = "zh" | "en";
export type ThemeChoice = "ink" | "paper" | "moss" | "graphite" | "fog";

export const LIGHT_THEMES = new Set<ThemeChoice>(["paper", "fog"]);
export const THEME_CHOICES: ThemeChoice[] = [
  "ink",
  "paper",
  "moss",
  "graphite",
  "fog",
];

export const THEME_NAMES: Record<ThemeChoice, Record<Lang, string>> = {
  ink: { zh: "墨 (Ink)", en: "Ink" },
  paper: { zh: "纸 (Paper)", en: "Paper" },
  moss: { zh: "苔 (Moss)", en: "Moss" },
  graphite: { zh: "石墨 (Graphite)", en: "Graphite" },
  fog: { zh: "雾 (Fog)", en: "Fog" },
};

const STORAGE_THEME = "chuji-theme";
const STORAGE_SCHEME = "chuji-color-scheme";

export interface SiteOptions {
  i18n: Record<Lang, Record<string, string>>;
  themeStatusElId?: string;
  onLangChange?: (lang: Lang) => void;
}

export function initChujiSite(opts: SiteOptions) {
  const root = document.documentElement;
  const metaScheme = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]'
  );
  const themeButtons = [
    ...document.querySelectorAll<HTMLButtonElement>("[data-theme-choice]"),
  ];
  const resetBtn = document.querySelector<HTMLButtonElement>("[data-theme-reset]");
  const langToggle = document.getElementById("lang-toggle");
  const langLabel = langToggle?.querySelector<HTMLElement>(".lang-label");
  const statusEl = opts.themeStatusElId
    ? document.getElementById(opts.themeStatusElId)
    : null;

  let currentLang: Lang = root.lang === "en" ? "en" : "zh";

  const systemPrefersDark = () =>
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const getEffectiveTheme = (): ThemeChoice => {
    const raw = root.dataset.theme as ThemeChoice | undefined;
    if (raw && THEME_CHOICES.includes(raw)) return raw;
    return systemPrefersDark() ? "ink" : "paper";
  };

  function updateThemeUI() {
    const explicit = root.dataset.theme as ThemeChoice | undefined;
    const active = getEffectiveTheme();
    for (const btn of themeButtons) {
      const choice = btn.dataset.themeChoice as ThemeChoice;
      const pressed = explicit ? choice === explicit : choice === active;
      btn.setAttribute("aria-pressed", String(pressed));
    }
    if (resetBtn) {
      resetBtn.setAttribute("aria-pressed", String(!explicit));
      const label = currentLang === "zh" ? "跟随系统配色" : "Follow system theme";
      resetBtn.title = label;
      resetBtn.setAttribute("aria-label", label);
    }
    if (statusEl) {
      if (explicit && THEME_NAMES[explicit]) {
        statusEl.textContent =
          currentLang === "zh"
            ? `已切换至 ${THEME_NAMES[explicit].zh} 主题`
            : `Theme switched to ${THEME_NAMES[explicit].en}`;
      } else {
        statusEl.textContent =
          currentLang === "zh" ? "已跟随系统配色" : "Following system theme";
      }
    }
  }

  function applyTheme(choice?: ThemeChoice) {
    if (!choice || root.dataset.theme === choice) {
      delete root.dataset.theme;
      if (metaScheme) metaScheme.content = "light dark";
      try {
        localStorage.removeItem(STORAGE_THEME);
        localStorage.removeItem(STORAGE_SCHEME);
      } catch {}
    } else {
      const scheme = LIGHT_THEMES.has(choice) ? "light" : "dark";
      root.dataset.theme = choice;
      if (metaScheme) metaScheme.content = scheme;
      try {
        localStorage.setItem(STORAGE_THEME, choice);
        localStorage.setItem(STORAGE_SCHEME, scheme);
      } catch {}
    }
    updateThemeUI();
  }

  for (const btn of themeButtons) {
    btn.addEventListener("click", () =>
      applyTheme(btn.dataset.themeChoice as ThemeChoice)
    );
  }

  resetBtn?.addEventListener("click", () => applyTheme());

  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_THEME && e.key !== STORAGE_SCHEME) return;
    try {
      const saved = localStorage.getItem(STORAGE_THEME) as ThemeChoice | null;
      if (saved && THEME_CHOICES.includes(saved)) {
        root.dataset.theme = saved;
        if (metaScheme) {
          metaScheme.content = LIGHT_THEMES.has(saved) ? "light" : "dark";
        }
      } else {
        delete root.dataset.theme;
        if (metaScheme) metaScheme.content = "light dark";
      }
    } catch {}
    updateThemeUI();
  });

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      if (!root.dataset.theme) updateThemeUI();
    });

  function setLang(lang: Lang) {
    currentLang = lang;
    root.lang = lang === "en" ? "en" : "zh-CN";
    const nextLabel = lang === "en" ? "简" : "EN";
    if (langLabel) {
      langLabel.textContent = nextLabel;
    } else if (langToggle) {
      langToggle.textContent = nextLabel;
    }
    const dict = opts.i18n[lang];
    for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
      const key = el.dataset.i18n;
      if (!key || !(key in dict)) continue;
      if (dict[key].includes("<")) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
    opts.onLangChange?.(lang);
    updateThemeUI();
  }

  langToggle?.addEventListener("click", () => {
    setLang(currentLang === "zh" ? "en" : "zh");
  });

  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const dict = opts.i18n[currentLang];
        const label = btn.querySelector<HTMLElement>(".copy-label");
        const copiedText =
          dict["dl.copied"] || (currentLang === "zh" ? "已复制" : "Copied");
        const copyText =
          dict["dl.copy"] || (currentLang === "zh" ? "复制" : "Copy");
        btn.classList.add("is-copied");
        if (label) label.textContent = copiedText;
        else btn.textContent = copiedText;
        setTimeout(() => {
          btn.classList.remove("is-copied");
          if (label) label.textContent = copyText;
          else btn.textContent = copyText;
        }, 1600);
      } catch {}
    });
  }

  updateThemeUI();

  return {
    getLang: () => currentLang,
    setLang,
    applyTheme,
    updateThemeUI,
  };
}
