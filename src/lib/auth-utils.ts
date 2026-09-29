import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { headers } from "next/headers";

export async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

/**
 * Returns the signed-in user when their role in the database is admin,
 * otherwise null. The role is read from the database on every call, not from
 * the session, so revoking it takes effect immediately.
 */
export async function getAdminUser(): Promise<{ id: string; name: string } | null> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, role: true },
  });
  return user?.role === "admin" ? { id: user.id, name: user.name } : null;
}
