document.addEventListener("DOMContentLoaded", () => {

    if (document.body?.dataset?.page !== "loading") return;

    initLoading();

});

async function initLoading() {
    const token = getToken();

    if (!token) {
        window.location.replace("index.html");
        return;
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

        localStorage.setItem("user", JSON.stringify(user));
        window.location.replace("chat.html");

    } catch (error) {
        console.error(error);
        logout();
    }
}
