"use client";

export const ADMIN_ACTIVITY_KEY = "ashish-admin-activity-logs-v1";

export type AdminActivityLog = {
  id: string;
  action: string;
  details: string;
  timestamp: string;
};

export function recordAdminActivity(
  action: string,
  details: string
): void {
  try {
    const existing = localStorage.getItem(ADMIN_ACTIVITY_KEY);
    const parsed: unknown = existing ? JSON.parse(existing) : [];

    const logs: AdminActivityLog[] = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is AdminActivityLog =>
            item !== null &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            typeof item.action === "string" &&
            typeof item.details === "string" &&
            typeof item.timestamp === "string"
        )
      : [];

    logs.unshift({
      id: crypto.randomUUID(),
      action,
      details,
      timestamp: new Date().toISOString(),
    });

    // Keep the most recent 2,000 events.
    localStorage.setItem(
      ADMIN_ACTIVITY_KEY,
      JSON.stringify(logs.slice(0, 2000))
    );
  } catch {
    // Logging must never interrupt an admin action.
  }
}
