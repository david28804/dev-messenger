let currentConversationId = null;

document.addEventListener("DOMContentLoaded", () => {

    const container = document.querySelector("#messagesContainer");
    const form = document.querySelector("#messageForm");
    const input = document.querySelector("#messageInput");

    const token = localStorage.getItem("token");

    // Vérification des éléments
    if (!container || !form || !input) {
        console.error("Éléments du chat introuvables.");
        return;
    }

    // Vérification du token
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // ===================================================
    // Charger les messages d'une conversation
    // ===================================================

    async function loadMessages(conversationId) {

        currentConversationId = conversationId;

        // Recharge toujours l'utilisateur
        const currentUser = JSON.parse(localStorage.getItem("user"));

        try {

            const response = await fetch(
                `https://kadea-chat-api.onrender.com/conversations/${conversationId}/messages`,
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

            console.log("MESSAGES :", result);

            let messages = [];

            if (Array.isArray(result.data)) {
                messages = result.data;
            } else if (Array.isArray(result.data?.messages)) {
                messages = result.data.messages;
            }

            container.innerHTML = "";

            if (messages.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-gray-400 mt-10">
                        Aucun message
                    </div>
                `;
                return;
            }

            messages.forEach(msg => {

                const isMe =
                    currentUser &&
                    (
                        msg.senderId === currentUser.id ||
                        msg.sender?.id === currentUser.id
                    );

                const div = document.createElement("div");

                if (isMe) {

                    div.className = "flex justify-end mb-4";

                    div.innerHTML = `
                        <div class="bg-indigo-600 text-white px-4 py-3 rounded-2xl max-w-md">
                            <p>${msg.content}</p>

                            <p class="text-xs text-indigo-200 mt-2">
                                ${msg.createdAt
                                    ? new Date(msg.createdAt).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit"
                                    })
                                    : ""}
                            </p>
                        </div>
                    `;

                } else {

                    div.className = "flex items-end gap-3 mb-4";

                    div.innerHTML = `
                        <img
                            src="https://i.pravatar.cc/100?img=15"
                            class="w-8 h-8 rounded-full"
                        >

                        <div class="bg-gray-800 text-white px-4 py-3 rounded-2xl max-w-md">

                            <p>${msg.content}</p>

                            <p class="text-xs text-gray-400 mt-2">
                                ${msg.createdAt
                                    ? new Date(msg.createdAt).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit"
                                    })
                                    : ""}
                            </p>

                        </div>
                    `;

                }

                container.appendChild(div);

            });

            container.scrollTop = container.scrollHeight;

        } catch (error) {

            console.error("Erreur chargement des messages :", error);

            container.innerHTML = `
                <div class="text-center text-red-500 mt-10">
                    Impossible de charger les messages.
                </div>
            `;
        }
    }

    // ===================================================
    // Envoyer un message
    // ===================================================

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const content = input.value.trim();

        if (content === "") {
            return;
        }

        if (!currentConversationId) {
            console.warn("Aucune conversation sélectionnée.");
            return;
        }

        try {

            const response = await fetch(
                `https://kadea-chat-api.onrender.com/conversations/${currentConversationId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-api-key": "wksp_28b43e91a76ffab7bc5033acecfa5be7",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        content
                    })
                }
            );

            const result = await response.json();

            console.log("MESSAGE SENT :", result);

            if (!response.ok) {
                console.error(result);
                return;
            }

            input.value = "";

            await loadMessages(currentConversationId);

        } catch (error) {

            console.error("Erreur envoi message :", error);

        }

    });

    // ===================================================
    // Fonction disponible dans conversations.js
    // ===================================================

    window.loadMessages = loadMessages;

});