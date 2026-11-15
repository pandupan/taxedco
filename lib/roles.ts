export const PRIMARY_SUPER_ADMIN_EMAIL = "pangestup60@gmail.com";

type RoleUser = { role: string };
type Identity = RoleUser & { email: string; emailVerified: boolean };

export function resolveRole(user: Identity): "USER" | "ADMIN" | "SUPER_ADMIN" {
  if (user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL)
    return user.emailVerified ? "SUPER_ADMIN" : "USER";
  return user.role === "ADMIN" ? "ADMIN" : "USER";
}

export function isSuperAdmin(user: RoleUser) {
  return user.role === "SUPER_ADMIN";
}

export function isAdmin(user: RoleUser) {
  return user.role === "ADMIN" || isSuperAdmin(user);
}

export function roleLabel(role: string) {
  return role === "SUPER_ADMIN"
    ? "Super admin"
    : role === "ADMIN"
      ? "Admin"
      : "Peserta";
}

export function canManageUser(actor: RoleUser, target: Identity) {
  return (
    isSuperAdmin(actor) || (isAdmin(actor) && resolveRole(target) === "USER")
  );
}
