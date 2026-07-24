// Utilisateurs masqués (ne doivent jamais apparaître dans la sidebar)
const HIDDEN_USER_IDS = [
    "8c1f797f-4f4d-4a9c-964d-6bb38fa9a385", // 123 jephte
    "d7f538c8-2e2d-4280-8d33-b2bb6da1cd68", // champion
    "5f5681cb-79b8-48d2-a3e5-ebc82e491469", // david  ngoie
    "92dad1d0-422c-4547-b03f-3f4aa6391fd7", // david  ngoie
    "b455f82e-c2dd-4a73-af57-b86a5b934478", // david mbiya
    "bc6172b5-07c0-4905-9844-6bcbb2b3abad", // david mbiya
    "bab8dec4-3e85-4394-a062-099eca213615", // david mbiya
    "6556ba8d-e80e-4237-99d2-8bd5db4bfeba", // david mbiya
    "2995a67a-a72d-463b-9af3-1cb05990a415", // mbiya ngoie
    "10a43acc-43e3-4ce7-8213-9707f14aa234", // patrick didier
];

// Noms masqués (tous les comptes avec ce nom)
const HIDDEN_USER_NAMES = [
    "mbiya ngoie",
];

// Contacts visibles par défaut (sans conversation existante)
const VISIBLE_USER_IDS = [
    "dd468cad-87bc-4ac8-ab69-be06ef58355f", // christian mwanya
    "8e6b8708-e70d-48d8-b792-6d65359bb061", // david mbiya
    "4d3d85ca-6fba-4e09-ab05-34fa658bf050", // elie
];

function normalizeName(name) {
    return (name || "").trim().toLowerCase();
}

function normalizeUsers(users) {
    if (!Array.isArray(users)) return [];
    const normalize = typeof normalizeUser === "function"
        ? normalizeUser
        : (user) => user;
    return users.map(normalize).filter((user) => user && user.id);
}

function isUserHidden(userId, fullName = null) {
    if (userId && HIDDEN_USER_IDS.includes(userId)) return true;

    const name = normalizeName(fullName);
    if (name && HIDDEN_USER_NAMES.includes(name)) return true;

    return false;
}

function isHiddenContact(user) {
    if (!user) return true;
    return isUserHidden(user.id, user.fullName || user.name);
}

function isUserVisible(userId) {
    return VISIBLE_USER_IDS.includes(userId) && !isUserHidden(userId);
}

function extractUserId(value) {
    if (!value) return null;
    if (typeof value === "string") return value;
    return value.id || value.userId || value._id || null;
}

function getCreatorId(conv) {
    if (!conv) return null;

    return extractUserId(
        conv.createdBy ||
        conv.created_by ||
        conv.creatorId ||
        conv.creator_id ||
        conv.ownerId ||
        conv.owner_id ||
        conv.userId ||
        conv.createdById
    );
}

function getParticipantIds(conv) {
    if (!conv) return [];

    const ids = [];

    const pushIds = (list) => {
        if (!Array.isArray(list)) return;
        list.forEach((item) => {
            const id = extractUserId(item);
            if (id) ids.push(id);
        });
    };

    pushIds(conv.participantIds);
    pushIds(conv.participants);
    pushIds(conv.members);
    pushIds(conv.users);
    pushIds(conv.userIds);

    const creatorId = getCreatorId(conv);
    if (creatorId && !ids.includes(creatorId)) {
        ids.push(creatorId);
    }

    return [...new Set(ids)];
}

function extractLastMessage(conv) {
    const lastMessage = conv?.lastMessage || conv?.last_message;

    if (!lastMessage) {
        return {
            content: null,
            createdAt: conv?.updatedAt || conv?.updated_at || null,
        };
    }

    if (typeof lastMessage === "string") {
        return {
            content: lastMessage,
            createdAt: conv.updatedAt || conv.updated_at || null,
        };
    }

    return {
        content: lastMessage.content || lastMessage.text || lastMessage.body || null,
        createdAt: lastMessage.createdAt || lastMessage.created_at || conv.updatedAt || null,
    };
}

function isCurrentUser(user, currentUser) {
    if (!user || !currentUser) return false;

    if (user.id && currentUser.id && user.id === currentUser.id) {
        return true;
    }

    if (currentUser.email && user.email) {
        return normalizeName(user.email) === normalizeName(currentUser.email);
    }

    return false;
}

function findUserById(allUsers, userId) {
    if (!userId) return null;
    return allUsers.find((user) => user.id === userId) || null;
}

function findUserByName(allUsers, name, excludeUserId = null) {
    const target = normalizeName(name);

    const matches = allUsers.filter((user) =>
        normalizeName(user.fullName) === target &&
        user.id !== excludeUserId &&
        !isHiddenContact(user)
    );

    if (matches.length === 0) return null;

    const preferred = matches.find((user) => VISIBLE_USER_IDS.includes(user.id));
    return preferred || matches[0];
}

/**
 * Retrouve l'interlocuteur. Si le titre = mon nom (conversation créée vers moi),
 * on cherche le créateur / l'autre participant.
 */
function findPartnerFromConversation(conv, allUsers, currentUser) {
    const currentUserId = currentUser?.id;
    const participantIds = getParticipantIds(conv);

    for (const id of participantIds) {
        if (id === currentUserId) continue;
        const partner = findUserById(allUsers, id);
        if (partner && !isCurrentUser(partner, currentUser)) {
            return partner;
        }
    }

    const creatorId = getCreatorId(conv);
    if (creatorId && creatorId !== currentUserId) {
        const creator = findUserById(allUsers, creatorId);
        if (creator && !isCurrentUser(creator, currentUser)) {
            return creator;
        }
    }

    // Participants sous forme d'objets non résolus via id
    const rawParticipants = [
        ...(Array.isArray(conv.participants) ? conv.participants : []),
        ...(Array.isArray(conv.members) ? conv.members : []),
        ...(Array.isArray(conv.users) ? conv.users : []),
    ];

    for (const raw of rawParticipants) {
        const normalized = normalizeUser(raw);
        if (normalized && !isCurrentUser(normalized, currentUser)) {
            const known = findUserById(allUsers, normalized.id);
            return known || normalized;
        }
    }

    const convName = normalizeName(conv?.name);
    const myName = normalizeName(currentUser?.fullName);

    if (convName && convName !== myName) {
        const byName = findUserByName(allUsers, conv.name, currentUserId);
        if (byName && !isCurrentUser(byName, currentUser)) {
            return byName;
        }
    }

    return null;
}

/** Score pour choisir la conversation la plus utile (celle avec des messages). */
function scoreConversation(conv) {
    if (!conv) return -1;

    const last = extractLastMessage(conv);
    const participants = getParticipantIds(conv);
    let score = 0;

    if (conv.id || conv._id || conv.conversationId) score += 20;
    if (last.content) score += 200;
    if (participants.length >= 2) score += 80;
    if (participants.length === 1) score += 20;
    if (last.createdAt) {
        const time = new Date(last.createdAt).getTime();
        if (!Number.isNaN(time)) score += Math.min(time / 1e11, 50);
    }

    return score;
}

function pickLatestEntry(a, b) {
    const scoreA = scoreConversation(a.conversation);
    const scoreB = scoreConversation(b.conversation);

    if (scoreB !== scoreA) {
        return scoreB > scoreA ? b : a;
    }

    if (!a.lastMessageAt && b.lastMessageAt) return b;
    if (!b.lastMessageAt && a.lastMessageAt) return a;

    if (a.lastMessageAt && b.lastMessageAt) {
        const aTime = new Date(a.lastMessageAt).getTime();
        const bTime = new Date(b.lastMessageAt).getTime();
        if (bTime !== aTime) {
            return bTime > aTime ? b : a;
        }
    }

    return a;
}

function getConversationCacheKey(conv) {
    if (!conv) return null;
    return (
        conv.id ||
        conv._id ||
        conv.conversationId ||
        conv.conversation_id ||
        conv.uuid ||
        conv.chatId ||
        null
    );
}

function getPreviewFromCache(conv, previewCache = {}) {
    if (!conv || !previewCache) return null;

    const keys = [
        conv.id,
        conv._id,
        conv.conversationId,
        conv.conversation_id,
        conv.uuid,
        getConversationCacheKey(conv),
    ].filter(Boolean);

    for (const key of keys) {
        if (previewCache[key]?.content) {
            return previewCache[key];
        }
    }

    return null;
}

function getConversationSortDate(conv, lastMessageAt = null) {
    return (
        lastMessageAt ||
        conv?.updatedAt ||
        conv?.updated_at ||
        conv?.lastMessageAt ||
        conv?.last_message_at ||
        conv?.createdAt ||
        conv?.created_at ||
        null
    );
}

/**
 * Construit le nom affiché d'une conversation pour la sidebar.
 */
function resolveConversationPartner(conv, allUsers, currentUser) {
    const currentUserId = currentUser?.id;
    const myName = normalizeName(currentUser?.fullName);
    let partner = findPartnerFromConversation(conv, allUsers, currentUser);

    if (partner && !hasValidDisplayName(partner)) {
        const convTitle = (conv.name || "").trim();
        if (convTitle && normalizeName(convTitle) !== myName) {
            partner = { ...partner, fullName: convTitle };
        } else {
            partner = null;
        }
    }

    if (!partner) {
        const creatorId = getCreatorId(conv);
        if (creatorId && creatorId !== currentUserId) {
            const creator = findUserById(allUsers, creatorId);
            if (creator && !isHiddenContact(creator)) {
                partner = creator;
            } else if (!isUserHidden(creatorId)) {
                partner = {
                    id: creatorId,
                    fullName: (conv.name && normalizeName(conv.name) !== myName)
                        ? conv.name
                        : "Contact",
                    email: "",
                };
            }
        }
    }

    if (!partner) {
        const convTitle = (conv.name || "").trim();
        if (convTitle && normalizeName(convTitle) !== myName && hasValidDisplayName({ fullName: convTitle })) {
            if (isUserHidden(null, convTitle)) return null;

            const byName = findUserByName(allUsers, convTitle, currentUserId);
            const otherId = getParticipantIds(conv).find((id) => id !== currentUserId);

            partner = byName || {
                id: otherId || getConversationCacheKey(conv) || convTitle,
                fullName: convTitle,
                email: "",
            };
        }
    }

    if (!partner || isCurrentUser(partner, currentUser) || isHiddenContact(partner)) {
        return null;
    }

    if (!hasValidDisplayName(partner)) return null;

    return partner;
}

/**
 * Liste des contacts :
 * - conversations récentes en premier (dernier message / dernière activité)
 * - puis contacts de la liste blanche sans conversation
 */
function buildContactList(allUsers, conversations, currentUser, previewCache = {}) {
    const currentUserId = currentUser?.id;
    const userMap = new Map(allUsers.map((user) => [user.id, user]));
    const contacts = new Map();

    const sortedConversations = [...conversations].sort((a, b) => {
        const dateA = new Date(getConversationSortDate(a, extractLastMessage(a).createdAt) || 0).getTime();
        const dateB = new Date(getConversationSortDate(b, extractLastMessage(b).createdAt) || 0).getTime();
        return dateB - dateA;
    });

    sortedConversations.forEach((conv) => {
        const partner = resolveConversationPartner(conv, allUsers, currentUser);
        if (!partner) return;

        const fromApi = extractLastMessage(conv);
        const fromCache = getPreviewFromCache(conv, previewCache);

        const lastMessage = fromCache?.content || fromApi.content;
        const lastMessageAt = getConversationSortDate(
            conv,
            fromCache?.createdAt || fromApi.createdAt
        );

        const entry = {
            user: partner,
            conversation: conv,
            lastMessage,
            lastMessageAt,
        };

        const existing = contacts.get(partner.id);

        contacts.set(partner.id, existing
            ? pickLatestEntry(existing, entry)
            : entry);
    });

    // Index des noms déjà présents (via conversations)
    const namesAlreadyPresent = new Set(
        Array.from(contacts.values()).map((c) => normalizeName(c.user?.fullName)).filter(Boolean)
    );

    VISIBLE_USER_IDS.forEach((id) => {
        if (id === currentUserId || contacts.has(id) || isUserHidden(id)) return;

        const user = userMap.get(id);
        if (!user) return;
        if (isCurrentUser(user, currentUser)) return;
        if (!hasValidDisplayName(user) || isHiddenContact(user)) return;

        // Ne pas écraser une conversation récente du même nom
        if (namesAlreadyPresent.has(normalizeName(user.fullName))) return;

        // Lier automatiquement la meilleure conversation existante
        const linkedConversation = findBestConversation(
            sortedConversations,
            user,
            currentUserId,
            currentUser?.fullName
        );

        const fromApi = extractLastMessage(linkedConversation);
        const fromCache = getPreviewFromCache(linkedConversation, previewCache);

        contacts.set(id, {
            user,
            conversation: linkedConversation,
            lastMessage: fromCache?.content || fromApi.content,
            lastMessageAt: getConversationSortDate(
                linkedConversation,
                fromCache?.createdAt || fromApi.createdAt
            ),
        });
    });

    return dedupeContactsByName(
        Array.from(contacts.values())
            .filter((contact) => {
                if (!contact?.user) return false;
                if (isCurrentUser(contact.user, currentUser)) return false;
                if (!hasValidDisplayName(contact.user)) return false;
                if (isHiddenContact(contact.user)) return false;
                return true;
            })
            .sort(compareContactsByRecency)
    );
}

function compareContactsByRecency(a, b) {
    const aActive = Boolean(a.conversation);
    const bActive = Boolean(b.conversation);

    if (aActive !== bActive) return aActive ? -1 : 1;

    const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;

    if (aTime !== bTime) return bTime - aTime;

    if (a.lastMessage && !b.lastMessage) return -1;
    if (!a.lastMessage && b.lastMessage) return 1;

    return normalizeName(a.user.fullName).localeCompare(normalizeName(b.user.fullName));
}

/** Garde un seul contact par nom (évite les doublons "david mbiya", etc.). */
function dedupeContactsByName(contacts) {
    const byName = new Map();

    contacts.forEach((contact) => {
        const key = normalizeName(contact.user?.fullName);
        if (!key) return;

        const existing = byName.get(key);
        if (!existing) {
            byName.set(key, contact);
            return;
        }

        byName.set(key, pickPreferredDuplicate(existing, contact));
    });

    return Array.from(byName.values()).sort(compareContactsByRecency);
}

function pickPreferredDuplicate(a, b) {
    // Toujours garder celui qui a un vrai dernier message / une conversation
    const score = (contact) => {
        let value = 0;
        if (contact.lastMessage) value += 100;
        if (contact.conversation) value += 50;
        if (contact.lastMessageAt) value += 20;
        if (VISIBLE_USER_IDS.includes(contact.user?.id)) value += 5;
        if (isUserHidden(contact.user?.id, contact.user?.fullName)) value -= 100;
        return value;
    };

    const scoreA = score(a);
    const scoreB = score(b);

    if (scoreB !== scoreA) {
        return scoreB > scoreA ? b : a;
    }

    return pickLatestEntry(a, b);
}

function getLastMessagePreview(contact) {
    if (contact.lastMessage) {
        return contact.lastMessage;
    }

    return "Nouvelle conversation";
}

function formatContactTime(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    const sameDay =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

    if (sameDay) {
        return date.toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
    });
}

function conversationMatchesUser(conv, user, currentUserId, currentUserFullName = null) {
    if (!conv || !user) return false;

    const participantIds = getParticipantIds(conv);
    const creatorId = getCreatorId(conv);
    const nameMatchesContact = normalizeName(conv.name) === normalizeName(user.fullName);
    const nameMatchesMe = currentUserFullName
        && normalizeName(conv.name) === normalizeName(currentUserFullName);

    if (participantIds.includes(user.id) && participantIds.includes(currentUserId)) {
        return true;
    }

    if (participantIds.includes(user.id) && creatorId === currentUserId) {
        return true;
    }

    if (participantIds.includes(currentUserId) && creatorId === user.id) {
        return true;
    }

    if (participantIds.includes(user.id) && nameMatchesContact) {
        return true;
    }

    if (nameMatchesMe && creatorId === user.id) {
        return true;
    }

    if (participantIds.length === 0 && nameMatchesContact) {
        return true;
    }

    return false;
}

function findMatchingConversations(conversations, user, currentUserId, currentUserFullName = null) {
    return conversations
        .filter((conv) => conversationMatchesUser(conv, user, currentUserId, currentUserFullName))
        .sort((a, b) => scoreConversation(b) - scoreConversation(a));
}

function findBestConversation(conversations, user, currentUserId, currentUserFullName = null) {
    const matches = findMatchingConversations(
        conversations,
        user,
        currentUserId,
        currentUserFullName
    );

    return matches[0] || null;
}
