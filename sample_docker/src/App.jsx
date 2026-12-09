import { useEffect, useMemo, useState } from "react";

const filters = ["all", "open", "in-progress", "done"];
const statusLabels = {
  open: "To do",
  "in-progress": "In progress",
  done: "Completed",
};

async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Request failed. Please try again.");
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", status: "open" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    request("/api/items")
      .then(setItems)
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleItems = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = filter === "all" || item.status === filter;
      const matchesSearch =
        !search ||
        item.title.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [items, filter, query]);

  const completedCount = items.filter((item) => item.status === "done").length;

  function startCreate() {
    setEditing(null);
    setForm({ title: "", description: "", status: "open" });
    setError("");
  }

  function startEdit(item) {
    setEditing(item.id);
    setForm({ title: item.title, description: item.description, status: item.status });
    setError("");
  }

  async function saveItem(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await request(editing ? `/api/items/${editing}` : "/api/items", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setItems((current) =>
        editing ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current],
      );
      setEditing(null);
      setForm({ title: "", description: "", status: "open" });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(id) {
    if (!window.confirm("Delete this task? This action can't be undone.")) return;
    setError("");
    try {
      await request(`/api/items/${id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== id));
      if (editing === id) startCreate();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Taskflow home">
          <span className="brand-mark">t</span>
          <span>taskflow</span>
        </a>
        <span className="topbar-note"><span className="live-dot" /> Your workspace</span>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
          <h1>Make room for <span>great work.</span></h1>
          <p className="welcome-copy">A little structure goes a long way. What are you working on?</p>
        </div>
        <div className="progress-card">
          <div className="progress-icon">✳</div>
          <div>
            <strong>{completedCount} <span>/ {items.length}</span></strong>
            <small>tasks completed</small>
          </div>
          <div className="progress-track"><span style={{ width: `${items.length ? (completedCount / items.length) * 100 : 0}%` }} /></div>
        </div>
      </section>

      <section className="workspace">
        <div className="task-column">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE BIG PICTURE</p>
              <h2>Your tasks <span className="count-badge">{items.length}</span></h2>
            </div>
            <button className="primary-button mobile-add" onClick={startCreate}>＋ New task</button>
          </div>

          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your tasks..."
              aria-label="Search tasks"
            />
            {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
          </label>

          <nav className="filter-tabs" aria-label="Filter tasks by status">
            {filters.map((value) => (
              <button
                key={value}
                className={filter === value ? "filter-tab active" : "filter-tab"}
                onClick={() => setFilter(value)}
              >
                {value === "all" ? "All tasks" : statusLabels[value]}
                {value === "all" && <span>{items.length}</span>}
              </button>
            ))}
          </nav>

          <div className="task-list">
            {loading ? (
              <div className="empty-state"><span className="loading-spinner" /> Loading tasks...</div>
            ) : visibleItems.length ? (
              visibleItems.map((item) => (
                <article className="task-card" key={item.id}>
                  <span className={`status-mark ${item.status}`} aria-hidden="true">
                    {item.status === "done" ? "✓" : item.status === "in-progress" ? "↻" : ""}
                  </span>
                  <div className="task-content">
                    <div className="task-title-row">
                      <h3 className={item.status === "done" ? "completed-title" : ""}>{item.title}</h3>
                      <span className={`status-pill ${item.status}`}>{statusLabels[item.status]}</span>
                    </div>
                    <p>{item.description || "No description added."}</p>
                    <small>Added {new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>
                  </div>
                  <div className="task-actions">
                    <button onClick={() => startEdit(item)} aria-label={`Edit ${item.title}`} title="Edit task">✎</button>
                    <button onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.title}`} title="Delete task">⌫</button>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">
                <span className="empty-icon">✳</span>
                <strong>{query ? "No matching tasks" : "Nothing on your plate"}</strong>
                <p>{query ? "Try another search or filter." : "Create a task to get the ball rolling."}</p>
              </div>
            )}
          </div>
        </div>

        <aside className="sidebar">
          <div className="form-card">
            <div className="form-card-heading">
              <span className="form-icon">{editing ? "✎" : "＋"}</span>
              <div>
                <p className="eyebrow">{editing ? "MAKE A CHANGE" : "START SOMEWHERE"}</p>
                <h2>{editing ? "Edit task" : "New task"}</h2>
              </div>
            </div>
            <form onSubmit={saveItem}>
              <label className="field-label" htmlFor="title">Task name</label>
              <input
                id="title"
                className="text-input"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Sketch out new ideas"
                maxLength={120}
                required
              />
              <label className="field-label" htmlFor="description">A few details <span>OPTIONAL</span></label>
              <textarea
                id="description"
                className="text-input description-input"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Add a note to future-you..."
                maxLength={500}
                rows={4}
              />
              <label className="field-label" htmlFor="status">Status</label>
              <select
                id="status"
                className="text-input status-select"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                {filters.slice(1).map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
              </select>

              {error && <p className="error-message" role="alert">{error}</p>}
              <div className="form-actions">
                {editing && <button type="button" className="cancel-button" onClick={startCreate}>Cancel</button>}
                <button className="primary-button submit-button" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save changes" : "Add task"} <span>→</span>
                </button>
              </div>
            </form>
          </div>
          <div className="tip-card">
            <span>✦</span>
            <div><strong>A small reminder</strong><p>Progress, not perfection. One task at a time.</p></div>
          </div>
        </aside>
      </section>
      <footer>Made for getting things done <span>✳</span></footer>
    </main>
  );
}

export default App;
