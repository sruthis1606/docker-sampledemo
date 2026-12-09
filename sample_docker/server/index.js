import express from "express";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 3001;
const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "items.json");
const statuses = new Set(["open", "in-progress", "done"]);

app.use(express.json());

async function readItems() {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

async function writeItems(items) {
  await writeFile(dataFile, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

function validateItem(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const status = body.status;

  if (!title || title.length > 120) {
    return { error: "Title is required and must be 120 characters or fewer." };
  }
  if (description.length > 500) {
    return { error: "Description must be 500 characters or fewer." };
  }
  if (!statuses.has(status)) {
    return { error: "Choose a valid status." };
  }
  return { value: { title, description, status } };
}

app.get("/api/items", async (_request, response, next) => {
  try {
    response.json(await readItems());
  } catch (error) {
    next(error);
  }
});

app.post("/api/items", async (request, response, next) => {
  const result = validateItem(request.body);
  if (result.error) {
    return response.status(400).json({ error: result.error });
  }

  try {
    const items = await readItems();
    const item = { id: randomUUID(), ...result.value, createdAt: new Date().toISOString() };
    items.unshift(item);
    await writeItems(items);
    response.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

app.put("/api/items/:id", async (request, response, next) => {
  const result = validateItem(request.body);
  if (result.error) {
    return response.status(400).json({ error: result.error });
  }

  try {
    const items = await readItems();
    const index = items.findIndex((item) => item.id === request.params.id);
    if (index === -1) {
      return response.status(404).json({ error: "Task not found." });
    }

    items[index] = { ...items[index], ...result.value };
    await writeItems(items);
    response.json(items[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/items/:id", async (request, response, next) => {
  try {
    const items = await readItems();
    const remaining = items.filter((item) => item.id !== request.params.id);
    if (remaining.length === items.length) {
      return response.status(404).json({ error: "Task not found." });
    }

    await writeItems(remaining);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
app.use(express.static(clientDist));

app.get("*", (request, response, next) => {
  if (request.path.startsWith("/api/")) {
    return next();
  }
  response.sendFile(path.join(clientDist, "index.html"), (error) => {
    if (error) {
      next(error);
    }
  });
});

app.use((request, response) => {
  response.status(404).json({ error: "Not found." });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(port, () => {
  console.log(`Taskflow API listening on http://localhost:${port}`);
});
