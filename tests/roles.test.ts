import assert from "node:assert/strict";
import test from "node:test";
import {
  canManageUser,
  isAdmin,
  isSuperAdmin,
  PRIMARY_SUPER_ADMIN_EMAIL,
  resolveRole,
} from "../lib/roles";

const user = {
  role: "USER",
  email: "learner@example.test",
  emailVerified: true,
};
const admin = { ...user, role: "ADMIN" };
const owner = { ...user, email: PRIMARY_SUPER_ADMIN_EMAIL };

test("verified owner always has super admin; unverified email cannot claim it", () => {
  assert.equal(resolveRole(owner), "SUPER_ADMIN");
  assert.equal(
    resolveRole({ ...owner, email: PRIMARY_SUPER_ADMIN_EMAIL.toUpperCase() }),
    "SUPER_ADMIN",
  );
  assert.equal(
    resolveRole({ ...owner, role: "SUPER_ADMIN", emailVerified: false }),
    "USER",
  );
  assert.equal(resolveRole({ ...user, role: "SUPER_ADMIN" }), "USER");
});

test("admins manage learners; only super admin manages administrators", () => {
  assert.equal(isAdmin({ role: resolveRole(owner) }), true);
  assert.equal(isSuperAdmin(admin), false);
  assert.equal(canManageUser(admin, user), true);
  assert.equal(canManageUser(admin, admin), false);
  assert.equal(canManageUser(admin, owner), false);
  assert.equal(canManageUser({ role: "SUPER_ADMIN" }, admin), true);
  assert.equal(canManageUser(user, user), false);
});
