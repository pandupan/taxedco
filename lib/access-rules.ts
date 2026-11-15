export type AccessUser = { id: string; role: string; isActive?: boolean };
export type AccessCourse = { id: string; price: number; published?: boolean };
export type Grant = {
  courseId: string | null;
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export function isActiveGrant(grant: Grant, now = new Date()) {
  return (
    grant.revokedAt === null &&
    grant.startsAt <= now &&
    (grant.expiresAt === null || grant.expiresAt > now)
  );
}

export function canAccessCourse(
  user: AccessUser,
  course: AccessCourse,
  grants: Grant[],
  now = new Date(),
) {
  if (user.isActive === false) return false;
  if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") return true;
  if (course.published === false) return false;
  return (
    course.price === 0 ||
    grants.some(
      (grant) =>
        (grant.courseId === null || grant.courseId === course.id) &&
        isActiveGrant(grant, now),
    )
  );
}

export function addCalendarMonths(start: Date, months: number) {
  if (!Number.isInteger(months) || months < 1 || months > 12)
    throw new Error("Durasi Premium tidak valid.");
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(day, lastDay));
  return end;
}
