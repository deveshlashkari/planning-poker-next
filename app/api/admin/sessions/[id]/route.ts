import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { getSessionDetails } from "@/app/api/sessions/store";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, { params }: Params) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const details = await getSessionDetails(id);
    if (!details) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json({ session: details });
  } catch (err) {
    console.error("[admin/sessions] details failed:", err);
    return NextResponse.json({ error: "Failed to load session" }, { status: 500 });
  }
}
