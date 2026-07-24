document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.querySelector("#loginForm");

    if (!loginForm) return;

    initPasswordToggles();

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.querySelector("#email").value.trim();
        const password = document.querySelector("#password").value.trim();
        const errorMessage = document.querySelector("#errorMessage");

        try {
            const { response, data } = await apiFetch("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                errorMessage.classList.remove("hidden");
                errorMessage.textContent = data.message || "Erreur login";
                return;
            }

            const token = data.data?.token || data.token;

            if (!token) {
                errorMessage.classList.remove("hidden");
                errorMessage.textContent = "Token manquant dans la réponse API";
                return;
            }

            localStorage.setItem("token", token);
            localStorage.removeItem("user");

            window.location.href = "loading.html";

        } catch (error) {
            console.error("Erreur login :", error);
            errorMessage.classList.remove("hidden");
            errorMessage.textContent = "Erreur serveur";
        }
    });

});
