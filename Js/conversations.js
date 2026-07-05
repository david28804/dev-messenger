document.addEventListener("DOMContentLoaded", async () => {

    const container = document.querySelector("#conversations");
    const token = localStorage.getItem("token");

    if (!token || token === "undefined") {
        window.location.href = "login.html";
        return;
    }

    try {

        const response = await fetch(
            "https://kadea-chat-api.onrender.com/conversations",
            {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        console.log("CONVERSATIONS :", result);

        let conversations = [];

        if (Array.isArray(result.data)) {
            conversations = result.data;
        } else if (Array.isArray(result.data?.conversations)) {
            conversations = result.data.conversations;
        }

        container.innerHTML = "";

        if (conversations.length === 0) {
            container.innerHTML = `
                <p class="text-gray-500 text-center p-4">
                    Aucune conversation
                </p>
            `;
            return;
        }

        conversations.forEach(conv => {

            const div = document.createElement("div");

            div.className =
                "p-4 border-b border-gray-200 hover:bg-gray-100 cursor-pointer transition duration-200";

            div.innerHTML = `
                <h2 class="font-semibold text-gray-800">
                    ${conv.name || "Conversation"}
                </h2>

                <p class="text-sm text-gray-500 truncate">
                    ${conv.lastMessage?.content || "Aucun message"}
                </p>
            `;

            div.addEventListener("click", () => {

                if (window.loadMessages) {
                    window.loadMessages(conv.id);
                }

            });

            container.appendChild(div);

        });

    } catch (error) {

        console.error(error);

        container.innerHTML = `
            <p class="text-red-500 text-center p-4">
                Erreur de chargement
            </p>
        `;

    }

});