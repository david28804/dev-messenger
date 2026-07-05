document.addEventListener("DOMContentLoaded", async () => {

    const username = document.querySelector("#username");
    const useremail = document.querySelector("#useremail");

    const token = localStorage.getItem("token");

    if (!token || token === "undefined" || token === "null") {
        window.location.replace("login.html");
        return;
    }

    try {
        const response = await fetch("https://kadea-chat-api.onrender.com/auth/me", {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7",
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

       console.log("STATUS :", response.status);
       console.log("PROFILE RESULT :", result);
       
        if (!response.ok) {
            console.error("Erreur /me :", result.message);
            localStorage.removeItem("token");
            window.location.replace("login.html");
            return;
        }

        // 🔥 sécurisation structure API
        const user = result.data?.user || result.data;

        if (!user) {
            console.error("Utilisateur introuvable dans la réponse");
            return;
        }

        // affichage UI
        username.textContent = user.fullName || "Utilisateur";
        useremail.textContent = user.email || "";

        // mise à jour localStorage
        localStorage.setItem("user", JSON.stringify(user));

    } catch (error) {
        console.error("Erreur réseau profil :", error);
    }
});