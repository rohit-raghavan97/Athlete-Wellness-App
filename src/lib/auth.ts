import "server-only";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { USER_ROLES, type UserRoleValue } from "./wellness";

const cookieName = process.env.AUTH_COOKIE_NAME ?? "athlete_wellness_session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(cookieName)?.value;

  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    include: { athlete: true, coachProfile: true }
  });
}

type LoginResult =
  | { ok: true; role: string }
  | { ok: false; message: string };

export async function login(email: string, password: string): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() }
  });

  if (!user) return { ok: false, message: "Invalid email or password." };

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return { ok: false, message: "Invalid email or password." };

  const cookieStore = await cookies();
  cookieStore.set(cookieName, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });

  return { ok: true, role: user.role };
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function requireUser(role?: UserRoleValue | UserRoleValue[]) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const allowedRoles = Array.isArray(role) ? role : role ? [role] : null;
  if (allowedRoles && !allowedRoles.includes(user.role as UserRoleValue)) {
    redirect(redirectForRole(user.role));
  }

  return user;
}

export function redirectForRole(role: string) {
  if (role === USER_ROLES.ADMIN) return "/admin/dashboard";
  return role === USER_ROLES.ATHLETE ? "/athlete/dashboard" : "/coach/dashboard";
}
