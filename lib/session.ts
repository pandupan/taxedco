import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAdmin, isSuperAdmin, resolveRole } from "@/lib/roles";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      isActive: true,
      image: true,
      role: true,
      phone: true,
      company: true,
      jobTitle: true,
      bio: true,
    },
  });
  return user?.isActive ? { ...user, role: resolveRole(user) } : null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) redirect("/dashboard");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireAdmin();
  if (!isSuperAdmin(user)) redirect("/admin");
  return user;
}
