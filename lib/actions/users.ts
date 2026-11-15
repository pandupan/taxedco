"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, requireSuperAdmin } from "@/lib/session";
import {
  canManageUser,
  isAdmin,
  isSuperAdmin,
  PRIMARY_SUPER_ADMIN_EMAIL,
  resolveRole,
} from "@/lib/roles";
import type { Prisma } from "@/generated/prisma/client";
import { idSchema, profileSchema, validationMessage } from "@/lib/validation";
import { type ActionState, actionError } from "@/lib/action-state";

async function lockUsers(tx: Prisma.TransactionClient, ids: string[]) {
  // Consistent lock order prevents edits and role changes from crossing permissions.
  for (const id of [...new Set(ids)].sort())
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
}

export async function updateManagedUser(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireAdmin();
  const parsedId = idSchema.safeParse(formData.get("userId"));
  if (!parsedId.success) return { error: "Akun tidak valid." };
  try {
    const result = await db.$transaction(
      async (tx) => {
        await lockUsers(tx, [actor.id, parsedId.data]);
        const currentActor = await tx.user.findUnique({
          where: { id: actor.id },
        });
        const target = await tx.user.findUnique({
          where: { id: parsedId.data },
        });
        if (!currentActor?.isActive || !target)
          return {
            error: "Anda tidak memiliki akses untuk mengubah akun ini.",
          };
        const identity = { ...currentActor, role: resolveRole(currentActor) };
        if (
          !isAdmin(identity) ||
          !canManageUser(identity, target) ||
          (target.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL &&
            !isSuperAdmin(identity))
        )
          return {
            error: "Anda tidak memiliki akses untuk mengubah akun ini.",
          };
        const raw = Object.fromEntries(formData);
        if (raw.image === target.image) delete raw.image;
        const parsed = profileSchema.safeParse(raw);
        if (!parsed.success) return { error: validationMessage(parsed.error) };
        const isActive =
          formData.get("isActive") === "on" ||
          formData.get("isActive") === "true";
        if (
          !isActive &&
          target.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL
        )
          return {
            error: "Akun pemilik selalu aktif dan tidak dapat dinonaktifkan.",
          };
        const { image, ...profile } = parsed.data;
        await tx.user.update({
          where: { id: target.id },
          data: {
            ...profile,
            isActive,
            ...(image !== undefined ? { image: image || null } : {}),
          },
        });
        if (!isActive)
          await tx.session.deleteMany({ where: { userId: target.id } });
        return {
          success: "Profil dan status akun berhasil disimpan.",
          id: target.id,
        };
      },
      { isolationLevel: "Serializable" },
    );
    if (result.success) revalidatePath("/", "layout");
    return result;
  } catch (error) {
    return actionError(error);
  }
}

export async function setAdministrator(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireSuperAdmin();
  const parsed = z
    .object({
      email: z.email().trim().toLowerCase().max(254),
      action: z.enum(["promote", "demote"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { error: "Periksa email dan tindakan administrator." };
  if (parsed.data.email === PRIMARY_SUPER_ADMIN_EMAIL)
    return { error: "Peran super admin pemilik tidak dapat diubah." };
  try {
    const target = await db.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (!target)
      return {
        error:
          "Email belum terdaftar. Minta pengguna membuat akun terlebih dahulu.",
      };
    const result = await db.$transaction(
      async (tx) => {
        await lockUsers(tx, [actor.id, target.id]);
        const currentActor = await tx.user.findUnique({
          where: { id: actor.id },
        });
        const currentTarget = await tx.user.findUnique({
          where: { id: target.id },
        });
        if (
          !currentActor?.isActive ||
          !isSuperAdmin({ role: resolveRole(currentActor) })
        )
          return {
            error: "Hanya super admin yang dapat mengubah peran administrator.",
          };
        if (
          !currentTarget ||
          currentTarget.email.toLowerCase() !== parsed.data.email
        )
          return {
            error: "Akun tidak ditemukan. Muat ulang halaman dan coba lagi.",
          };
        if (!currentTarget.isActive)
          return { error: "Aktifkan akun sebelum mengubah perannya." };
        if (currentTarget.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL)
          return { error: "Peran super admin pemilik tidak dapat diubah." };
        await tx.user.update({
          where: { id: currentTarget.id },
          data: { role: parsed.data.action === "promote" ? "ADMIN" : "USER" },
        });
        await tx.session.deleteMany({ where: { userId: currentTarget.id } });
        return {
          success: "Peran berhasil diubah. Pengguna perlu masuk kembali.",
          id: currentTarget.id,
        };
      },
      { isolationLevel: "Serializable" },
    );
    if (result.success) revalidatePath("/", "layout");
    return result;
  } catch (error) {
    return actionError(error);
  }
}
