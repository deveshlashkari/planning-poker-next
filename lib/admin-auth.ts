import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "admin_session";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD?.trim();
  return pw || null;
}

function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  return secret || null;
}

export function isAdminConfigured(): boolean {
  return Boolean(getAdminPassword() && getAdminSecret());
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Create a signed admin session token: `exp.nonce.sig` */
export function createAdminToken(): string | null {
  const secret = getAdminSecret();
  if (!secret) return null;
  const exp = String(Date.now() + TOKEN_TTL_MS);
  const nonce = randomBytes(16).toString("base64url");
  const payload = `${exp}.${nonce}`;
  const sig = sign(payload, secret);
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const secret = getAdminSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  if (!exp || !nonce || !sig) return false;

  const expMs = Number(exp);
  if (!Number.isFinite(expMs) || Date.now() > expMs) return false;

  const payload = `${exp}.${nonce}`;
  const expected = sign(payload, secret);

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyAdminPassword(password: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return false;
  try {
    const a = Buffer.from(password);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function adminCookieOptions(maxAgeSeconds = TOKEN_TTL_MS / 1000) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** Verify admin cookie from an incoming Request */
export function verifyAdminRequest(req: Request): boolean {
  const header = req.headers.get("cookie") ?? "";
  const match = header.match(
    new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`)
  );
  const token = match?.[1] ? decodeURIComponent(match[1]) : null;
  return verifyAdminToken(token);
}

/** Server Components / Route Handlers using next/headers cookies() */
export async function verifyAdminCookies(): Promise<boolean> {
  const jar = await cookies();
  return verifyAdminToken(jar.get(ADMIN_COOKIE)?.value);
}
