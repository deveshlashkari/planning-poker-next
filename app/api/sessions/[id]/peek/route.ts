import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { getPrivateVotes } from "../../../sessions/store";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * Admin-only: unrevealed votes for a session, keyed by playerId.
 * Non-admins get a plain 404 so the endpoint looks like it doesn't exist.
 */
export async function GET(req: Request, { params }: Params) {
  const notFound = () =>
    NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!verifyAdminRequest(req)) return notFound();

  const { id } = await params;
  const votes = await getPrivateVotes(id);
  if (!votes) return notFound();

  return NextResponse.json(
    { votes },
    { headers: { "Cache-Control": "no-store" } }
  );
}
