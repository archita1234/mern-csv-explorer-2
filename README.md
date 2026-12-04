# CSV Explorer (MERN)

Upload a CSV, store it in MongoDB, view it in a table and refine it with multiple dynamic filters.

**Stack:** MongoDB + Mongoose, Express, React (Vite), Node.

## Features
- CSV upload (click or drag & drop), parsed on the server (`csv-parse`) and stored in MongoDB
- Automatic column type detection: number, date, category (dropdown), text
- Dynamic filters: add / remove / clear, any number at once, each with its own column + operator + value
- Type-aware operators (contains, equals, starts with, =, >, <, between, before/after, is empty ...)
- Match **All** (AND) or **Any** (OR)
- Filtering, sorting and pagination run server-side as MongoDB queries (scales to large files)

## Run locally
Requires Node 18+ and MongoDB running locally (or an Atlas URI in `server/.env`).

```bash
# terminal 1 - API
cd server
npm install
npm start            # http://localhost:5000

# terminal 2 - frontend
cd client
npm install
npm run dev          # http://localhost:5173
```

## API
- `POST /api/upload` — multipart field `file` → returns dataset (id, columns, rowCount)
- `GET /api/datasets/:id/rows?page=1&limit=50&mode=all|any&sortCol=0&sortDir=1&filters=[{"col":2,"op":"gt","v1":"10","v2":""}]`
