import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "inego_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: "CLIENTE" | "ADMIN";
}

function getRawJwtSecret(): string {
  return (
    process.env.JWT_SECRET ||
    "inego-industrias-canasta-navidena-2027-fallback-secret-key"
  );
}

function getJwtSecret(): Uint8Array {
  return new TextEncoder().encode(getRawJwtSecret());
}

function getEmailVerificationSecret(): Uint8Array {
  return new TextEncoder().encode(`${getRawJwtSecret()}:verify-email`);
}

function getPasswordResetSecret(passwordHash: string): Uint8Array {
  return new TextEncoder().encode(
    `${getRawJwtSecret()}:password-reset:${passwordHash}`
  );
}

export function getAppBaseUrl(request?: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");

  if (request) {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const headerHost =
      forwardedHost || request.headers.get("host")?.trim() || "";
    const isLocalRequest =
      headerHost.startsWith("localhost") || headerHost.startsWith("127.0.0.1");

    if (configured) {
      const configuredIsLocal =
        configured.includes("localhost") || configured.includes("127.0.0.1");
      if (!(configuredIsLocal && headerHost && !isLocalRequest)) {
        return configured;
      }
    }

    if (headerHost) {
      const proto =
        request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
        (isLocalRequest ? "http" : "https");
      return `${proto}://${headerHost}`;
    }

    try {
      return new URL(request.url).origin;
    } catch {
      // fall through
    }
  }

  return configured || "http://localhost:3000";
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "CLIENTE" && payload.role !== "ADMIN")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function createEmailVerificationToken(params: {
  userId: string;
  email: string;
}): Promise<string> {
  return new SignJWT({
    purpose: "email_verification",
    userId: params.userId,
    email: params.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("48h")
    .sign(getEmailVerificationSecret());
}

export async function verifyEmailVerificationToken(
  token: string
): Promise<{ userId: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getEmailVerificationSecret());
    if (
      payload.purpose !== "email_verification" ||
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export async function createPasswordResetToken(params: {
  userId: string;
  email: string;
  passwordHash: string;
}): Promise<string> {
  return new SignJWT({
    purpose: "password_reset",
    userId: params.userId,
    email: params.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(getPasswordResetSecret(params.passwordHash));
}

export async function verifyPasswordResetToken(
  token: string,
  passwordHash: string
): Promise<{ userId: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      getPasswordResetSecret(passwordHash)
    );
    if (
      payload.purpose !== "password_reset" ||
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}
