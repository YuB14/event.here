export const THEME_KEY = "theme";

/** Dijalankan sebelum halaman digambar, agar tidak berkedip ke tema yang salah. */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
