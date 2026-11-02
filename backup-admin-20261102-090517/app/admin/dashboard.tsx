"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";


export default function AdminDashboard() {
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let loggingOut = false;

    const logoutOnIdle = async () => {
      if (loggingOut) return;
      loggingOut = true;

      try {
        await fetch("/api/admin/logout", {
          method: "POST",
          credentials: "same-origin",
        });
      } finally {
        window.location.replace("/admin/login?reason=idle");
      }
    };

    const resetIdleTimer = () => {
      clearTimeout(timeout);
      timeout = setTimeout(logoutOnIdle, 60_000);
    };

    const events = [
      "mousemove", "mousedown", "keydown",
      "touchstart", "scroll", "click",
    ] as const;

    events.forEach((event) =>
      window.addEventListener(event, resetIdleTimer, { passive: true })
    );

    resetIdleTimer();

    return () => {
      clearTimeout(timeout);
      events.forEach((event) =>
        window.removeEventListener(event, resetIdleTimer)
      );
    };
  }, []);

  const router = useRouter();
  const [note, setNote] = useState("");

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <main className="admin-shell admin-dashboard">
      <section className="admin-card admin-wide">
        <div className="admin-dashboard-top">
          <div>
            <p className="admin-eyebrow">PRIVATE WORKSPACE / 01</p>
            <h1>Welcome, Admin.</h1>
            <p className="admin-muted">
              Your private control center is online.
            </p>
          </div>
          <button className="admin-logout" onClick={logout}>Log out</button>
        </div>

        <div className="admin-status">
          <span className="admin-status-dot" />
          Authenticated session · expires after 2 hours
        </div>

        <div className="admin-feature-grid">
          <article>
            <span>01 / NOTES</span>
            <h2>Private Notes</h2>
            <p>Personal notes workspace — persistent storage will be added next.</p>
          </article>
          <article>
            <span>02 / VAULT</span>
            <h2>File Vault</h2>
            <p>Encrypted file storage and protected downloads are the next step.</p>
          </article>
          <article>
            <span>03 / LOCAL</span>
            <h2>Device Gallery</h2>
            <p>A device-specific photo gallery can store items locally in this browser.</p>
          </article>
        </div>

        <div className="admin-note-preview">
          <label htmlFor="quick-note">Quick note preview</label>
          <textarea
            id="quick-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Type a temporary note..."
            rows={4}
          />
          <p className="admin-muted">
            Preview only — this note is not saved yet.
          </p>
        </div>
      </section>
    </main>
  );
}
