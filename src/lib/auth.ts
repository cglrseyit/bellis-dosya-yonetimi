import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "./session";
import { SessionUser } from "@/types";
import { Role } from "@prisma/client";

export async function getSession() {
  const session = await getIronSession<{ user?: SessionUser }>(await cookies(), sessionOptions);
  return session;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session.user ?? null;
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireAuth();
  if (!roles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export function isAdmin(role: Role): boolean {
  return role === Role.ADMIN || role === Role.SUPERADMIN;
}

export function isSuperAdmin(role: Role): boolean {
  return role === Role.SUPERADMIN;
}
