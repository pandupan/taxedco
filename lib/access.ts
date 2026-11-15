import "server-only";
import { db } from "@/lib/db";
import {
  canAccessCourse,
  type AccessCourse,
  type AccessUser,
} from "@/lib/access-rules";

export async function hasCourseAccess(
  user: AccessUser,
  course: AccessCourse,
  at = new Date(),
) {
  if (user.isActive === false) return false;
  if (canAccessCourse(user, course, [], at)) return true;
  if (course.published === false) return false;
  return Boolean(
    await db.accessGrant.findFirst({
      where: {
        userId: user.id,
        revokedAt: null,
        startsAt: { lte: at },
        AND: [
          { OR: [{ courseId: course.id }, { courseId: null }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: at } }] },
        ],
      },
      select: { id: true },
    }),
  );
}

export async function getPremiumExpiry(userId: string) {
  const now = new Date();
  const grants = await db.accessGrant.findMany({
    where: {
      userId,
      courseId: null,
      revokedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { expiresAt: "desc" },
    select: { startsAt: true, expiresAt: true },
  });
  return grants.some((grant) => grant.startsAt <= now)
    ? (grants[0]?.expiresAt ?? null)
    : null;
}
