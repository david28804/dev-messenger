const boutonDeconnexion = document.querySelector("#logoutBtn");

boutonDeconnexion.addEventListener("click", function (event) {

    event.preventDefault();

    localStorage.clear();

    window.location.href = "login.html";

});