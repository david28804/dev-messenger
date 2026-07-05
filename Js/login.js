const loginForm = document.querySelector("#loginForm");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value.trim();
    const errorMessage = document.querySelector("#errorMessage");

    try {
        const response = await fetch("https://kadea-chat-api.onrender.com/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7"
            },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        console.log("RÉPONSE API :", result);

        if (!response.ok) {
            errorMessage.classList.remove("hidden");
            errorMessage.textContent = result.message || "Erreur login";
            return;
        }

        // 🔥 IMPORTANT : TOKEN
        const token =
            result.data?.token ||
            result.token;

        if (!token) {
            errorMessage.classList.remove("hidden");
            errorMessage.textContent = "Token manquant dans la réponse API";
            return;
        }

        localStorage.setItem("token", token);

        // ⚠️ pas de user car API ne le renvoie pas
        localStorage.removeItem("user");

        console.log("TOKEN STOCKÉ :", token);

        window.location.href = "loading.html";

    } catch (error) {
        console.error("Erreur login :", error);
        errorMessage.classList.remove("hidden");
        errorMessage.textContent = "Erreur serveur";
    }
});