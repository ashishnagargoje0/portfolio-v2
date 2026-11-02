"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { recordAdminActivity } from "@/lib/admin-activity";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        recordAdminActivity("LOGIN_FAILED", "An unsuccessful admin login attempt.");
        setError(result.error || "Login failed");
        return;
      }

      recordAdminActivity("LOGIN_SUCCESS", "Admin signed in successfully.");
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-shell">
      <section className="admin-card">
        <div className="admin-symbol">⌘_</div>
        <p className="admin-eyebrow">RESTRICTED ACCESS</p>
        <h1>Admin Console</h1>
        <p className="admin-muted">
          Authenticate to access your private workspace.
        </p>

        <form onSubmit={handleSubmit} className="admin-form">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="admin-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "AUTHENTICATING..." : "SIGN IN →"}
          </button>
        </form>

        <a className="admin-back" href="/">← Back to portfolio</a>
      </section>
    </main>
  );
}
