// Who is calling the Swarm endpoints. The lab has no accounts: every browser gets an
// anonymous visitor id in a signed cookie, and a visitor can mint signed tokens for the
// agents they connect (an agent token, or a hub token that "may approve permissions").
// Everything is signed with SWARM_SECRET, so nothing is stored and any server instance
// can check it.
// Code generated with SI assistance (Claude Code).
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "fl_sid";
const TOKEN_PREFIX = "flsw_";
const TOKEN_DAYS = 30;

function secret(): string {
  const s = process.env.SWARM_SECRET;
  if (s && s.length >= 16) return s;
  // Without SWARM_SECRET each server process signs with its own random key: fine for one
  // local process, not for several instances (a cookie from one is rejected by another).
  const g = globalThis as { __flSwarmDevSecret?: string };
  if (!g.__flSwarmDevSecret) {
    g.__flSwarmDevSecret = randomBytes(32).toString("hex");
    if (process.env.NODE_ENV === "production") console.warn("[swarm] SWARM_SECRET is not set: visitor sessions and agent tokens only work on this instance");
  }
  return g.__flSwarmDevSecret;
}

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");
function verifySig(payload: string, sig: string): boolean {
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** A new visitor id and its signed cookie value. */
export function newSession(): { id: string; cookie: string } {
  const id = randomBytes(16).toString("hex");
  return { id, cookie: `${id}.${sign(`sid:${id}`)}` };
}

/** The visitor id in a cookie value, or null when it is missing or forged. */
export function readSession(value: string | undefined): string | null {
  if (!value) return null;
  const [id, sig] = value.split(".");
  if (!/^[a-f0-9]{32}$/.test(id || "") || !sig) return null;
  return verifySig(`sid:${id}`, sig) ? id : null;
}

export interface TokenClaims {
  /** visitor id the token acts for */
  u: string;
  /** may approve permissions (a hub the person trusts) */
  a: boolean;
  /** client name shown in the audit log */
  n: string;
  /** token id */
  i: string;
  /** expiry, epoch seconds */
  e: number;
}

export function mintToken(visitor: string, { approver = false, name = "agent" } = {}): { token: string; claims: TokenClaims } {
  const claims: TokenClaims = {
    u: visitor,
    a: approver,
    n: String(name).replace(/[^\w .:-]/g, "").slice(0, 40) || "agent",
    i: randomBytes(6).toString("hex"),
    e: Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400,
  };
  const body = b64(JSON.stringify(claims));
  return { token: `${TOKEN_PREFIX}${body}.${sign(`tok:${body}`)}`, claims };
}

export function readToken(token: string | null | undefined): TokenClaims | null {
  if (!token || !token.startsWith(TOKEN_PREFIX)) return null;
  const [body, sig] = token.slice(TOKEN_PREFIX.length).split(".");
  if (!body || !sig || !verifySig(`tok:${body}`, sig)) return null;
  try {
    const c = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenClaims;
    if (!/^[a-f0-9]{32}$/.test(c.u) || typeof c.e !== "number" || c.e * 1000 < Date.now()) return null;
    return c;
  } catch {
    return null;
  }
}
