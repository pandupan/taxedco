"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { actionError, type ActionState } from "@/lib/action-state";
import { validationMessage } from "@/lib/validation";

const planSchema = z.object({
  planId: z.enum(["premium-1", "premium-3", "premium-6", "premium-12"]),
  name: z.string().trim().min(3).max(100),
  price: z.coerce.number().int().min(1).max(100_000_000),
  active: z.boolean(),
});

export async function savePremiumPlan(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = planSchema.safeParse({
    planId: formData.get("planId"),
    name: formData.get("name"),
    price: formData.get("price"),
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  try {
    const { planId, ...data } = parsed.data;
    await db.premiumPlan.update({ where: { id: planId }, data });
    revalidatePath("/admin/harga");
    revalidatePath("/premium");
    return { success: "Paket Premium tersimpan." };
  } catch (error) {
    return actionError(error);
  }
}
