# Taskflow CRUD app

A small CRUD sample built with React, Vite, Node.js, and Express. Tasks are stored in `server/data/items.json`.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The Express API runs on `http://localhost:3001`.

## API

- `GET /api/items` — list tasks
- `POST /api/items` — create a task (`title`, `description`, `status`)
- `PUT /api/items/:id` — update a task
- `DELETE /api/items/:id` — delete a task

Valid statuses are `open`, `in-progress`, and `done`. Run `npm run build` to create the production frontend bundle.
