"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { type ActionState, actionError } from "@/lib/action-state";
import { imageSchema, validationMessage } from "@/lib/validation";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s()-]*$/, "Nomor telepon tidak valid."),
  company: z.string().trim().max(120),
  jobTitle: z.string().trim().max(120),
  bio: z.string().trim().max(1000),
  image: z.union([z.literal(""), imageSchema]).optional(),
});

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
