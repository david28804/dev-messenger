const API_BASE_URL = "https://kadea-chat-api.onrender.com";
const API_KEY = "wksp_28b43e91a76ffab7bc5033acecfa5be7";

function getAuthHeaders(token) {
    const headers = {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return headers;
}

async function apiFetch(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...options.headers,
        },
    });

    const data = await response.json();

    return { response, data };
}

function getInitials(name) {
    const clean = (name || "").trim();
    if (!clean) return "";

    return clean
        .split(" ")
        .filter(Boolean)
        .map(part => part[0])
        .join("")
        .substring(0, 2)
        .toUpperCase();
}

/** Uniformise un utilisateur renvoyé par l'API. */
function normalizeUser(user) {
    if (!user || typeof user !== "object") return null;

    const id = user.id || user._id || user.userId || null;
    const composedName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();

    const fullName = (
        user.fullName ||
        user.name ||
        composedName ||
        user.username ||
        user.displayName ||
        ""
    ).toString().trim();

    return {
        ...user,
        id,
        fullName,
        email: user.email || "",
    };
}

function getDisplayName(user) {
    if (!user) return "";
    const name = (user.fullName || user.name || "").toString().trim();
    if (!name || normalizeNameForDisplay(name) === "utilisateur") {
        return "";
    }
    return name;
}

function normalizeNameForDisplay(name) {
    return (name || "").trim().toLowerCase();
}

/** Un contact sans vrai nom (avatar "U") ne doit pas apparaître. */
function hasValidDisplayName(user) {
    const name = getDisplayName(user);
    return Boolean(name);
}

function getToken() {
    return localStorage.getItem("token");
}

function requireAuth() {
    const token = getToken();

    if (!token || token === "undefined" || token === "null") {
        window.location.replace("index.html");
        return null;
    }

    return token;
}

function logout() {
    try {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    } catch (error) {
        console.error("Erreur déconnexion :", error);
    }

    window.location.replace("index.html");
}

function bindLogoutButtons() {
    document.querySelectorAll("#logoutBtn, #logoutBtnMobile, #profileLogoutBtn").forEach((btn) => {
        if (btn.dataset.logoutBound === "true") return;

        btn.dataset.logoutBound = "true";
        btn.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            logout();
        });
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindLogoutButtons);
} else {
    bindLogoutButtons();
}

function initPasswordToggles() {
    document.querySelectorAll(".toggle-password").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = document.getElementById(btn.dataset.target);
            const icon = btn.querySelector("i");

            if (!input || !icon) return;

            const isHidden = input.type === "password";

            input.type = isHidden ? "text" : "password";
            icon.classList.toggle("fa-eye", !isHidden);
            icon.classList.toggle("fa-eye-slash", isHidden);
            btn.setAttribute(
                "aria-label",
                isHidden ? "Masquer le mot de passe" : "Afficher le mot de passe"
            );
        });
    });
}
