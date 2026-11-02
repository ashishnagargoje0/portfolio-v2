import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminSession } from "@/lib/admin-auth";


export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const username =
      typeof body.username === "string" ? body.username : "";
    const password =
      typeof body.password === "string" ? body.password : "";

    const fs = await import("node:fs");
    const path = await import("node:path");

    const envText = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
    const envValues = Object.fromEntries(
      envText.split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith("#") && line.includes("="))
        .map(line => {
          const i = line.indexOf("=");
          return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
        })
    );

    const expectedUsername = process.env.ADMIN_USERNAME || envValues.ADMIN_USERNAME;
    const passwordHash = process.env.ADMIN_PASSWORD_HASH || envValues.ADMIN_PASSWORD_HASH;

    console.log("[admin-env-check]", {
      usernamePresent: Boolean(expectedUsername),
      hashPresent: Boolean(passwordHash),
      usernameLength: expectedUsername?.length ?? 0,
      hashLength: passwordHash?.length ?? 0,
    });

    if (!expectedUsername || !passwordHash) {
      return NextResponse.json(
        { error: "Admin authentication is not configured" },
        { status: 500 }
      );
    }

    const validPassword = await bcrypt.compare(password, passwordHash);

    console.info("[admin-login]", {
      usernameMatches: username === expectedUsername,
      passwordMatches: validPassword,
      usernameLength: username.length,
      passwordLength: password.length,
    });

    if (username !== expectedUsername || !validPassword) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    await createAdminSession();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in" },
      { status: 400 }
    );
  }
}
