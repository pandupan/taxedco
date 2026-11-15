import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const midtransNotificationSchema = z.object({
  order_id: z.string().min(1).max(100),
  status_code: z.string().regex(/^\d{3}$/),
  gross_amount: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/)
    .max(30),
  signature_key: z.string().regex(/^[a-f0-9]{128}$/i),
});

export const midtransStatusSchema = z.object({
  order_id: z.string().min(1).max(100),
  status_code: z.string().regex(/^\d{3}$/),
  gross_amount: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/)
    .max(30),
  transaction_status: z.string().min(1).max(40),
  transaction_id: z.string().min(1).max(100),
  payment_type: z.string().max(60).optional(),
  fraud_status: z.string().max(30).optional(),
  currency: z.string().optional(),
  refund_amount: z.string().optional(),
});

export type MidtransStatus = z.infer<typeof midtransStatusSchema>;
export type PaymentStatus =
  "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "EXPIRED" | "REFUNDED";

export function sandboxPaymentConfigured(
  serverKey: string | undefined,
  productionMode: string | undefined,
) {
  // Older Sandbox merchants use Mid-server keys without the newer SB prefix.
  return (
    productionMode === "false" && /^(?:SB-)?Mid-server-/.test(serverKey ?? "")
  );
}

export function verifyMidtransSignature(
  input: z.infer<typeof midtransNotificationSchema>,
  serverKey: string,
) {
  if (!serverKey || !/^[a-f0-9]{128}$/i.test(input.signature_key)) return false;
  const expected = createHash("sha512")
    .update(input.order_id + input.status_code + input.gross_amount + serverKey)
    .digest();
  return timingSafeEqual(expected, Buffer.from(input.signature_key, "hex"));
}

export function verifiedPaymentStatus(
  input: MidtransStatus,
  expectedOrderId: string,
  amount: number,
): PaymentStatus {
  if (
    input.order_id !== expectedOrderId ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    Number(input.gross_amount) !== amount ||
    (input.currency !== undefined && input.currency !== "IDR")
  )
    throw new Error("Data transaksi tidak sesuai dengan pesanan.");
  const status = input.transaction_status.toLowerCase();
  if (status === "refund" || status === "chargeback") return "REFUNDED";
  // Partial refunds retain access unless the refunded total covers the order.
  if (status === "partial_refund")
    return Number(input.refund_amount ?? 0) >= amount ? "REFUNDED" : "PAID";
  if (
    (status === "settlement" || status === "capture") &&
    input.status_code === "200" &&
    (!input.fraud_status || input.fraud_status.toLowerCase() === "accept")
  )
    return "PAID";
  if (status === "cancel") return "CANCELLED";
  if (status === "expire") return "EXPIRED";
  if (status === "deny" || status === "failure") return "FAILED";
  return "PENDING";
}

export function nextPaymentStatus(
  current: string,
  incoming: PaymentStatus,
): PaymentStatus {
  if (current === "REFUNDED" || current === "CANCELLED") return current;
  if (current === "PAID" && incoming !== "REFUNDED" && incoming !== "CANCELLED")
    return "PAID";
  return incoming;
}
