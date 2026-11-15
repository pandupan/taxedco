import test from "node:test";
import assert from "node:assert/strict";
import {
  addCalendarMonths,
  canAccessCourse,
  isActiveGrant,
  type Grant,
} from "../lib/access-rules";

const now = new Date("2026-11-14T10:00:00Z");
const user = { id: "learner", role: "USER", isActive: true };
const course = { id: "paid-class", price: 149000, published: true };
const grant: Grant = {
  courseId: null,
  startsAt: new Date("2026-10-14T10:00:00Z"),
  expiresAt: new Date("2026-12-14T10:00:00Z"),
  revokedAt: null,
};

test("Premium expires at the exact boundary and cannot unlock future or revoked access", () => {
  assert.equal(canAccessCourse(user, course, [grant], now), true);
  assert.equal(canAccessCourse(user, course, [grant], grant.expiresAt!), false);
  assert.equal(
    isActiveGrant({ ...grant, startsAt: new Date("2027-01-01") }, now),
    false,
  );
  assert.equal(
    canAccessCourse(user, course, [{ ...grant, revokedAt: now }], now),
    false,
  );
  assert.equal(canAccessCourse(user, course, [], now), false);
});

test("A paid course purchase survives membership expiry but never unlocks a different course", () => {
  const purchase = { ...grant, courseId: course.id, expiresAt: null };
  assert.equal(
    canAccessCourse(user, course, [purchase], new Date("2030-01-01")),
    true,
  );
  assert.equal(
    canAccessCourse(user, { ...course, id: "other-class" }, [purchase], now),
    false,
  );
  assert.equal(
    canAccessCourse(user, { ...course, published: false }, [purchase], now),
    false,
  );
});

test("Both admin levels see every course, and suspended accounts cannot access even free content", () => {
  for (const role of ["ADMIN", "SUPER_ADMIN"])
    assert.equal(
      canAccessCourse(
        { ...user, role },
        { ...course, published: false },
        [],
        now,
      ),
      true,
    );
  assert.equal(canAccessCourse(user, { ...course, price: 0 }, [], now), true);
  assert.equal(
    canAccessCourse(
      { ...user, role: "SUPER_ADMIN", isActive: false },
      { ...course, price: 0 },
      [grant],
      now,
    ),
    false,
  );
});

test("Calendar-month plans clamp to month-end and preserve time across leap years", () => {
  assert.equal(
    addCalendarMonths(new Date("2027-01-31T12:34:56Z"), 1).toISOString(),
    "2027-02-28T12:34:56.000Z",
  );
  assert.equal(
    addCalendarMonths(new Date("2028-01-31T12:34:56Z"), 1).toISOString(),
    "2028-02-29T12:34:56.000Z",
  );
  for (const months of [1, 3, 6, 12])
    assert.ok(addCalendarMonths(now, months) > now);
  for (const months of [0, -1, 13, 1.5, NaN])
    assert.throws(() => addCalendarMonths(now, months));
});
