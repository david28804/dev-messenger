document.addEventListener("DOMContentLoaded", () => {

    const registerForm = document.querySelector("#registerForm");

    if (!registerForm) return;

    const errorMessage = document.querySelector("#errorMessage");
    const successMessage = document.querySelector("#successMessage");

    initPasswordToggles();

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        errorMessage.classList.add("hidden");
        successMessage.classList.add("hidden");

        const fullName = document.querySelector("#name").value.trim();
        const email = document.querySelector("#email").value.trim();
        const password = document.querySelector("#password").value;
        const confirmPassword = document.querySelector("#confirmPassword").value;

        if (!fullName || !email || !password || !confirmPassword) {
            errorMessage.textContent = "Veuillez remplir tous les champs.";
            errorMessage.classList.remove("hidden");
            return;
        }

        if (password !== confirmPassword) {
            errorMessage.textContent = "Les mots de passe ne correspondent pas.";
            errorMessage.classList.remove("hidden");
            return;
        }

        try {
            const { response, data } = await apiFetch("/auth/register", {
                method: "POST",
                body: JSON.stringify({ fullName, email, password }),
            });

            if (!response.ok) {
                errorMessage.textContent = data.message || "Erreur lors de l'inscription";
                errorMessage.classList.remove("hidden");
                return;
            }

            successMessage.classList.remove("hidden");
            registerForm.reset();

            setTimeout(() => {
                window.location.href = "index.html";
            }, 2000);

        } catch (error) {
            console.error(error);
            errorMessage.textContent = "Erreur serveur";
            errorMessage.classList.remove("hidden");
        }
    });

});
