import "server-only";
import { setTimeout as pause } from "node:timers/promises";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { renderWelcomeEmail, renderPaymentEmail } from "@/lib/email-templates";
import {
  emailRetryAt,
  isDeliverableEmail,
  isAllowedTestRecipient,
  validEmailSender,
} from "@/lib/email-delivery-rules";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const LEASE_MS = 2 * 60000;

export async function enqueueWelcomeEmail(user: {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}) {
  if (!isDeliverableEmail(user.email)) return null;
  const content = renderWelcomeEmail({
    ...user,
    appUrl: process.env.BETTER_AUTH_URL!,
  });
  const notification = await db.emailNotification.upsert({
    where: { key: `welcome:${user.id}` },
    create: {
      key: `welcome:${user.id}`,
      userId: user.id,
      kind: "WELCOME",
      recipient: user.email,
      ...content,
      nextAttemptAt: new Date(),
    },
    update: {},
    select: { id: true },
  });
  return notification.id;
}

export async function enqueuePaymentEmail(
  tx: Prisma.TransactionClient,
  orderId: string,
) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { user: true, grant: true, course: true, plan: true },
  });
  if (
    !order ||
    order.status !== "PAID" ||
    !order.grant ||
    !isDeliverableEmail(order.user.email)
  )
    return null;
  let content;
  try {
    content = renderPaymentEmail({
      name: order.user.name,
      appUrl: process.env.BETTER_AUTH_URL!,
      orderId: order.id,
      productName: order.course?.title ?? order.plan?.name ?? "Premium Taxedco",
      kind: order.kind === "COURSE" ? "COURSE" : "PREMIUM",
      amount: order.amount,
      paidAt: order.paidAt ?? order.grant.createdAt,
      accessStartsAt: order.grant.startsAt,
      accessExpiresAt: order.grant.expiresAt,
      courseSlug: order.course?.slug,
    });
  } catch {
    console.error("Payment email template configuration is unavailable.");
    return null;
  }
  const notification = await tx.emailNotification.upsert({
    where: { key: `payment:${order.id}` },
    create: {
      key: `payment:${order.id}`,
      userId: order.userId,
      kind: "PAYMENT",
      recipient: order.user.email,
      ...content,
      nextAttemptAt: new Date(),
    },
    update: {},
    select: { id: true },
  });
  return notification.id;
}

export async function deliverEmailNotification(id: string): Promise<void> {
  const now = new Date();
  let claimed = false;
  try {
    const claim = await db.emailNotification.updateMany({
      where: {
        id,
        sentAt: null,
        OR: [
          {
            status: { in: ["PENDING", "FAILED"] },
            nextAttemptAt: { lte: now },
          },
          {
            status: "SENDING",
            lockedAt: { lt: new Date(now.getTime() - LEASE_MS) },
          },
        ],
      },
      data: { status: "SENDING", lockedAt: now, attempts: { increment: 1 } },
    });
    if (!claim.count) return;
    claimed = true;
    const notification = await db.emailNotification.findUniqueOrThrow({
      where: { id },
    });
    if (!isDeliverableEmail(notification.recipient)) {
      await db.emailNotification.update({
        where: { id },
        data: {
          status: "SKIPPED",
          lockedAt: null,
          lastError: "reserved_recipient",
        },
      });
      return;
    }
    const runtimeSender = validEmailSender(process.env.RESEND_FROM_EMAIL);
    const sender = validEmailSender(
      notification.sender ?? runtimeSender ?? undefined,
    );
    const key = process.env.RESEND_API_KEY;
    if (!sender || !key) {
      await db.emailNotification.update({
        where: { id },
        data: {
          status: "FAILED",
          lockedAt: null,
          lastError: "email_configuration_missing",
          nextAttemptAt: emailRetryAt(now, notification.attempts),
        },
      });
      return;
    }
    if (
      !isAllowedTestRecipient(
        notification.recipient,
        runtimeSender ?? sender,
        process.env.RESEND_TEST_RECIPIENT,
      )
    ) {
      await db.emailNotification.update({
        where: { id },
        data: {
          status: "FAILED",
          sender: null,
          lockedAt: null,
          lastError: "test_recipient_restricted",
          nextAttemptAt: emailRetryAt(now, notification.attempts),
        },
      });
      return;
    }
    // Freeze the sender with the message so retries reuse the same provider payload.
    if (!notification.sender)
      await db.emailNotification.update({ where: { id }, data: { sender } });
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `taxedco-email/${notification.id}`,
      },
      body: JSON.stringify({
        from: sender,
        to: [notification.recipient],
        subject: notification.subject,
        html: notification.html,
        text: notification.text,
        tags: [{ name: "event", value: notification.kind.toLowerCase() }],
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code =
        result &&
        typeof result === "object" &&
        "name" in result &&
        typeof result.name === "string"
          ? result.name.replace(/[^a-z0-9_-]/gi, "").slice(0, 64)
          : "provider_error";
      await db.emailNotification.update({
        where: { id },
        data: {
          status: "FAILED",
          lockedAt: null,
          lastError: `http_${response.status}:${code}`,
          nextAttemptAt: emailRetryAt(now, notification.attempts),
        },
      });
      return;
    }
    const providerId =
      result &&
      typeof result === "object" &&
      "id" in result &&
      typeof result.id === "string"
        ? result.id
        : null;
    if (!providerId || providerId.length > 100)
      throw new Error("Invalid delivery response");
    await db.emailNotification.update({
      where: { id },
      data: {
        status: "SENT",
        providerId,
        sentAt: new Date(),
        lockedAt: null,
        lastError: null,
      },
    });
  } catch {
    if (claimed) {
      try {
        const notification = await db.emailNotification.findUnique({
          where: { id },
          select: { attempts: true },
        });
        await db.emailNotification.updateMany({
          where: { id, status: "SENDING", sentAt: null },
          data: {
            status: "FAILED",
            lockedAt: null,
            lastError: "delivery_unavailable",
            nextAttemptAt: emailRetryAt(
              new Date(),
              notification?.attempts ?? 1,
            ),
          },
        });
      } catch {
        // A stale lease can be reclaimed on a later login or payment status request.
      }
    }
    console.error("Transactional email delivery unavailable.");
  }
}

export async function retryPendingEmailsForUser(userId: string): Promise<void> {
  // shortcut: retries follow login/payment activity; add a worker if idle retries need a delivery SLA.
  try {
    const now = new Date();
    const pending = await db.emailNotification.findMany({
      where: {
        userId,
        sentAt: null,
        OR: [
          {
            status: { in: ["PENDING", "FAILED"] },
            nextAttemptAt: { lte: now },
          },
          {
            status: "SENDING",
            lockedAt: { lt: new Date(now.getTime() - LEASE_MS) },
          },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: 5,
      select: { id: true },
    });
    for (const [index, item] of pending.entries()) {
      await deliverEmailNotification(item.id);
      if (index < pending.length - 1) await pause(550);
    }
  } catch {
    console.error("Pending transactional emails could not be retried.");
  }
}
