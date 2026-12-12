# 📢 ANON WALL

<div align="center">

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Optional-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![QR Code](https://img.shields.io/badge/QR-Join-FFB454?style=for-the-badge)
![Live](https://img.shields.io/badge/Messages-Real_Time-22C55E?style=for-the-badge)

**A real-time anonymous message wall.**

*Host creates a room → participants scan the QR → pick a fake name → messages appear live on the host's big screen*

[🚀 Run Locally](#-run-locally) • [🔒 Security](#-security-notes) • [🗄️ Database](#-database) • [🚢 Deploy](#-deploy-single-service--render--railway--fly)

</div>

---

## 📖 Overview

**ANON WALL** is a **real-time anonymous message wall**.

### Core Idea

> **The host owns the screen. The room owns the conversation.**
>
> **Participants scan a QR code, pick a fake name, and messages appear live** — **no accounts, no logins, no app to install.**

### The Flow

```mermaid
flowchart LR
    Host["🖥️ Host<br/>creates a room"] --> QR["📱 QR displayed<br/>on the big screen"]
    QR --> Scan["👤 Participant<br/>scans the QR"]
    Scan --> Name["🏷️ Picks a fake name"]
    Name --> Message["💬 Sends a message"]
    Message --> Live["⚡ Appears live<br/>on the host's screen"]
    Live --> More["💬 More messages<br/>from more participants"]
    More --> Live

    style Host fill:#61DAFB,color:#000
    style QR fill:#FFB454,color:#000
    style Scan fill:#8B5CF6,color:#fff
    style Name fill:#FF6B6B,color:#fff
    style Message fill:#22C55E,color:#fff
    style Live fill:#FFD700,color:#000
    style More fill:#0f3460,color:#fff
```

---

## 🛠️ Stack

<div align="center">

| Layer | Technology |
|:-----:|-----------|
| **Frontend** | **React · TypeScript · Tailwind · Vite** · **`qrcode.react`** |
| **Backend** | **Node.js · Express · Socket.IO** |
| **Database** | **PostgreSQL** *(optional — falls back to in-memory)* |

</div>

---

## 🚀 Run Locally

### Setup

```bash
cp .env.example server/.env     # set DATABASE_URL, or leave empty for in-memory mode
npm run install:all
npm run dev                     # client :5173, server :4000
```

### 📱 Testing With Phones

> **The QR encodes the HOST PAGE'S ORIGIN.**

<div align="center">

| Do This | Not This |
|:-------:|:--------:|
| **Open the host page using your computer's LAN IP** *(e.g. `http://192.168.1.20:5173`)* | **`localhost`** — **the phone can't reach it** |
| **Keep phone + computer on the same Wi-Fi** | — |

</div>

> ⚠️ **If the host page is opened at `localhost`, the QR will encode `localhost` too — and phones will fail to connect.**

---

## 🗄️ Database

> **`database/schema.sql` is applied automatically on server start when `DATABASE_URL` is set.**

### Supported Databases

<div align="center">

| Provider | Notes |
|:--------:|-------|
| **Any PostgreSQL** | Standard connection string |
| **Supabase** | **Use its connection string and set `PGSSL=true`** |
| **In-memory (no DB)** | **Leave `DATABASE_URL` empty** — **great for local testing** |

</div>

---

## 🚢 Deploy *(Single Service — Render / Railway / Fly)*

### Steps

```bash
# 1. Build
npm run install:all && npm run build

# 2. Start
npm start     # Express serves client/dist + API + Socket.IO on $PORT
```

### Environment Variables

<div align="center">

| Variable | Required | Notes |
|:--------:|:--------:|-------|
| **`DATABASE_URL`** | No | **PostgreSQL connection string** |
| **`PGSSL`** | No | **`true` if your host requires SSL** |
| **`PORT`** | No | **Set by the platform** |

</div>

### Deployment Requirements

> - **Use HTTPS**
> - **Use a host with WebSocket support**
> - **Run ONE instance** — **rate-limit and presence state are per-process**

---

## 🔒 Security Notes

<div align="center">

| Protection | Implementation |
|:----------:|---------------|
| **🔑 Host actions require a private token** | **Stored only as a SHA-256 hash server-side** — **kept in the host's browser `localStorage`** |
| **🛡️ Message sanitization** | **Sanitized server-side AND rendered as text by React** — **double protection against XSS** |
| **⏱️ Rate limiting** | **Per-socket cooldown + per-minute cap** — **HTTP rate limit on room creation** |
| **🙈 Host token never exposed** | **Participants only receive public room data** — **the host token hash is never sent** |
| **🎭 "Anonymous" is honest** | **Means no public identity is shown** — **NOT guaranteed technical anonymity** |

</div>

### The Anonymity Contract

> **"Anonymous" means no public identity is shown to other participants.**
>
> **It does NOT mean you can't be identified technically** — **IP addresses, timing, and other metadata may still be visible to the host, the server, or third parties.**

---

## 🏗️ Architecture

### System Overview

```mermaid
flowchart TB
    subgraph CLIENT["🖥️ Client (React + Vite)"]
        HostPage["Host page<br/>big screen<br/>QR display"]
        ParticipantPage["Participant page<br/>fake name · message input"]
        LocalStorage["localStorage<br/>host token"]
    end

    subgraph SERVER["⚙️ Server (Express + Socket.IO)"]
        Routes["HTTP routes<br/>room creation"]
        Socket["Socket.IO<br/>real-time messages"]
        RateLimit["Rate limiting<br/>per-socket + HTTP"]
        Sanitize["Message sanitization"]
        TokenHash["Host token<br/>SHA-256 hashed"]
    end

    subgraph DATA["🗄️ Data"]
        Postgres[("PostgreSQL<br/><em>optional</em>")]
        Memory[("In-memory<br/><em>fallback</em>")]
    end

    subgraph SHARED["📦 Shared"]
        Types["Shared types<br/>and schema"]
    end

    CLIENT <-->|WebSocket| SERVER
    SERVER --> DATA
    SHARED --> CLIENT
    SHARED --> SERVER

    style CLIENT fill:#61DAFB,color:#000
    style SERVER fill:#000,color:#fff
    style DATA fill:#316192,color:#fff
    style SHARED fill:#FFB454,color:#000
```

### Design Principles

<div align="center">

| Principle | Implementation |
|:---------:|---------------|
| **🔑 Host token security** | **Only the SHA-256 hash is stored server-side** — **the plaintext token lives only in the host's browser** |
| **🛡️ Double XSS protection** | **Sanitized on the server AND rendered as text by React** — **either layer alone would be enough, both together make it airtight** |
| **⏱️ Rate limiting at every layer** | **Per-socket cooldown · per-minute cap · HTTP rate limit on room creation** |
| **🙈 No leakage** | **Participants only receive public room data** — **the host token hash is never sent** |
| **🎭 Honest about anonymity** | **"Anonymous" means no public identity is shown** — **not guaranteed technical anonymity** |
| **🗄️ Optional database** | **PostgreSQL when you need persistence** — **in-memory when you don't** |
| **🚀 Single-service deploy** | **Express serves both the client and the API** — **one process, one `$PORT`** |
| **⚠️ Single instance by design** | **Rate limiting and presence state are per-process** — **the deploy notes say so** |

</div>

---

## 📂 Layout

```
anon-wall/
├── client/                 React frontend
│   ├── pages/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── styles/
│
├── server/
│   └── src/
│       ├── routes/
│       ├── socket/
│       ├── services/
│       └── config/
│
├── database/               schema.sql
└── shared/                 shared types and schema
```

---

## 🗺️ Roadmap

### ✅ Current

- [x] Host creates a room
- [x] QR code displayed on the host's big screen
- [x] Participants scan the QR to join
- [x] Participants pick a fake name
- [x] Messages appear live via Socket.IO
- [x] React + TypeScript + Tailwind + Vite frontend
- [x] Node + Express + Socket.IO backend
- [x] PostgreSQL support via `DATABASE_URL`
- [x] In-memory fallback when `DATABASE_URL` is empty
- [x] Schema applied automatically on server start
- [x] Supabase compatibility with `PGSSL=true`
- [x] Single-service deploy path via `npm run build` + `npm start`
- [x] Express serves `client/dist` plus the API and Socket.IO
- [x] Host actions require a private token
- [x] Host token stored as a SHA-256 hash server-side
- [x] Host token kept in the host's browser `localStorage`
- [x] Message sanitization server-side and rendered as text by React
- [x] Per-socket cooldown and per-minute cap
- [x] HTTP rate limit on room creation
- [x] Participants only receive public room data
- [x] Host token hash never sent
- [x] Honest documentation that "anonymous" means no public identity, not guaranteed technical anonymity
- [x] LAN IP guidance for testing with phones
- [x] Single-instance deployment warning for rate limiting and presence state

### 🔜 Future Ideas

- [ ] **Moderation tools** — host can delete or hide messages
- [ ] **Message reactions** — like, heart, upvote
- [ ] **Themes** — customizable wall appearance
- [ ] **Export** — save the wall as an image or PDF
- [ ] **Timed messages** — auto-hide after a duration
- [ ] **Profanity filter** — optional, configurable
- [ ] **Multi-room** — one host manages several rooms
- [ ] **Polling mode** — for audiences who vote instead of write
- [ ] **Persistent history** — browse past rooms
- [ ] **Localization** — bilingual UI

---

## 🤝 Contributing

Contributions are welcome. Please:

1. Fork the repository
2. **Keep the host token secure** — only the SHA-256 hash server-side, plaintext only in the host's browser
3. **Preserve both sanitization layers** — server-side sanitization AND React text rendering
4. **Keep rate limiting at every layer** — per-socket, per-minute, and HTTP
5. **Never expose the host token hash** to participants
6. **Keep the anonymity contract honest** — "anonymous" means no public identity, not guaranteed technical anonymity
7. **Preserve the in-memory fallback** — a database should be optional for local testing
8. **Keep the single-service deploy path** — Express serves the client and the API
9. **Test on LAN with a real phone** before submitting
10. Submit a Pull Request

### Guidelines

- **Never log message contents or host tokens**
- **Never trust client-supplied data** — always re-validate server-side
- **Never break the `localStorage` host token flow** without a migration path
- **Never claim single-instance safety** when the rate limiter and presence are per-process
- **Never present a stub as a feature**

---

## 📜 License

MIT — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- **Socket.IO** — for real-time that just works
- **`qrcode.react`** — for making QR generation trivial
- **Every event that's ever needed a live audience wall** — this one's for you

---

<div align="center">

### 📢 SCAN. NAME. MESSAGE. WATCH.

**A real-time anonymous message wall.**

**One QR code. One big screen. Every message, live.**

<br>

> 🔒 **Host actions are token-protected. Messages are sanitized on both sides. "Anonymous" means no public identity — not guaranteed technical anonymity.**

<br>

⭐ If ANON WALL powered your event, consider giving it a star.

<br>

[⬆ Back to Top](#-anon-wall)

</div>
