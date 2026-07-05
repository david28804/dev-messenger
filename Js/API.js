const API_BASE_URL = "https://kadea-chat-api.onrender.com";
const API_TOKEN = "";

async function apiFetch(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_TOKEN,
      ...options.headers,
    },
  });

  return response.json();
}