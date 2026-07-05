document.addEventListener("DOMContentLoaded", () => {

    const btn = document.querySelector("#newConversationBtn");
    const modal = document.querySelector("#userModal");
    const list = document.querySelector("#usersList");
    const close = document.querySelector("#closeModal");

    const token = localStorage.getItem("token");
    const currentUser = JSON.parse(localStorage.getItem("user"));

    if (!btn || !modal || !list || !close) {
        console.error("Éléments du modal introuvables.");
        return;
    }

    if (!token || !currentUser) {
        window.location.href = "login.html";
        return;
    }

    btn.addEventListener("click", async () => {

        try {

            const res = await fetch("https://kadea-chat-api.onrender.com/users", {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7",
                    "Authorization": `Bearer ${token}`
                }
            });

            const result = await res.json();

            console.log("USERS :", result);

            const users = Array.isArray(result.data)
                ? result.data
                : result.data?.users || [];

            list.innerHTML = "";

            users.forEach((u) => {

                if (u.id === currentUser.id) return;

                const div = document.createElement("div");

                // Style blanc
                div.className =
                    "flex items-center gap-3 p-3 mb-2 bg-white border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition";

                div.innerHTML = `
                     <div class="flex-1">
                      <p class="font-semibold text-gray-800">${u.fullName}</p>
                      <p class="text-sm text-gray-500">${u.email || ""}</p>
                    </div>
                   `;
                div.addEventListener("click", async () => {

                    try {

                        const create = await fetch("https://kadea-chat-api.onrender.com/conversations", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7",
                                "Authorization": `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                type: "private",
                                name: u.fullName,
                                participantIds: [u.id]
                            })
                        });

                        const conv = await create.json();

                        console.log("STATUS :", create.status);
                        console.log("CREATE RESULT :", conv);

                        if (!create.ok) {
                            console.error("Erreur création :", conv);
                            return;
                        }

                        modal.classList.add("hidden");

                        location.reload();

                    } catch (error) {

                        console.error("Erreur création conversation :", error);

                    }

                });

                list.appendChild(div);

            });

            modal.classList.remove("hidden");

        } catch (error) {

            console.error("Erreur récupération utilisateurs :", error);

        }

    });

    close.addEventListener("click", () => {

        modal.classList.add("hidden");

    });

});