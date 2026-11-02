
import { Redis } from "@upstash/redis";
import { createHash } from "node:crypto";

const redis = Redis.fromEnv();

const ATTEMPTS_WINDOW_SECONDS = 30 * 60;
const LOCK_SECONDS = 5 * 60;
const LOG_KEY = "admin:security:events:v1";

function ipKey(ip: string) {
  return createHash("sha256").update(ip).digest("hex");
}

export function getClientIp(request: Request): string {
  // Prefer the platform-provided client IP header.
  // Confirm your Vercel deployment's proxy behavior before relying on
  // forwarded headers in other hosting environments.
  const ip = request.headers.get("x-real-ip")?.trim();
  if (ip) return ip.slice(0, 100);

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 100);

  return "unknown";
}

async function logEvent(
  action: string,
  ip: string,
  details: string
) {
  const event = JSON.stringify({
    id: crypto.randomUUID(),
    action,
    ip,
    details,
    timestamp: new Date().toISOString(),
  });

  await redis.lpush(LOG_KEY, event);
  await redis.ltrim(LOG_KEY, 0, 499);
}

export async function getLoginLock(ip: string) {
  const key = `admin:login:lock:${ipKey(ip)}`;
  const ttl = await redis.ttl(key);

  if (ttl > 0) {
    await logEvent("LOGIN_BLOCKED", ip, "Login attempted during active lock.");
    return { locked: true, retryAfter: ttl };
  }

  return { locked: false, retryAfter: 0 };
}

export async function recordFailedLogin(ip: string) {
  const hash = ipKey(ip);
  const attemptsKey = `admin:login:attempts:${hash}`;
  const lockKey = `admin:login:lock:${hash}`;

  // Atomically increment attempts and establish the lock.
  const result = await redis.eval<number[]>(
    `
    if redis.call("EXISTS", KEYS[2]) == 1 then
      return {2, redis.call("TTL", KEYS[2])}
    end

    local count = redis.call("INCR", KEYS[1])
    if count == 1 then
      redis.call("EXPIRE", KEYS[1], ARGV[1])
    end

    if count >= tonumber(ARGV[2]) then
      redis.call("SET", KEYS[2], "1", "EX", ARGV[3])
      redis.call("DEL", KEYS[1])
      return {1, tonumber(ARGV[3])}
    end

    return {0, count}
    `,
    [attemptsKey, lockKey],
    [
      ATTEMPTS_WINDOW_SECONDS,
      3,
      LOCK_SECONDS,
    ]
  );

  const status = Number((result as number[])[0]);
  const value = Number((result as number[])[1]);

  if (status === 2) {
    await logEvent("LOGIN_BLOCKED", ip, "Login attempted during active lock.");
    return { locked: true, retryAfter: value };
  }

  await logEvent(
    "LOGIN_FAILED",
    ip,
    `Invalid credentials. Failed attempt ${status === 1 ? 3 : value}.`
  );

  if (status === 1) {
    await logEvent(
      "LOGIN_LOCKED",
      ip,
      "Three failed attempts. Locked for five minutes."
    );
    return { locked: true, retryAfter: LOCK_SECONDS };
  }

  return { locked: false, retryAfter: 0 };
}

export async function recordSuccessfulLogin(ip: string) {
  const hash = ipKey(ip);

  await redis.del(`admin:login:attempts:${hash}`);
  await logEvent("LOGIN_SUCCESS", ip, "Admin signed in successfully.");
}

export async function getSecurityEvents() {
  const events = await redis.lrange<string>(LOG_KEY, 0, 199);
  return events.map((event) =>
    typeof event === "string" ? JSON.parse(event) : event
  );
}

