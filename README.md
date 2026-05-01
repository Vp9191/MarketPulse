# MarketPulse

Real-time stock tracker and portfolio dashboard. Powered by Finnhub + Yahoo Finance APIs.

## Features

- **Live Quotes** - real-time stock prices for US and Indian markets
- **Company Profile** - logo, industry, market cap, exchange info
- **Analyst Ratings** - buy/hold/sell consensus from Wall Street analysts
- **Market News** - Following (watchlist-based) and All News tabs
- **Portfolio** - track holdings with real-time P/L
- **Watchlist** - monitor symbols with live prices
- **Price Alerts** - above/below threshold notifications
- **Market Status** - open/closed badge in sidebar
- **Dark Mode** - theme toggle with persistence
- **Auth** - Firebase email/password authentication

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, Vite 6, Recharts, Lucide Icons |
| Backend | Express, Axios |
| Auth / DB | Firebase Auth, Cloud Firestore |
| Market Data | Finnhub (US stocks), Yahoo Finance (Indian/international) |

## Setup

```bash
cd backend && npm install
cd ../frontend && npm install
```

### Backend `.env`

```
FINNHUB_API_KEY=your_finnhub_api_key
PORT=5000
```

Get a free Finnhub API key at [finnhub.io](https://finnhub.io/register).

### Frontend `.env`

```
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_BACKEND_URL=http://localhost:5000
```

## Run (Development)

```bash
cd backend && npm run dev
cd frontend && npm run dev