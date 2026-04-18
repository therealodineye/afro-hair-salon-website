# Afro Hair Salon — Full-Stack Website Template

> **Live demo:** [constancehairart.com](https://constancehairart.com)
> Built for **Constance's Hair Art** — a premium African hair salon in Stavanger, Norway, specialising in braiding, knotless braids, cornrows, twists, and kids' styles.

**Developed by [TheRealOdinEYE](https://github.com/TheRealOdinEYE)**

A production-ready, fully featured website template for afro and African hair salons. Built with Next.js 14, deployed via Docker, and packed with features purpose-built for a modern hair salon business.

---

## Features

### Customer-facing
- **Responsive homepage** with hero video, gallery grid, services overview, and Instagram feed integration
- **Online booking system** — customers pick a service, date, and time slot; confirmation emails sent automatically
- **AI-powered chatbot** (Google Gemini 2.0 Flash) that answers questions about services, prices, and opening hours in both **Norwegian and English** (auto-detected)
- **Human handoff** — customer types "I want to talk to Constance" and the full conversation is forwarded to **Telegram** instantly; the salon owner replies via `/reply` command and messages appear live in the chat
- **Image upload in chat** — customers can send a photo of a hairstyle they want; the bot describes it and suggests matching services
- **SEO optimised** — sitemap, robots.txt, Open Graph tags, and structured metadata
- **Bilingual** — Norwegian and English throughout (chatbot auto-switches language)

### Admin panel (`/admin`)
- View and manage all upcoming appointments
- Confirm or cancel bookings with one click
- Change admin password
- Google Calendar two-way sync — bookings appear in Google Calendar and Calendar events block availability on the website
- Webhook-based real-time sync

### Technical
- **Streaming chatbot responses** via Server-Sent Events (SSE)
- **RAG (Retrieval-Augmented Generation)** — chatbot answers are grounded in your own markdown knowledge base (services, prices, opening hours, FAQ)
- **Rate limiting** on all API routes
- **httpOnly cookie session** binding to prevent session spoofing
- **Docker Compose** deployment — single command to build and run
- **SQLite via Prisma 7** — zero-config database, data survives rebuilds via Docker volume
- **Security headers** — CSP, HSTS, X-Frame-Options, and more
- **bcrypt password hashing** (12 rounds)
- Non-root Docker user

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | SQLite via Prisma 7 |
| Auth | NextAuth.js v4 (Credentials + JWT) |
| AI Chatbot | Google Gemini 2.0 Flash |
| RAG | Keyword-scored markdown sections |
| Human Handoff | Telegram Bot API |
| Email | Nodemailer (SMTP / Gmail) |
| Calendar sync | Google Calendar API |
| Container | Docker + Docker Compose |

---

## Quick Start (Docker)

### 1. Clone the repository

```bash
git clone https://github.com/TheRealOdinEYE/website-hair-art.git
cd website-hair-art
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in all required values (see [Environment Variables](#environment-variables) below).

### 3. Build and start

```bash
docker compose up -d --build
```

The site will be available at **http://localhost:8081**

On first start the entrypoint automatically:
- Runs Prisma migrations
- Seeds the database with services and a default admin user
- Starts the Next.js server

### 4. Register the Telegram webhook

After the site is live, run this once to connect Telegram:

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook" \
  -d "url=https://your-domain.com/api/chat/telegram-webhook" \
  -d "secret_token=<YOUR_WEBHOOK_SECRET>" \
  -d "allowed_updates=[\"message\"]"
```

### 5. Subsequent restarts (no rebuild needed)

```bash
docker compose restart
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in the values.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | SQLite path — `file:/data/hair-art.db` in Docker |
| `NEXTAUTH_URL` | Yes | Full public URL, e.g. `https://yourdomain.com` |
| `NEXTAUTH_SECRET` | Yes | Random secret — `openssl rand -base64 32` |
| `SMTP_HOST` | Yes | SMTP server, e.g. `smtp.gmail.com` |
| `SMTP_PORT` | Yes | `587` (TLS) or `465` (SSL) |
| `SMTP_USER` | Yes | SMTP username / email address |
| `SMTP_PASS` | Yes | SMTP password or Gmail App Password |
| `SMTP_FROM` | Yes | Display name + address for outbound emails |
| `OWNER_EMAIL` | Yes | Receives booking notification emails |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key |
| `TELEGRAM_BOT_TOKEN` | Yes | Telegram bot token from @BotFather |
| `TELEGRAM_CHAT_ID` | Yes | Chat/group ID to receive handoff notifications |
| `TELEGRAM_TOPIC_ID` | No | Topic/thread ID if using a Telegram forum group |
| `TELEGRAM_WEBHOOK_SECRET` | Yes | Random secret to authenticate Telegram webhooks |
| `GOOGLE_CLIENT_ID` | No | For Google Calendar sync |
| `GOOGLE_CLIENT_SECRET` | No | For Google Calendar sync |
| `GOOGLE_WEBHOOK_TOKEN` | No | Random token for Google Calendar push notifications |
| `INSTAGRAM_ACCESS_TOKEN` | No | For Instagram feed on homepage |
| `INSTAGRAM_USER_ID` | No | Your Instagram user ID |

> **Gmail users:** Use an [App Password](https://support.google.com/accounts/answer/185833), not your regular password.

---

## Chatbot Setup

### 1. Get a Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a project and enable billing for production use (free tier has daily limits)
3. Create an API key and add it to `.env`

### 2. Set up Telegram human handoff

**Create a bot:**
1. Open Telegram → search **@BotFather** → `/newbot`
2. Copy the bot token

**Get your chat ID:**
- Personal chat: message **@userinfobot**
- Group: add the bot, send a message, then check `https://api.telegram.org/bot<TOKEN>/getUpdates`

**Register the webhook** (see Quick Start step 4 above).

### How the handoff works

```
Customer                    Chatbot                 Telegram (owner)
   |                           |                          |
   | "I want to talk to        |                          |
   |  Constance"               |                          |
   |-------------------------->|                          |
   |                           |-- Full transcript ------>|
   |<-- "Connecting you..." ---|                          |
   |                           |                          |
   |                           |  /reply a3f2b1c9 Hello!  |
   |                           |<-------------------------|
   |<-- "Hello! How can I -----|                          |
   |    help you?"             |                          |
```

Reply from Telegram with:
```
/reply <session-id-8-chars> Your message here
```

The session ID is shown in the handoff notification. Replies appear in the customer's chat within 4 seconds.

---

## Knowledge Base (RAG)

The chatbot is grounded in your own markdown files under `/data`. Edit them to match your salon — no code changes needed.

| File | Contents |
|---|---|
| `data/services.md` | Services with descriptions, durations, and starting prices |
| `data/prices.md` | Full pricing table |
| `data/faq.md` | Frequently asked questions (bilingual) |
| `data/opening_hours.md` | Opening hours and booking policy |
| `data/contact.md` | Address, phone, and directions |

After editing, rebuild:
```bash
docker compose up -d --build
```

Or copy files directly without rebuilding:
```bash
docker cp data/services.md hair-art:/app/data/services.md
```

---

## Admin Panel

Access at `/admin` — default credentials:
- **Username:** `constance`
- **Password:** `constance2024`

> Change the password immediately after first login.

---

## Local Development

```bash
# Install dependencies
npm install

# Copy env and edit with local values
cp .env.example .env

# Run migrations and seed
npx prisma migrate dev
npm run db:seed

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
website-hair-art/
├── data/                          # RAG knowledge base (markdown)
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── page.tsx               # Home page
│   │   ├── booking/               # Online booking
│   │   ├── gallery/               # Gallery page
│   │   ├── contact/               # Contact page
│   │   ├── admin/                 # Admin panel
│   │   └── api/
│   │       ├── book/              # Booking API
│   │       ├── chat/              # Chatbot SSE + Telegram webhook
│   │       └── ...
│   ├── components/
│   │   ├── ChatWidget.tsx         # Floating AI chat UI
│   │   └── ...
│   └── lib/
│       ├── gemini.ts              # Gemini 2.0 Flash streaming client
│       ├── telegram.ts            # Telegram Bot API helpers
│       ├── rag.ts                 # RAG context retrieval
│       ├── rate-limit.ts          # In-memory rate limiter
│       └── ...
├── Dockerfile
├── docker-compose.yml
└── docker-entrypoint.sh
```

---

## Production Checklist

- [ ] Update `NEXTAUTH_URL` to your domain
- [ ] Generate a new `NEXTAUTH_SECRET` (`openssl rand -base64 32`)
- [ ] Set real SMTP credentials
- [ ] Set a strong `TELEGRAM_WEBHOOK_SECRET`
- [ ] Register the Telegram webhook (see Quick Start step 4)
- [ ] Change the default admin password
- [ ] Configure your reverse proxy with `proxy_buffering off` for SSE
- [ ] Update the knowledge base markdown files with your salon's details

**Nginx config for SSE (required for chatbot streaming):**
```nginx
location / {
    proxy_pass http://localhost:8081;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_cache off;
}
```

---

## License

MIT © [TheRealOdinEYE](https://github.com/TheRealOdinEYE)

See [LICENSE](./LICENSE) for full text.

---

## Attribution

This project was developed by **TheRealOdinEYE**. If you use this as a base for your own project, attribution is appreciated but not required under the MIT license. The attribution comments in the source files must not be removed.
