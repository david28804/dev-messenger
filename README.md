# Kadea Chat

Application web de messagerie en HTML, Tailwind CSS et JavaScript, connectée à l’API Kadea Chat.

**API :** `https://kadea-chat-api.onrender.com`

## Fonctionnalités

- Inscription et connexion
- Chat privé (contacts, conversations, messages)
- Recherche de contacts et dans la conversation
- Profil utilisateur + bio
- Thème clair / sombre
- Interface responsive

## Technologies

- HTML5, Tailwind CSS (CDN), JavaScript, Font Awesome

## Structure du projet

```text
projetfinal/
├── index.html          # Connexion
├── register.html       # Inscription
├── loading.html        # Vérification du token
├── chat.html           # Messagerie
├── profile.html        # Profil
├── css/theme.css
├── Js/
│   ├── API.js
│   ├── login.js
│   ├── register.js
│   ├── auth.js
│   ├── chat.js
│   ├── maskUser.js
│   ├── profile.js
│   └── theme.js
├── doc/
└── README.md
```

## Parcours

1. Inscription → `register.html`
2. Connexion → `index.html`
3. Chargement → `loading.html`
4. Chat → `chat.html`

## Lancement

Ouvrir le projet avec **Live Server**, puis aller sur `index.html`.

## Auteur

David Mbiya
