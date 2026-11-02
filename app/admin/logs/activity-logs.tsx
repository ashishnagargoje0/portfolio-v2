"use client";

import { useEffect, useMemo, useState } from "react";

type ActivityLog = {
  id: string;
  action: string;
  details: string;
  timestamp: string;
};

const STORAGE_KEY = "ashish-admin-activity-logs-v1";

function formatDate(timestamp: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString();
}

function localDate(timestamp: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function actionTone(action: string) {
  if (action.includes("FAILED") || action.includes("ERROR")) return "danger";
  if (action.includes("LOGOUT") || action.includes("TIMEOUT")) return "warning";
  if (action.includes("DELETE")) return "danger";
  if (action.includes("LOGIN") || action.includes("SUCCESS")) return "success";
  return "neutral";
}

export default function AdminActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];

      if (Array.isArray(parsed)) {
        const validLogs = parsed.filter(
          (item): item is ActivityLog =>
            item !== null &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            typeof item.action === "string" &&
            typeof item.details === "string" &&
            typeof item.timestamp === "string"
        );

        setLogs(validLogs);
      }
    } catch {
      setLogs([]);
    }
  }, []);

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesSearch =
        `${log.action} ${log.details}`.toLowerCase().includes(query);
      const matchesDate = date ? localDate(log.timestamp) === date : true;
      return matchesSearch && matchesDate;
    });
  }, [logs, search, date]);

  const successfulLogins = logs.filter(
    (log) => log.action === "LOGIN_SUCCESS"
  ).length;

  const failedLogins = logs.filter(
    (log) => log.action === "LOGIN_FAILED"
  ).length;

  const latestActivity = logs.length
    ? formatDate(
        [...logs].sort(
          (a, b) =>
            new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime()
        )[0].timestamp
      )
    : "No activity yet";

  return (
    <main className="admin-page activity-page">
      <section className="activity-center">
        <a className="activity-back-link" href="/admin">
          <span aria-hidden="true">←</span> Admin overview
        </a>

        <header className="activity-hero">
          <div className="activity-hero-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3 19 6v5c0 4.5-2.9 7.8-7 10-4.1-2.2-7-5.5-7-10V6l7-3Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="m9 12 2 2 4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="activity-hero-copy">
            <p className="activity-kicker">04 / SECURITY CENTER</p>
            <h1>Activity Logs</h1>
            <p>
              Monitor recorded events across your private admin workspace.
            </p>
          </div>

          <span className="activity-local-status">
            <span /> LOCAL STORAGE
          </span>
        </header>

        <div className="activity-notice">
          <span aria-hidden="true">i</span>
          Logs are stored in this browser only. They are not synced between
          devices and may be lost if browser data is cleared.
        </div>

        <div className="activity-stats">
          <article className="activity-stat-card">
            <div className="activity-stat-top">
              <span>Total events</span>
              <span className="activity-stat-icon">↗</span>
            </div>
            <strong>{logs.length.toLocaleString()}</strong>
            <small>Recorded in this browser</small>
          </article>

          <article className="activity-stat-card">
            <div className="activity-stat-top">
              <span>Successful logins</span>
              <span className="activity-stat-icon green">✓</span>
            </div>
            <strong>{successfulLogins.toLocaleString()}</strong>
            <small>LOGIN_SUCCESS events</small>
          </article>

          <article className="activity-stat-card">
            <div className="activity-stat-top">
              <span>Failed logins</span>
              <span className="activity-stat-icon red">!</span>
            </div>
            <strong>{failedLogins.toLocaleString()}</strong>
            <small>LOGIN_FAILED events</small>
          </article>
        </div>

        <section className="activity-panel">
          <div className="activity-panel-heading">
            <div>
              <p className="activity-kicker">EVENT HISTORY</p>
              <h2>Recent activity</h2>
            </div>
            <span className="activity-total-pill">
              {filteredLogs.length} shown
            </span>
          </div>

          <div className="activity-filter-bar">
            <label className="activity-search">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="m16 16 4 4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="search"
                placeholder="Search actions or details..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search activity logs"
              />
            </label>

            <label className="activity-date-filter">
              <span>Date</span>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                aria-label="Filter by date"
              />
            </label>

            {(search || date) && (
              <button
                className="activity-clear-filter"
                type="button"
                onClick={() => {
                  setSearch("");
                  setDate("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="activity-results-line">
            Showing <strong>{filteredLogs.length}</strong> of{" "}
            <strong>{logs.length}</strong> recorded events
          </div>

          {filteredLogs.length === 0 ? (
            <div className="activity-empty">
              <div className="activity-empty-icon" aria-hidden="true">⌕</div>
              <h3>No activity found</h3>
              <p>
                {logs.length
                  ? "Try changing your search or date filter."
                  : "Recorded events will appear here when the application logs them."}
              </p>
              {(search || date) && (
                <button
                  type="button"
                  className="activity-clear-filter"
                  onClick={() => {
                    setSearch("");
                    setDate("");
                  }}
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className="activity-log-table-wrap">
              <table className="activity-log-table">
                <thead>
                  <tr>
                    <th>Date &amp; time</th>
                    <th>Action</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="activity-log-date">
                        <time dateTime={log.timestamp}>
                          {formatDate(log.timestamp)}
                        </time>
                      </td>
                      <td>
                        <span
                          className={`activity-action-badge activity-tone-${actionTone(
                            log.action
                          )}`}
                        >
                          <span className="activity-action-dot" />
                          {log.action}
                        </span>
                      </td>
                      <td className="activity-log-details">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <footer className="activity-panel-footer">
            <span className="activity-footer-indicator" />
            Read-only activity view
            <span className="activity-footer-spacer" />
            Latest event: {latestActivity}
          </footer>
        </section>

        <footer className="activity-page-footer">
          <span>SECURITY / ACTIVITY MONITOR</span>
          <span>Logs cannot be deleted from this page.</span>
        </footer>
      </section>
    </main>
  );
}
