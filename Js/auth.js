// Vérifie si l'utilisateur est connecté

const isConnected = localStorage.getItem("connected");

if (!isConnected) {
    window.location.href = "login.html";
}