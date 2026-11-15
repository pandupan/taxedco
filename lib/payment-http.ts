import "server-only";
import { db } from "@/lib/db";

export function paymentJson(body: Record<string, unknown>, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function readPaymentJson(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new Error("Format permintaan tidak valid.");
  const limit = 16 * 1024;
  if (Number(request.headers.get("content-length")) > limit)
    throw new Error("Permintaan terlalu besar.");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Permintaan tidak valid.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      throw new Error("Permintaan terlalu besar.");
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  text += decoder.decode();
  return JSON.parse(text) as unknown;
}

export async function consumePaymentSlot(userId: string, action: string) {
  const key = `payment:${action}:${userId}`;
  const now = BigInt(Date.now());
  const [, , result] = await db.$transaction([
    db.rateLimit.createMany({
      data: { key, count: 0, lastRequest: now },
      skipDuplicates: true,
    }),
    db.rateLimit.updateMany({
      where: { key, lastRequest: { lte: now - BigInt(5 * 60 * 1000) } },
      data: { count: 0, lastRequest: now },
    }),
    db.rateLimit.updateMany({
      where: { key, count: { lt: action === "checkout" ? 10 : 60 } },
      data: { count: { increment: 1 } },
    }),
  ]);
  return result.count === 1;
}
