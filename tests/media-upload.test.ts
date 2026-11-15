import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  createMediaTicket,
  inspectCompletedMedia,
  isOwnedMediaId,
  isSameMediaOrigin,
  MEDIA_TICKET_TTL,
  validateDeclaredMedia,
  verifyMediaTicket,
  type MediaTicket,
} from "../lib/media-ticket";

const secret = "unit-test-secret-not-used-in-any-environment";
const now = 1_800_000_000_000;
const publicId = "taxedco/avatar/2c6e01f8-31e5-4a9c-aea9-82ae3f349e6c";
const input = { userId: "learner-a", kind: "avatar" as const, publicId };
const ticketPayload: MediaTicket = {
  ...input,
  expiresAt: now + MEDIA_TICKET_TTL,
};

function signedPayload(value: unknown) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function resource(overrides: Record<string, unknown> = {}) {
  return {
    public_id: publicId,
    resource_type: "image",
    type: "upload",
    format: "webp",
    bytes: 1000,
    secure_url: `https://res.cloudinary.com/dnfj9dlxr/image/upload/v1800000000/${publicId}.webp`,
    ...overrides,
  };
}

test("an upload ticket belongs to one user and expires exactly ten minutes after issue", () => {
  const ticket = createMediaTicket(input, secret, now);
  assert.deepEqual(
    verifyMediaTicket(ticket, secret, input.userId, now),
    ticketPayload,
  );
  assert.ok(
    verifyMediaTicket(ticket, secret, input.userId, now + MEDIA_TICKET_TTL - 1),
  );
  assert.equal(
    verifyMediaTicket(ticket, secret, input.userId, now + MEDIA_TICKET_TTL),
    null,
  );
  assert.equal(verifyMediaTicket(ticket, secret, "learner-b", now), null);
  assert.equal(
    verifyMediaTicket(ticket, "rotated-secret", input.userId, now),
    null,
  );
});

test("changed claims, signatures, malformed tokens, and unsigned upload identifiers are rejected", () => {
  const ticket = createMediaTicket(input, secret, now);
  const [payload, signature] = ticket.split(".");
  const changedPayload = Buffer.from(
    JSON.stringify({ ...ticketPayload, userId: "learner-b" }),
  ).toString("base64url");
  const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
  for (const candidate of [
    `${changedPayload}.${signature}`,
    `${payload}.${changedSignature}`,
    `${payload}.${signature}.extra`,
    `${payload}.short`,
    publicId,
    "",
    "x".repeat(2049),
  ])
    assert.equal(verifyMediaTicket(candidate, secret, input.userId, now), null);
});

test("even correctly signed claims cannot escape the ticket kind and owned UUID namespace", () => {
  for (const candidate of [
    "existing-asset",
    "taxedco/avatar/not-a-uuid",
    "taxedco/avatar/../../private",
    publicId.replace("taxedco/", "another-app/"),
    publicId.replace("avatar/", "image/"),
  ]) {
    assert.equal(isOwnedMediaId("avatar", candidate), false);
    assert.throws(() =>
      createMediaTicket({ ...input, publicId: candidate }, secret, now),
    );
    assert.equal(
      verifyMediaTicket(
        signedPayload({ ...ticketPayload, publicId: candidate }),
        secret,
        input.userId,
        now,
      ),
      null,
    );
  }
  assert.equal(
    verifyMediaTicket(
      signedPayload({ ...ticketPayload, kind: "raw" }),
      secret,
      input.userId,
      now,
    ),
    null,
  );
});

test("declared media policy accepts supported boundary sizes and refuses mismatched, empty, and oversized files", () => {
  for (const kind of ["avatar", "image"] as const) {
    for (const contentType of ["image/jpeg", "image/png", "image/webp"])
      assert.equal(
        validateDeclaredMedia(kind, 5 * 1024 * 1024, contentType),
        null,
      );
    assert.equal(
      validateDeclaredMedia(kind, 5 * 1024 * 1024 + 1, "image/png")?.status,
      413,
    );
    assert.equal(validateDeclaredMedia(kind, 1024, "video/mp4")?.status, 400);
    assert.equal(
      validateDeclaredMedia(kind, 1024, "image/svg+xml")?.status,
      400,
    );
  }
  for (const contentType of ["video/mp4", "video/webm"])
    assert.equal(
      validateDeclaredMedia("video", 25 * 1024 * 1024, contentType),
      null,
    );
  assert.equal(
    validateDeclaredMedia("video", 25 * 1024 * 1024 + 1, "video/mp4")?.status,
    413,
  );
  assert.equal(validateDeclaredMedia("video", 1024, "image/png")?.status, 400);
  for (const size of [0, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])
    assert.equal(
      validateDeclaredMedia("avatar", size, "image/png")?.status,
      400,
    );
});

test("only the exact request origin or configured canonical origin is allowed, including on Vercel", () => {
  const requestUrl = "https://taxedco-preview-123.vercel.app/api/media";
  const canonicalUrl = "https://taxedco.com";
  assert.equal(
    isSameMediaOrigin(
      "https://taxedco-preview-123.vercel.app",
      requestUrl,
      canonicalUrl,
    ),
    true,
  );
  assert.equal(isSameMediaOrigin(canonicalUrl, requestUrl, canonicalUrl), true);
  for (const origin of [
    null,
    "null",
    "https://attacker.vercel.app",
    "https://taxedco.com.evil.example",
    "http://taxedco.com",
    "*",
  ])
    assert.equal(isSameMediaOrigin(origin, requestUrl, canonicalUrl), false);
  assert.equal(
    isSameMediaOrigin(
      "http://localhost:3000",
      "http://localhost:3000/api/media",
    ),
    true,
  );
});

test("completion uses actual stored size, format, type, and the precise owned asset URL", () => {
  for (const format of ["jpg", "png", "webp"]) {
    const url = `https://res.cloudinary.com/dnfj9dlxr/image/upload/v1800000000/${publicId}.${format}`;
    assert.deepEqual(
      inspectCompletedMedia(
        ticketPayload,
        resource({ format, secure_url: url }),
        "dnfj9dlxr",
      ),
      { url },
    );
  }
  const oversized = inspectCompletedMedia(
    ticketPayload,
    resource({ bytes: 5 * 1024 * 1024 + 1 }),
    "dnfj9dlxr",
  );
  assert.equal("status" in oversized && oversized.status, 413);
  assert.equal("destroy" in oversized && oversized.destroy, true);
  for (const changes of [
    { bytes: 0 },
    { format: "svg" },
    { resource_type: "raw" },
    { type: "private" },
  ]) {
    const invalid = inspectCompletedMedia(
      ticketPayload,
      resource(changes),
      "dnfj9dlxr",
    );
    assert.equal("status" in invalid && invalid.status, 400);
    assert.equal("destroy" in invalid && invalid.destroy, true);
  }
  const wrongAsset = inspectCompletedMedia(
    ticketPayload,
    resource({ public_id: "someone-elses-asset" }),
    "dnfj9dlxr",
  );
  assert.equal("destroy" in wrongAsset && wrongAsset.destroy, false);
  assert.ok("error" in wrongAsset);
  for (const secure_url of [
    "https://evil.example/file.webp",
    `https://res.cloudinary.com/another-cloud/image/upload/v1/${publicId}.webp`,
    `https://res.cloudinary.com/dnfj9dlxr/image/upload/v1/${publicId}.webp?changed=true`,
    `https://res.cloudinary.com/dnfj9dlxr/image/upload/v1/${publicId}.webp#changed`,
    `https://res.cloudinary.com/dnfj9dlxr/image/upload/v1/${publicId.replace("avatar/", "image/")}.webp`,
  ]) {
    const invalid = inspectCompletedMedia(
      ticketPayload,
      resource({ secure_url }),
      "dnfj9dlxr",
    );
    assert.ok("error" in invalid);
    assert.equal("destroy" in invalid && invalid.destroy, false);
  }
});

test("a video larger than the Vercel request limit can finalize while actual video policy remains enforced", () => {
  const videoTicket: MediaTicket = {
    ...ticketPayload,
    kind: "video",
    publicId: publicId.replace("avatar/", "video/"),
  };
  const url = `https://res.cloudinary.com/dnfj9dlxr/video/upload/v1800000000/${videoTicket.publicId}.mp4`;
  const storedVideo = {
    public_id: videoTicket.publicId,
    type: "upload",
    resource_type: "video",
    format: "mp4",
    bytes: 6_400_000,
    secure_url: url,
  };
  assert.deepEqual(
    inspectCompletedMedia(videoTicket, storedVideo, "dnfj9dlxr"),
    { url },
  );
  assert.equal(
    "error" in
      inspectCompletedMedia(
        videoTicket,
        { ...storedVideo, format: "mp3" },
        "dnfj9dlxr",
      ),
    true,
  );
  const oversized = inspectCompletedMedia(
    videoTicket,
    { ...storedVideo, bytes: 25 * 1024 * 1024 + 1 },
    "dnfj9dlxr",
  );
  assert.equal("status" in oversized && oversized.status, 413);
});

test("PDF upload tickets require an owned raw authenticated document and enforce actual size", () => {
  const documentTicket: MediaTicket = {
    ...ticketPayload,
    kind: "document",
    publicId: `${publicId.replace("avatar/", "document/")}.pdf`,
  };
  const ticket = createMediaTicket(documentTicket, secret, now);
  assert.equal(
    verifyMediaTicket(ticket, secret, input.userId, now)?.kind,
    "document",
  );
  assert.equal(isOwnedMediaId("document", documentTicket.publicId), true);
  assert.equal(
    isOwnedMediaId(
      "document",
      documentTicket.publicId.replace(".pdf", ".html"),
    ),
    false,
  );
  assert.equal(
    validateDeclaredMedia("document", 10 * 1024 * 1024, "application/pdf"),
    null,
  );
  assert.equal(
    validateDeclaredMedia("document", 10 * 1024 * 1024 + 1, "application/pdf")
      ?.status,
    413,
  );
  assert.equal(
    validateDeclaredMedia("document", 500, "text/html")?.status,
    400,
  );
  const url = `https://res.cloudinary.com/dnfj9dlxr/raw/authenticated/v1/${documentTicket.publicId}`;
  const stored = {
    public_id: documentTicket.publicId,
    resource_type: "raw",
    type: "authenticated",
    bytes: 5000,
    secure_url: url,
  };
  assert.deepEqual(inspectCompletedMedia(documentTicket, stored, "dnfj9dlxr"), {
    url,
  });
  for (const changed of [
    { type: "upload" },
    { resource_type: "image" },
    { format: "html" },
    { bytes: 10 * 1024 * 1024 + 1 },
  ]) {
    assert.ok(
      "error" in
        inspectCompletedMedia(
          documentTicket,
          { ...stored, ...changed },
          "dnfj9dlxr",
        ),
    );
  }
});
