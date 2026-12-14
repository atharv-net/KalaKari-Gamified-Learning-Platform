# KalaKari

Gamified learning platform for beginner content creators.

## Stack
- Frontend: React, Vite, JavaScript and CSS
- Backend: Node.js and Express
- Database: MongoDB with Mongoose
- Authentication: bcryptjs password hashing and JWT sessions

## Requirements
- Node.js 20.19+ (or a version supported by the installed Vite release)
- MongoDB local service or a MongoDB Atlas connection string

## Setup

### 1. Frontend
From the project root:

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed.

### 2. Backend
Open a second terminal:

```bash
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Edit `server/.env` and set `MONGODB_URI` to your MongoDB connection string and `JWT_SECRET` to a long random secret. Do not commit or share this file.

### 3. Seed initial content
With MongoDB running and `server/.env` configured, open a terminal in `server` and run:

```bash
npm run seed:missions
npm run seed:achievements
```

### 4. Open the app
Visit `http://localhost:5173`. The backend health endpoint is `http://localhost:5000/api/health`.

## Main API routes
- `POST /api/signup`
- `POST /api/login`
- `GET /api/me` (Bearer token required)
- `PATCH /api/account` (Bearer token required)
- `POST /api/change-password` (Bearer token required)
- `POST /api/support` (Bearer token required)
- `GET /api/achievements` (Bearer token required)
- `GET /api/missions/progress` (Bearer token required)
- `POST /api/missions/:missionId/complete` (Bearer token required)

## Important project rules
- Easy missions award 20 XP, Medium 40 XP and Hard 70 XP.
- The backend reads XP rewards from the Mission collection; the browser cannot choose the reward.
- A user can earn XP for a mission only once.
- Levels use cumulative XP thresholds defined in the frontend project requirements.
- Achievements: First Step (1 mission), Consistent Creator (5 missions), Dedicated Learner (10 missions).

## Notes
The starter content currently contains three missions. The five- and ten-mission achievements cannot unlock until enough distinct missions are added and seeded. Draft submissions are saved locally in the current browser; completed mission submissions and XP are persisted in MongoDB.
