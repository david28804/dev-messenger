const THEME_KEY = "kadea-theme";

function getSavedTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return "light";
}

function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.classList.toggle("dark", mode === "dark");
    document.documentElement.setAttribute("data-theme", mode);
    localStorage.setItem(THEME_KEY, mode);
    updateThemeButtons(mode);
}

function updateThemeButtons(theme) {
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
        const icon = btn.querySelector("i");
        const isDark = theme === "dark";

        btn.title = isDark ? "Passer en mode clair" : "Passer en mode sombre";
        btn.setAttribute(
            "aria-label",
            isDark ? "Passer en mode clair" : "Passer en mode sombre"
        );

        if (icon) {
            icon.classList.toggle("fa-sun", isDark);
            icon.classList.toggle("fa-moon", !isDark);
        }
    });
}

function toggleTheme() {
    const next = getSavedTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
}

function initTheme() {
    applyTheme(getSavedTheme());

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
        if (btn.dataset.themeBound === "true") return;
        btn.dataset.themeBound = "true";
        btn.addEventListener("click", (event) => {
            event.preventDefault();
            toggleTheme();
        });
    });
}

// Appliquer immédiatement pour éviter un flash clair/sombre
applyTheme(getSavedTheme());

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTheme);
} else {
    initTheme();
}
