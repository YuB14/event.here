import { THEME_KEY } from "./theme-script";

export type Theme = "system" | "light" | "dark";
const CHANGED = "themechange";

export function isDark() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function chosenTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  return chosen === "light" || chosen === "dark" ? chosen : "system";
}

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** Mengganti tema. Warna baru menyebar sebagai lingkaran dari tombol yang ditekan. */
export function setTheme(theme: Theme, button: Element) {
  const root = document.documentElement;
  const apply = () => {
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
    try {
      if (theme === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Penyimpanan diblokir: tema tetap berlaku sampai halaman ditutup.
    }
    window.dispatchEvent(new Event(CHANGED));
  };

  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return apply();
  }
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.themeSwitch = "";
  const transition = document.startViewTransition(apply);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 500, easing: "cubic-bezier(.3,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    // Dilewati browser, misalnya saat tab tidak aktif. Temanya tetap berganti.
    .catch(() => {});
  transition.finished.finally(() => delete root.dataset.themeSwitch);
}
