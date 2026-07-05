// Sélection du formulaire
const registerForm = document.querySelector("#registerForm");

const errorMessage = document.querySelector("#errorMessage");
const successMessage = document.querySelector("#successMessage");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Reset messages
    errorMessage.classList.add("hidden");
    successMessage.classList.add("hidden");

    const fullName = document.querySelector("#name").value.trim();
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;
    const confirmPassword = document.querySelector("#confirmPassword").value;

    // Validation front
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
        const response = await fetch("https://kadea-chat-api.onrender.com/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7"
            },
            body: JSON.stringify({
                fullName,
                email,
                password
            })
        });

        const result = await response.json();

        console.log("REGISTER RESULT :", result);

        if (!response.ok) {
            errorMessage.textContent = result.message || "Erreur lors de l'inscription";
            errorMessage.classList.remove("hidden");
            return;
        }

        // ✅ SUCCESS UI (checkbox vert)
        successMessage.classList.remove("hidden");

        // reset form
        registerForm.reset();

        // redirect
        setTimeout(() => {
            window.location.href = "login.html";
        }, 2000);

    } catch (error) {
        console.error(error);
        errorMessage.textContent = "Erreur serveur";
        errorMessage.classList.remove("hidden");
    }
});