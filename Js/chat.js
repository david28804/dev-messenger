let currentConversationId = null;
let selectedContactId = null;
const messagePreviewCache = {};
let cachedContacts = [];
let cachedMessages = [];
let contactSearchQuery = "";
let messageSearchQuery = "";
let latestContactsToken = null;

function unwrapApiList(payload, nestedKey) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];

    if (Array.isArray(payload.data)) return payload.data;
    if (nestedKey && Array.isArray(payload.data?.[nestedKey])) {
        return payload.data[nestedKey];
    }
    if (Array.isArray(payload[nestedKey])) return payload[nestedKey];

    return [];
}

function unwrapConversationPayload(payload) {
    if (!payload || typeof payload !== "object") return null;

    return (
        payload.data?.conversation ||
        payload.conversation ||
        (payload.data && !Array.isArray(payload.data) ? payload.data : null) ||
        payload
    );
}

function getConversationId(conv) {
    if (!conv) return null;
    if (typeof conv === "string") return conv;

    const directId =
        conv.id ||
        conv._id ||
        conv.conversationId ||
        conv.conversation_id ||
        conv.uuid ||
        conv.chatId ||
        conv.chat_id ||
        null;

    if (directId && typeof directId === "string") return directId;
    if (directId && typeof directId === "object") {
        return getConversationId(directId);
    }

    if (conv.data && typeof conv.data === "object") {
        const nestedId = getConversationId(conv.data);
        if (nestedId) return nestedId;
    }

    if (conv.conversation && typeof conv.conversation === "object") {
        const nestedId = getConversationId(conv.conversation);
        if (nestedId) return nestedId;
    }

    return null;
}

async function resolveConversationId(token, conversation, user) {
    const directId = getConversationId(conversation);
    if (directId) return directId;

    const refreshedConversation = await findExistingConversation(token, user);
    return getConversationId(refreshedConversation);
}

document.addEventListener("DOMContentLoaded", async () => {

    const token = requireAuth();
    if (!token) return;

    const contactsContainer = document.querySelector("#contacts");
    const sidebarUserName = document.querySelector("#sidebarUserName");
    const messageForm = document.querySelector("#messageForm");
    const messageInput = document.querySelector("#messageInput");
    const backToContacts = document.querySelector("#backToContacts");
    const contactSearch = document.querySelector("#contactSearch");
    const messageSearch = document.querySelector("#messageSearch");
    const messageSearchMobile = document.querySelector("#messageSearchMobile");
    const messageSearchToggle = document.querySelector("#messageSearchToggle");
    const messageSearchMobileWrap = document.querySelector("#messageSearchMobileWrap");

    if (backToContacts) {
        backToContacts.addEventListener("click", () => {
            showContactsList();
        });
    }

    if (contactSearch) {
        contactSearch.addEventListener("input", () => {
            contactSearchQuery = contactSearch.value.trim();
            applyContactSearch(token);
        });
    }

    const onMessageSearch = (value) => {
        messageSearchQuery = value.trim();
        renderCachedMessages();
    };

    if (messageSearch) {
        messageSearch.addEventListener("input", () => onMessageSearch(messageSearch.value));
    }

    if (messageSearchMobile) {
        messageSearchMobile.addEventListener("input", () => onMessageSearch(messageSearchMobile.value));
    }

    if (messageSearchToggle && messageSearchMobileWrap) {
        messageSearchToggle.addEventListener("click", () => {
            messageSearchMobileWrap.classList.toggle("hidden");
            if (!messageSearchMobileWrap.classList.contains("hidden")) {
                messageSearchMobile?.focus();
            }
        });
    }

    showEmptyState();

    const user = await loadCurrentUser(token, sidebarUserName);
    await loadContacts(token, contactsContainer, user);

    if (messageForm) {
        messageForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            await sendMessage(token, messageInput);
        });
    }

    window.addEventListener("resize", () => {
        if (!isMobile() && currentConversationId) {
            showChatLayoutDesktop();
            document.querySelector("#emptyState")?.classList.add("hidden");
            document.querySelector("#chatPanel")?.classList.remove("hidden");
            setMobileChatOpen(false);
        } else if (!isMobile() && !currentConversationId) {
            showEmptyState();
        } else if (isMobile() && currentConversationId) {
            setMobileChatOpen(true);
        } else {
            setMobileChatOpen(false);
        }
    });

    let isPolling = false;

    setInterval(async () => {
        if (isPolling) return;
        isPolling = true;

        try {
            if (currentConversationId) {
                await loadMessages(token, currentConversationId);
            }
            await refreshContactsList(token);
        } finally {
            isPolling = false;
        }
    }, 3000);
});

function isMobile() {
    return window.innerWidth < 768;
}

function setMobileChatOpen(isOpen) {
    document.body.classList.toggle("chat-open-mobile", Boolean(isOpen) && isMobile());
}

function showContactsList() {
    const contactsPanel = document.querySelector("#contactsPanel");
    const chatArea = document.querySelector("#chatArea");

    if (contactsPanel) contactsPanel.classList.remove("hidden");
    if (isMobile() && chatArea) {
        chatArea.classList.add("hidden");
        chatArea.classList.remove("flex");
    }

    setMobileChatOpen(false);
    showEmptyState();
}

function showChatLayoutDesktop() {
    const contactsPanel = document.querySelector("#contactsPanel");
    const chatArea = document.querySelector("#chatArea");

    if (contactsPanel) contactsPanel.classList.remove("hidden");
    if (chatArea) {
        chatArea.classList.remove("hidden");
        chatArea.classList.add("flex");
    }
}

function showEmptyState() {
    const emptyState = document.querySelector("#emptyState");
    const chatPanel = document.querySelector("#chatPanel");
    const chatArea = document.querySelector("#chatArea");
    const contactsPanel = document.querySelector("#contactsPanel");

    if (isMobile()) {
        if (contactsPanel) contactsPanel.classList.remove("hidden");
        if (chatArea) {
            chatArea.classList.add("hidden");
            chatArea.classList.remove("flex");
        }
        setMobileChatOpen(false);
    } else {
        showChatLayoutDesktop();
        if (emptyState) emptyState.classList.remove("hidden");
        setMobileChatOpen(false);
    }

    if (chatPanel) chatPanel.classList.add("hidden");

    document.querySelectorAll(".contact").forEach(item => {
        item.classList.remove("bg-indigo-50");
    });

    currentConversationId = null;
}

function showChatPanel(name) {
    const emptyState = document.querySelector("#emptyState");
    const chatPanel = document.querySelector("#chatPanel");
    const chatTitle = document.querySelector("#chatTitle");
    const chatAvatar = document.querySelector("#chatAvatar");
    const contactsPanel = document.querySelector("#contactsPanel");
    const chatArea = document.querySelector("#chatArea");

    if (isMobile()) {
        if (contactsPanel) contactsPanel.classList.add("hidden");
        if (chatArea) {
            chatArea.classList.remove("hidden");
            chatArea.classList.add("flex");
        }
        setMobileChatOpen(true);
    } else {
        showChatLayoutDesktop();
        setMobileChatOpen(false);
    }

    if (emptyState) emptyState.classList.add("hidden");
    if (chatPanel) chatPanel.classList.remove("hidden");

    if (chatTitle) chatTitle.textContent = name;
    if (chatAvatar) chatAvatar.textContent = getInitials(name);
}

async function loadCurrentUser(token, sidebarUserName) {
    const cachedUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));

    if (cachedUser) {
        localStorage.setItem("user", JSON.stringify(cachedUser));
        if (sidebarUserName) {
            sidebarUserName.textContent = getDisplayName(cachedUser);
        }

        refreshCurrentUser(token, sidebarUserName).catch((error) => {
            console.error("Erreur profil (arrière-plan) :", error);
        });
        return cachedUser;
    }

    return refreshCurrentUser(token, sidebarUserName);
}

async function refreshCurrentUser(token, sidebarUserName) {
    try {
        const { response, data } = await apiFetch("/auth/me", {
            headers: getAuthHeaders(token),
        });

        if (!response.ok) {
            logout();
            return null;
        }

        const user = normalizeUser(data.data?.user || data.data);

        if (!user) return null;

        localStorage.setItem("user", JSON.stringify(user));

        if (sidebarUserName) {
            sidebarUserName.textContent = getDisplayName(user);
        }

        return user;

    } catch (error) {
        console.error("Erreur profil :", error);
        return null;
    }
}

async function loadContacts(token, container, currentUser = null, options = {}) {
    if (!container) return;

    const { enrich = true } = options;

    if (!currentUser) {
        currentUser = JSON.parse(localStorage.getItem("user"));
    }

    try {
        const [usersResult, conversationsResult] = await Promise.all([
            apiFetch("/users", { headers: getAuthHeaders(token) }),
            apiFetch("/conversations", { headers: getAuthHeaders(token) }),
        ]);

        if (!usersResult.response.ok) {
            container.innerHTML = `
                <p class="text-center text-red-500 text-sm mt-10 px-4">
                    Impossible de charger les contacts.
                </p>
            `;
            return;
        }

        let allUsers = normalizeUsers(unwrapApiList(usersResult.data, "users"));
        let conversations = conversationsResult.response.ok
            ? unwrapApiList(conversationsResult.data, "conversations")
            : [];

        currentUser = normalizeUser(currentUser) || currentUser;

        const contacts = buildContactList(
            allUsers,
            conversations,
            currentUser,
            messagePreviewCache
        );

        cachedContacts = contacts;
        latestContactsToken = token;
        applyContactSearch(token);

        if (enrich) {
            enrichMissingPreviews(token, container, allUsers, conversations, currentUser)
                .catch((error) => {
                    console.error("Erreur enrichissement aperçu :", error);
                });
        }

    } catch (error) {
        console.error("Erreur contacts :", error);

        container.innerHTML = `
            <p class="text-center text-red-500 text-sm mt-10 px-4">
                Impossible de charger les contacts.
            </p>
        `;
    }
}

function normalizeSearch(text) {
    return (text || "")
        .toString()
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function applyContactSearch(token = latestContactsToken) {
    const container = document.querySelector("#contacts");
    if (!container) return;

    const query = normalizeSearch(contactSearchQuery);

    if (!query) {
        renderContacts(container, cachedContacts, token);
        return;
    }

    const filtered = cachedContacts.filter((contact) => {
        const name = normalizeSearch(getDisplayName(contact.user));
        const preview = normalizeSearch(contact.lastMessage || "");
        const email = normalizeSearch(contact.user?.email || "");

        return name.includes(query) || preview.includes(query) || email.includes(query);
    });

    renderContacts(container, filtered, token);

    if (filtered.length === 0) {
        container.innerHTML = `
            <p class="text-center text-slate-400 text-sm mt-10 px-4">
                Aucun résultat pour « ${escapeHtml(contactSearchQuery)} »
            </p>
        `;
    }
}

function highlightSearchText(text, query) {
    const content = text || "";
    const rawQuery = (query || "").trim();

    if (!rawQuery) return escapeHtml(content);

    const lowerContent = content.toLowerCase();
    const lowerQuery = rawQuery.toLowerCase();
    const index = lowerContent.indexOf(lowerQuery);

    if (index === -1) return escapeHtml(content);

    const before = content.slice(0, index);
    const match = content.slice(index, index + rawQuery.length);
    const after = content.slice(index + rawQuery.length);

    return `${escapeHtml(before)}<mark class="bg-yellow-300 text-slate-900 rounded px-0.5">${escapeHtml(match)}</mark>${escapeHtml(after)}`;
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text || "";
    return div.innerHTML;
}

async function refreshContactsList(token, options = {}) {
    const container = document.querySelector("#contacts");
    const currentUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));

    if (container) {
        await loadContacts(token, container, currentUser, {
            enrich: true,
            ...options,
        });
    }
}

function renderContacts(container, contacts, token) {
    container.innerHTML = "";

    const currentUser = JSON.parse(localStorage.getItem("user"));
    const visibleContacts = contacts.filter((contact) => {
        if (!contact?.user) return false;
        if (isCurrentUser(contact.user, currentUser)) return false;
        if (!hasValidDisplayName(contact.user)) return false;
        if (typeof isHiddenContact === "function" && isHiddenContact(contact.user)) return false;
        if (typeof isUserHidden === "function" && isUserHidden(contact.user.id, contact.user.fullName)) return false;
        return true;
    });

    if (visibleContacts.length === 0) {
        container.innerHTML = `
            <p class="text-center text-slate-400 text-sm mt-10 px-4">
                Aucun contact disponible
            </p>
        `;
        return;
    }

    visibleContacts.forEach(contact => {
        const { user, conversation } = contact;
        const displayName = getDisplayName(user);
        const convId = getConversationId(conversation);
        const preview = getLastMessagePreview(contact);
        const time = formatContactTime(contact.lastMessageAt);
        const isNew = !contact.lastMessage;
        const isActive = selectedContactId === user.id;

        const div = document.createElement("div");

        div.className = `contact flex items-center gap-3 px-5 py-4 border-b border-slate-100 hover:bg-indigo-50 cursor-pointer transition${isActive ? " bg-indigo-50" : ""}`;
        div.dataset.userId = user.id;
        if (convId) div.dataset.conversationId = convId;

        div.innerHTML = `
            <div class="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold text-sm shrink-0">
                ${getInitials(displayName)}
            </div>

            <div class="flex-1 min-w-0">
                <div class="flex justify-between items-center gap-2">
                    <h2 class="font-semibold text-slate-900 truncate text-sm">
                        ${escapeHtml(displayName)}
                    </h2>
                    <span class="contact-time text-xs text-slate-400 shrink-0">${time}</span>
                </div>
                <p class="contact-preview text-sm truncate mt-0.5 ${isNew ? "text-indigo-500 italic" : "text-slate-500"}">
                    ${escapeHtml(preview)}
                </p>
            </div>
        `;

        div.addEventListener("click", async () => {
            selectedContactId = user.id;

            document.querySelectorAll(".contact").forEach(item => {
                item.classList.remove("bg-indigo-50");
            });

            div.classList.add("bg-indigo-50");

            await openConversation(token, user, conversation);
        });

        container.appendChild(div);
    });
}

function updatePreviewCache(conversationId, messages) {
    if (!conversationId || !messages?.length) return;

    const last = messages[messages.length - 1];

    messagePreviewCache[conversationId] = {
        content: last.content || last.text || last.body || "",
        createdAt: last.createdAt || last.created_at || null,
    };
}

function syncSidebarPreview(conversationId) {
    const preview = messagePreviewCache[conversationId];

    if (!preview) return;

    const contactEl = document.querySelector(
        `.contact[data-conversation-id="${conversationId}"]`
    );

    if (!contactEl) return;

    const previewEl = contactEl.querySelector(".contact-preview");
    const timeEl = contactEl.querySelector(".contact-time");

    if (previewEl) {
        previewEl.textContent = preview.content;
        previewEl.classList.remove("text-indigo-500", "italic");
        previewEl.classList.add("text-slate-500");
    }

    if (timeEl) {
        timeEl.textContent = formatContactTime(preview.createdAt);
    }
}

async function enrichMissingPreviews(token, container, allUsers, conversations, currentUser) {
    const contacts = buildContactList(
        allUsers,
        conversations,
        currentUser,
        messagePreviewCache
    );

    // Pour Christian / Elie / etc. : récupérer le dernier message même si l'aperçu manque
    const toFetch = [];

    contacts.forEach((contact) => {
        if (contact.lastMessage) return;

        let conv = contact.conversation;
        if (!conv) {
            conv = findBestConversation(
                conversations,
                contact.user,
                currentUser?.id,
                currentUser?.fullName
            );
        }

        const convId = getConversationId(conv) || getConversationCacheKey(conv);
        if (!convId) return;

        toFetch.push({ contact, conv, convId });
    });

    // Aussi enrichir les conversations récentes non encore liées
    [...conversations]
        .sort((a, b) => {
            const dateA = new Date(getConversationSortDate(a, extractLastMessage(a).createdAt) || 0).getTime();
            const dateB = new Date(getConversationSortDate(b, extractLastMessage(b).createdAt) || 0).getTime();
            return dateB - dateA;
        })
        .slice(0, 20)
        .forEach((conv) => {
            const convId = getConversationId(conv) || getConversationCacheKey(conv);
            if (!convId || messagePreviewCache[convId]?.content) return;
            if (toFetch.some((item) => item.convId === convId)) return;
            toFetch.push({ contact: null, conv, convId });
        });

    if (toFetch.length === 0) return;

    let updated = false;

    await Promise.all(toFetch.slice(0, 25).map(async ({ convId }) => {
        if (messagePreviewCache[convId]?.content) return;

        try {
            const messages = await fetchMessagesForConversation(token, convId);

            if (messages.length > 0) {
                updatePreviewCache(convId, messages);
                updated = true;
            }
        } catch (error) {
            console.error("Erreur enrichissement aperçu :", error);
        }
    }));

    if (updated) {
        const refreshed = buildContactList(
            allUsers,
            conversations,
            currentUser,
            messagePreviewCache
        );

        cachedContacts = refreshed;
        applyContactSearch(token);
    }
}

async function fetchMessagesForConversation(token, conversationId) {
    if (!conversationId) return [];

    try {
        const { response, data } = await apiFetch(`/conversations/${conversationId}/messages`, {
            headers: getAuthHeaders(token),
        });

        if (!response.ok) return [];

        return Array.isArray(data.data)
            ? data.data
            : data.data?.messages || unwrapApiList(data, "messages");
    } catch (error) {
        console.error("Erreur fetch messages :", error);
        return [];
    }
}

/**
 * Parmi plusieurs conversations possibles (doublons), choisit celle qui a des messages.
 */
async function resolveSharedConversation(token, user, existingConversation = null) {
    const currentUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));

    const { response, data } = await apiFetch("/conversations", {
        headers: getAuthHeaders(token),
    });

    if (!response.ok) {
        return existingConversation && getConversationId(existingConversation)
            ? existingConversation
            : null;
    }

    const conversations = unwrapApiList(data, "conversations");
    let matches = findMatchingConversations(
        conversations,
        user,
        currentUser?.id,
        currentUser?.fullName
    );

    if (existingConversation && getConversationId(existingConversation)) {
        const existingId = getConversationId(existingConversation);
        if (!matches.some((conv) => getConversationId(conv) === existingId)) {
            matches = [existingConversation, ...matches];
        }
    }

    if (matches.length === 0) return null;
    if (matches.length === 1) return matches[0];

    // Tester les candidats jusqu'à trouver des messages
    for (const candidate of matches.slice(0, 5)) {
        const id = getConversationId(candidate);
        if (!id) continue;

        const last = extractLastMessage(candidate);
        if (last.content) return candidate;

        const messages = await fetchMessagesForConversation(token, id);
        if (messages.length > 0) {
            updatePreviewCache(id, messages);
            return candidate;
        }
    }

    return matches[0];
}

async function openConversation(token, user, existingConversation = null) {
    try {
        const currentUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));
        user = normalizeUser(user) || user;

        let conversation = await resolveSharedConversation(token, user, existingConversation);

        if (!conversation) {
            conversation = await createPrivateConversation(token, user, currentUser);
            conversation = await resolveSharedConversation(token, user, conversation) || conversation;
        }

        const convId = await resolveConversationId(token, conversation, user);
        if (!convId) {
            console.error("Impossible de trouver l'id de conversation :", conversation);
            return;
        }

        currentConversationId = convId;
        selectedContactId = user.id;
        messageSearchQuery = "";

        const messageSearch = document.querySelector("#messageSearch");
        const messageSearchMobile = document.querySelector("#messageSearchMobile");
        const messageSearchMobileWrap = document.querySelector("#messageSearchMobileWrap");

        if (messageSearch) messageSearch.value = "";
        if (messageSearchMobile) messageSearchMobile.value = "";
        if (messageSearchMobileWrap) messageSearchMobileWrap.classList.add("hidden");

        showChatPanel(getDisplayName(user));
        await loadMessages(token, convId);
        syncSidebarPreview(convId);
        await refreshContactsList(token);

    } catch (error) {
        console.error("Erreur conversation :", error);
    }
}

async function createPrivateConversation(token, user, currentUser) {
    const participantIds = [user.id];

    if (currentUser?.id && currentUser.id !== user.id) {
        participantIds.unshift(currentUser.id);
    }

    const payloads = [
        {
            type: "private",
            name: user.fullName,
            participantIds,
        },
        // Fallback si l'API n'accepte que l'autre participant
        {
            type: "private",
            name: user.fullName,
            participantIds: [user.id],
        },
    ];

    for (const body of payloads) {
        try {
            const { response, data } = await apiFetch("/conversations", {
                method: "POST",
                headers: getAuthHeaders(token),
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                console.warn("Création conversation refusée :", data);
                continue;
            }

            const conversation = unwrapConversationPayload(data);
            if (conversation) return conversation;
        } catch (error) {
            console.error("Erreur création conversation :", error);
        }
    }

    return null;
}

async function findExistingConversation(token, user) {
    try {
        const { response, data } = await apiFetch("/conversations", {
            headers: getAuthHeaders(token),
        });

        if (!response.ok) return null;

        const conversations = unwrapApiList(data, "conversations");
        const currentUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));
        user = normalizeUser(user) || user;

        return findBestConversation(
            conversations,
            user,
            currentUser?.id,
            currentUser?.fullName
        );

    } catch (error) {
        console.error("Erreur recherche conversation :", error);
        return null;
    }
}

async function loadMessages(token, conversationId) {
    const container = document.querySelector("#messagesContainer");

    if (!container) return;
    if (!conversationId) {
        console.error("loadMessages appelé avec conversationId vide :", conversationId);
        return;
    }

    try {
        const messages = await fetchMessagesForConversation(token, conversationId);

        updatePreviewCache(conversationId, messages);
        cachedMessages = messages;
        renderCachedMessages();

    } catch (error) {
        console.error("Erreur messages :", error);
    }
}

function renderCachedMessages() {
    const container = document.querySelector("#messagesContainer");
    const currentUser = normalizeUser(JSON.parse(localStorage.getItem("user") || "null"));

    if (!container) return;

    container.innerHTML = "";

    if (!cachedMessages.length) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-slate-400">
                <i class="fa-solid fa-comment-dots text-3xl mb-2 opacity-40"></i>
                <p class="text-sm">Aucun message — envoyez le premier !</p>
            </div>
        `;
        return;
    }

    const query = normalizeSearch(messageSearchQuery);

    const ordered = [...cachedMessages].sort((a, b) => {
        const aTime = new Date(a.createdAt || a.created_at || 0).getTime();
        const bTime = new Date(b.createdAt || b.created_at || 0).getTime();
        return aTime - bTime;
    });

    const filtered = query
        ? ordered.filter((msg) => {
            const content = normalizeSearch(msg.content || msg.text || msg.body || "");
            return content.includes(query);
        })
        : ordered;

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-slate-400 px-4 text-center">
                <i class="fa-solid fa-magnifying-glass text-3xl mb-2 opacity-40"></i>
                <p class="text-sm">Aucun message trouvé pour « ${escapeHtml(messageSearchQuery)} »</p>
            </div>
        `;
        return;
    }

    filtered.forEach((msg) => {
        const senderId =
            msg.senderId ||
            msg.sender_id ||
            msg.userId ||
            msg.user_id ||
            msg.authorId ||
            msg.sender?.id ||
            msg.user?.id ||
            null;

        const isMe = Boolean(currentUser?.id && senderId && String(senderId) === String(currentUser.id));

        const time = msg.createdAt || msg.created_at
            ? new Date(msg.createdAt || msg.created_at).toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
            })
            : "";

        const content = msg.content || msg.text || msg.body || "";
        const renderedContent = highlightSearchText(content, messageSearchQuery);

        const div = document.createElement("div");
        div.className = isMe ? "flex justify-end" : "flex justify-start";

        div.innerHTML = isMe
            ? `
            <div class="max-w-[85%] sm:max-w-md">
                <div class="bg-indigo-600 text-white px-4 py-3 rounded-2xl rounded-br-md shadow-sm">
                    <p class="text-sm leading-relaxed">${renderedContent}</p>
                </div>
                <p class="text-xs text-slate-400 text-right mt-1 px-1">${time}</p>
            </div>
            `
            : `
            <div class="max-w-[85%] sm:max-w-md">
                <div class="bg-white border border-slate-200 px-4 py-3 rounded-2xl rounded-bl-md shadow-sm">
                    <p class="text-sm text-slate-800 leading-relaxed">${renderedContent}</p>
                </div>
                <p class="text-xs text-slate-400 mt-1 px-1">${time}</p>
            </div>
            `;

        container.appendChild(div);
    });

    if (!messageSearchQuery) {
        container.scrollTop = container.scrollHeight;
    }
}

async function sendMessage(token, messageInput) {
    const content = messageInput?.value.trim();

    if (!content || !currentConversationId) return;

    try {
        const { response } = await apiFetch(
            `/conversations/${currentConversationId}/messages`,
            {
                method: "POST",
                headers: getAuthHeaders(token),
                body: JSON.stringify({ content }),
            }
        );

        if (response.ok) {
            messageInput.value = "";
            await loadMessages(token, currentConversationId);
            syncSidebarPreview(currentConversationId);
            await refreshContactsList(token);
        }

    } catch (error) {
        console.error("Erreur envoi :", error);
    }
}
