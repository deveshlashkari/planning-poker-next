import { NextResponse } from "next/server";
import { verifyAdminCookies } from "@/lib/admin-auth";

export async function GET() {
  const ok = await verifyAdminCookies();
  return NextResponse.json({ authenticated: ok });
}
