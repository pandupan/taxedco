"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { type ActionState, actionError } from "@/lib/action-state";
import { profileSchema, validationMessage } from "@/lib/validation";

export async function updateProfile(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const raw = Object.fromEntries(formData);
  if (raw.image === user.image) delete raw.image;
  const input = profileSchema.safeParse(raw);
  if (!input.success) return { error: validationMessage(input.error) };
  try {
    const { image, ...data } = input.data;
    await db.user.update({
      where: { id: user.id },
      data: {
        ...data,
        ...(image !== undefined ? { image: image || null } : {}),
      },
    });
    revalidatePath("/", "layout");
    return { success: "Profil berhasil disimpan." };
  } catch (error) {
    return actionError(error);
  }
}
