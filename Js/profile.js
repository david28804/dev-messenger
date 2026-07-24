document.addEventListener("DOMContentLoaded", async () => {

    const token = requireAuth();
    if (!token) return;

    const profileName = document.querySelector("#profileName");
    const profileEmail = document.querySelector("#profileEmail");
    const profileAvatar = document.querySelector("#profileAvatar");
    const profileUsername = document.querySelector("#profileUsername");
    const memberSince = document.querySelector("#memberSince");
    const bioText = document.querySelector("#bioText");
    const bioEditor = document.querySelector("#bioEditor");
    const bioInput = document.querySelector("#bioInput");
    const bioCounter = document.querySelector("#bioCounter");
    const editBioBtn = document.querySelector("#editBioBtn");
    const saveBioBtn = document.querySelector("#saveBioBtn");
    const cancelBioBtn = document.querySelector("#cancelBioBtn");
    let currentBio = "";

    function getBioStorageKey(user) {
        return `bio:${user?.id || user?.email || "default"}`;
    }

    try {
        const { response, data } = await apiFetch("/auth/me", {
            headers: getAuthHeaders(token),
        });

        if (!response.ok) {
            logout();
            return;
        }

        const user = normalizeUser(data.data?.user || data.data);
        if (!user) {
            logout();
            return;
        }

        localStorage.setItem("user", JSON.stringify(user));

        const displayName = getDisplayName(user);
        const initials = getInitials(displayName);
        const bioStorageKey = getBioStorageKey(user);

        if (profileName) profileName.textContent = displayName;
        if (profileEmail) profileEmail.textContent = user.email || "—";
        if (profileAvatar) profileAvatar.textContent = initials;
        if (profileUsername) profileUsername.textContent = displayName;

        if (memberSince) {
            const dateLabel = user.createdAt
                ? new Date(user.createdAt).toLocaleDateString("fr-FR", {
                    month: "long",
                    year: "numeric",
                })
                : "—";

            memberSince.innerHTML = `
                <i class="fa-regular fa-calendar text-xs"></i>
                Membre depuis ${dateLabel}
            `;
        }

        currentBio = localStorage.getItem(bioStorageKey) || user.bio || "";

        if (bioText) {
            bioText.textContent = currentBio || "Aucune bio";
        }

        function updateBioCounter() {
            if (!bioInput || !bioCounter) return;
            bioCounter.textContent = `${bioInput.value.length} / 200`;
        }

        function openBioEditor() {
            if (!bioEditor || !bioInput) return;
            bioEditor.classList.remove("hidden");
            bioInput.value = currentBio;
            updateBioCounter();
            bioInput.focus();
            bioInput.setSelectionRange(bioInput.value.length, bioInput.value.length);
        }

        function closeBioEditor() {
            if (!bioEditor) return;
            bioEditor.classList.add("hidden");
        }

        if (bioInput) {
            bioInput.addEventListener("input", updateBioCounter);
        }

        if (editBioBtn) {
            editBioBtn.addEventListener("click", openBioEditor);
        }

        if (cancelBioBtn) {
            cancelBioBtn.addEventListener("click", closeBioEditor);
        }

        if (saveBioBtn) {
            saveBioBtn.addEventListener("click", () => {
                if (!bioInput) return;

                currentBio = bioInput.value.trim();
                localStorage.setItem(bioStorageKey, currentBio);

                if (bioText) {
                    bioText.textContent = currentBio || "Aucune bio";
                }

                closeBioEditor();
            });
        }

    } catch (error) {
        console.error(error);
    }

});
