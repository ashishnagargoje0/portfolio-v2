import { NextResponse } from "next/server";
import {
  createAdminSession,
  isAdminAuthenticated,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");

  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }

  await createAdminSession();

  return NextResponse.json({ authenticated: true });
}
