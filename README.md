# VisionQuest

Gamified task tracker. Quests replace the to-do list, completing them earns XP and moves an animated runner along a journey trail, and streaks keep the daily habit alive.

## What it does

- **Quests** — daily, weekly, and one-time tasks with XP rewards and a cap on open work.
- **XP and levels** — rewards scale with task type and the active runner's buff, throttled by a daily soft and hard cap.
- **Journey** — every completion pushes the runner forward on a metre-based trail.
- **Streaks** — consecutive active days, shown on a heatmap.
- **Collectibles** — rare drops from completed quests, capped per day.
- **Events** — grouped quests with a checklist, a photo album, and per-item progress.
- **Characters** — six unlockable runners, each with an XP, distance, or shield buff.

## Stack

| Layer | Technology |
| --- | --- |
| Client | React 19, Vite 7, React Router 7, Tailwind CSS 4 |
| Server | Node.js, Express 4 |
| Database | MongoDB |

## Requirements

- Node.js 20 or newer
- MongoDB running on `mongodb://127.0.0.1:27017`

## Setup

```bash
cd client && npm install
cd ../server && npm install
```

## Run

```bash
# terminal 1
cd server
npm run dev
```

```bash
# terminal 2
cd client
npm run dev
```

## Configuration

Both are optional; the defaults above apply.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017` | Mongo connection string |
| `MONGODB_DB` | `visionquest` | Database name |

## API

All routes are under `/api`. Writes need the `x-vq-csrf` header, which the client sends automatically from the `vq_csrf` cookie.

**Auth**

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/demo` | Start a throwaway demo account |
| `POST` | `/auth/logout` | Sign out |
| `GET` | `/auth/session` | Current user and all their data |
| `POST` | `/auth/password/forgot` | Request a reset link |
| `POST` | `/auth/password/reset` | Redeem a reset token |

**Quests**

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/tasks` | Create |
| `PATCH` | `/tasks/:id` | Update |
| `DELETE` | `/tasks/:id` | Delete |
| `POST` | `/tasks/:id/toggle` | Complete or reopen |

**Events**

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/events` | Create |
| `PATCH` | `/events/:id` | Update |
| `DELETE` | `/events/:id` | Delete |
| `POST` | `/events/:id/items` | Add a checklist item |
| `PATCH` | `/events/:id/items/:itemId` | Update an item |
| `DELETE` | `/events/:id/items/:itemId` | Delete an item |
| `POST` | `/events/:id/items/:itemId/toggle` | Complete an item |
| `POST` | `/events/:id/photos` | Upload a photo |
| `DELETE` | `/events/:id/photos/:photoId` | Delete a photo |

**Profile** — `PATCH /me`, `/me/preferences`, `/me/avatar`, `/me/journey`.

## Tests

```bash
cd server
npm test
```

## Layout

```
client/
  src/components/   shared UI, including the canvas runner and journey card
  src/context/      app state and task actions
  src/lib/          game rules (gamification, journey, collectibles), API client
  src/pages/        one file per route
server/
  src/routes/       HTTP handlers
  src/domain.js     business rules, independent of Express
  src/db.js         Mongo connection, indexes, one-time backfills
  test/             integration suite
```

