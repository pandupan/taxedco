import { z } from "zod";

export function isDeliverableEmail(value: string) {
  if (!z.email().max(254).safeParse(value).success) return false;
  const domain = value.split("@").at(-1)!.toLowerCase();
  return !/(^|\.)(test|invalid|example|localhost)$/.test(domain);
}

export function emailRetryAt(now: Date, attempts: number) {
  const minutes = Math.min(360, 2 ** Math.min(9, Math.max(0, attempts - 1)));
  return new Date(now.getTime() + minutes * 60000);
}

export function validEmailSender(value: string | undefined) {
  if (!value || value.length > 320 || /[\r\n]/.test(value)) return null;
  const sender = value.trim();
  const address = sender.match(/^[^<>]+<([^<>]+)>$/)?.[1] ?? sender;
  return isDeliverableEmail(address.trim()) ? sender : null;
}

export function isAllowedTestRecipient(
  recipient: string,
  sender: string,
  testRecipient: string | undefined,
) {
  const address = sender.match(/<([^<>]+)>/)?.[1] ?? sender;
  if (!address.toLowerCase().endsWith("@resend.dev")) return true;
  return Boolean(
    testRecipient &&
    recipient.toLowerCase() === testRecipient.trim().toLowerCase(),
  );
}
