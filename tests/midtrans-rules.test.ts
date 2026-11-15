import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  midtransNotificationSchema,
  midtransStatusSchema,
  nextPaymentStatus,
  sandboxPaymentConfigured,
  verifiedPaymentStatus,
  verifyMidtransSignature,
} from "../lib/midtrans-rules";

const provider = {
  order_id: "TXD-owned",
  gross_amount: "149000.00",
  transaction_status: "settlement",
  transaction_id: "transaction-1",
  status_code: "200",
  currency: "IDR",
};

test("Sandbox accepts verified legacy and modern merchant keys only with production explicitly disabled", () => {
  assert.equal(
    sandboxPaymentConfigured("Mid-server-legacy-unit-test", "false"),
    true,
  );
  assert.equal(
    sandboxPaymentConfigured("SB-Mid-server-modern-unit-test", "false"),
    true,
  );
  for (const mode of ["true", undefined, "", "False"])
    assert.equal(
      sandboxPaymentConfigured("Mid-server-legacy-unit-test", mode),
      false,
    );
  assert.equal(sandboxPaymentConfigured(undefined, "false"), false);
  assert.equal(sandboxPaymentConfigured("not-a-key", "false"), false);
});

test("Webhook signature binds order, status code, amount and server key", () => {
  const key = "unit-test-secret";
  const payload = {
    ...provider,
    signature_key: createHash("sha512")
      .update(
        provider.order_id + provider.status_code + provider.gross_amount + key,
      )
      .digest("hex"),
    added_future_field: true,
  };
  const parsed = midtransNotificationSchema.parse(payload);
  assert.equal(verifyMidtransSignature(parsed, key), true);
  assert.equal(
    verifyMidtransSignature({ ...parsed, gross_amount: "1.00" }, key),
    false,
  );
  assert.equal(verifyMidtransSignature(parsed, "different-key"), false);
  assert.equal(
    verifyMidtransSignature({ ...parsed, signature_key: "short" }, key),
    false,
  );
  assert.equal(
    midtransNotificationSchema.safeParse({
      ...payload,
      signature_key: "x".repeat(128),
    }).success,
    false,
  );
});

test("Only provider-confirmed payment with matching order, IDR amount, status code and fraud acceptance grants access", () => {
  const parsed = midtransStatusSchema.parse(provider);
  assert.equal(
    verifiedPaymentStatus(parsed, provider.order_id, 149000),
    "PAID",
  );
  assert.equal(
    verifiedPaymentStatus(
      { ...parsed, transaction_status: "capture", fraud_status: "accept" },
      provider.order_id,
      149000,
    ),
    "PAID",
  );
  for (const changed of [
    { status_code: "201" },
    { fraud_status: "challenge" },
    { fraud_status: "deny" },
    { transaction_status: "authorize" },
    { transaction_status: "pending" },
  ])
    assert.equal(
      verifiedPaymentStatus(
        { ...parsed, ...changed },
        provider.order_id,
        149000,
      ),
      "PENDING",
    );
  for (const changed of [
    { order_id: "another-order" },
    { gross_amount: "1.00" },
    { currency: "USD" },
  ])
    assert.throws(() =>
      verifiedPaymentStatus(
        { ...parsed, ...changed },
        provider.order_id,
        149000,
      ),
    );
  assert.throws(() => verifiedPaymentStatus(parsed, provider.order_id, NaN));
});

test("Repeated or stale events never revoke a settled order; full refunds revoke and cannot be replayed to paid", () => {
  assert.equal(nextPaymentStatus("PAID", "PENDING"), "PAID");
  assert.equal(nextPaymentStatus("PAID", "EXPIRED"), "PAID");
  assert.equal(nextPaymentStatus("PAID", "REFUNDED"), "REFUNDED");
  assert.equal(nextPaymentStatus("PAID", "CANCELLED"), "CANCELLED");
  assert.equal(nextPaymentStatus("CANCELLED", "PAID"), "CANCELLED");
  assert.equal(nextPaymentStatus("REFUNDED", "PAID"), "REFUNDED");
  assert.equal(nextPaymentStatus("PENDING", "PAID"), "PAID");
  assert.equal(
    verifiedPaymentStatus(
      { ...provider, transaction_status: "refund" },
      provider.order_id,
      149000,
    ),
    "REFUNDED",
  );
  assert.equal(
    verifiedPaymentStatus(
      {
        ...provider,
        transaction_status: "partial_refund",
        refund_amount: "149000.00",
      },
      provider.order_id,
      149000,
    ),
    "REFUNDED",
  );
  assert.equal(
    verifiedPaymentStatus(
      {
        ...provider,
        transaction_status: "partial_refund",
        refund_amount: "10000.00",
      },
      provider.order_id,
      149000,
    ),
    "PAID",
  );
});
