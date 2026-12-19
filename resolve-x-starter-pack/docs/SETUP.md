# Local Setup

## Prerequisites
- Node.js LTS and npm
- MongoDB local instance or managed MongoDB connection string
- Git

## 1. Clone and install
```bash
git clone <your-public-repository-url>
cd resolve-x
```

Install client and server dependencies separately:
```bash
cd server
npm install
cd ../client
npm install
```

## 2. Configure environment
Create `server/.env` based on `server/.env.example` and `client/.env` based on `client/.env.example` if required by your setup. Use your own local values. Never commit `.env`.

## 3. Run
Start the backend:
```bash
cd server
npm run dev
```

Start the frontend in another terminal:
```bash
cd client
npm run dev
```

Open the local URL printed by Vite. Confirm `GET /api/v1/health` responds.

## 4. Tests
Use the test commands defined in each package.json. Document the exact commands and actual outcomes in the README.

## Notes
This is a setup template. Update commands if your generated project uses different scripts or package managers. Add a seed command only after implementing and reviewing a safe seed script.
