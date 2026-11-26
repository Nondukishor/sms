import { createHash, randomBytes } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { database } from "@/lib/db";
import { parseId } from "@/lib/registry/input";

export const sessionCookie = "registry-session";
const lifetime = 8 * 60 * 60;
const issuer = "student-registry";
const audience = "registry-web";
const algorithm = "HS256";

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function signingKey() {
  const secret = process.env.SESSION_JWT_SECRET;
  if (!secret || !/^[\da-f]{64}$/i.test(secret)) {
    throw new Error(
      "SESSION_JWT_SECRET must be 32 random bytes encoded as hexadecimal.",
    );
  }
  return Buffer.from(secret, "hex");
}

async function verifySessionToken(token?: string) {
  if (!token || token.split(".").length !== 3) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      algorithms: [algorithm],
      audience,
      issuer,
      typ: "JWT",
      maxTokenAge: lifetime,
      requiredClaims: ["sub", "jti", "iat", "exp"],
    });
    const accountId = parseId(payload.sub);
    if (!accountId || !payload.jti || !/^[a-f0-9]{64}$/.test(payload.jti))
      return null;
    return { accountId, tokenHash: tokenHash(payload.jti) };
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}

export async function currentAccount() {
  const token = (await cookies()).get(sessionCookie)?.value;
  const identity = await verifySessionToken(token);
  if (!identity) return null;
  const session = await database().session.findUnique({
    where: { ...identity, expiresAt: { gt: new Date() } },
    select: {
      account: {
        select: {
          id: true,
          email: true,
          role: true,
          studentId: true,
          approvedAt: true,
        },
      },
    },
  });
  return session?.account ?? null;
}

export async function createSession(accountId: number, secure: boolean) {
  const cookieStore = await cookies();
  const previous = await verifySessionToken(
    cookieStore.get(sessionCookie)?.value,
  );
  const sessionId = randomBytes(32).toString("hex");
  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + lifetime;
  const token = await new SignJWT()
    .setProtectedHeader({ alg: algorithm, typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(String(accountId))
    .setJti(sessionId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .sign(signingKey());

  const db = database();
  await db.$transaction([
    db.session.deleteMany({
      where: {
        OR: [
          { accountId, expiresAt: { lte: new Date(issuedAt * 1000) } },
          ...(previous ? [previous] : []),
        ],
      },
    }),
    db.session.create({
      data: {
        accountId,
        tokenHash: tokenHash(sessionId),
        expiresAt: new Date(expiresAt * 1000),
      },
    }),
  ]);
  cookieStore.set(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: lifetime,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const identity = await verifySessionToken(
    cookieStore.get(sessionCookie)?.value,
  );
  if (identity) {
    await database().session.deleteMany({ where: identity });
  }
  cookieStore.delete(sessionCookie);
}
