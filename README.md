# 🔎 SiteScope — Website Audit Portal

A comprehensive website auditing tool that analyzes websites across **5 key dimensions**: SEO, Performance, Security, Accessibility, and Marketing Readiness.

![Overall Score](https://img.shields.io/badge/Overall_Score-68%2F100-blue)
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🚀 Features

- **🔍 SEO Audit** — Title tags, meta descriptions, headings, canonical URLs, Open Graph tags, structured data
- **⚡ Performance Analysis** — Page size, load time, image optimization, CSS/JS minification, lazy loading
- **🔒 Security Check** — HTTPS, HSTS, CSP, X-Frame-Options, X-Content-Type-Options, referrer policy
- **♿ Accessibility Scan** — Alt text, form labels, ARIA landmarks, color contrast, heading hierarchy
- **📈 Marketing Readiness** — Meta tags, social sharing, analytics tracking, conversion elements, structured data

## 📸 Screenshots

| Landing Page | Dashboard | Audit Results |
|---|---|---|
| Marketing page with live demo | Authenticated audit interface | Detailed score breakdown |

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js, Prisma ORM, SQLite
- **Frontend:** Vanilla HTML/CSS/JS, Chart.js
- **Auth:** JWT (JSON Web Tokens) with bcrypt password hashing
- **Features:** Rate limiting, request compression, i18n support (EN/UR/AR)

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
git clone https://github.com/sadia-cmd/SiteScope-Website-Audit-Porta-.git
cd SiteScope-Website-Audit-Porta-
npm install
```

### Setup

```bash
# Copy and configure environment variables
cp .env.example .env

# Set up database
npx prisma generate
npx prisma db push
```

### Run

```bash
node server.js
```

The server starts on `http://localhost:3000`.

### Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | SQLite database path | `file:./dev.db` |
| `JWT_SECRET` | Secret key for JWT tokens | *(required)* |

## 📁 Project Structure

```
├── server.js              # Express server entry point
├── middleware/
│   └── auth.js            # JWT authentication middleware
├── routes/
│   ├── auth.js            # Login, signup, forgot password
│   └── audit.js           # Audit endpoints (full + quick)
├── utils/
│   └── audit-engine.js    # Core audit logic (SEO, speed, security, accessibility, marketing)
├── prisma/
│   └── schema.prisma      # Database schema
├── public/
│   ├── index.html         # Landing page with live demo
│   ├── dashboard.html     # Authenticated audit dashboard
│   ├── history.html       # Audit history
│   ├── css/
│   │   ├── landing.css    # Landing page styles
│   │   └── dashboard.css  # Dashboard styles
│   └── js/
│       ├── landing.js     # Landing page logic
│       ├── dashboard.js   # Dashboard logic + chart rendering
│       └── i18n.js        # Internationalization (EN/UR/AR)
└── .env.example           # Environment template
```

## 🌐 API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | No | Create account |
| `POST` | `/api/auth/login` | No | Login |
| `POST` | `/api/auth/forgot-password` | No | Reset password |
| `GET` | `/api/auth/me` | Yes | Get current user |
| `POST` | `/api/audit/quick` | No | Quick audit (landing page demo) |
| `POST` | `/api/audit` | Yes | Full authenticated audit |
| `GET` | `/api/audit/history` | Yes | Audit history |

## 🌍 Internationalization

Supports three languages:
- 🇬🇧 English (EN)
- 🇵🇰 Urdu (UR)
- 🇸🇦 Arabic (AR)

## 📝 License

MIT License

---

Built with ❤️ for better, faster, more accessible websites.
