import { createHmac, timingSafeEqual } from "node:crypto";

export type MediaKind = "avatar" | "image" | "video" | "document";
export type MediaTicket = {
  userId: string;
  kind: MediaKind;
  publicId: string;
  expiresAt: number;
};

export const MEDIA_TICKET_TTL = 10 * 60 * 1000;
const OWNED_MEDIA_ID =
  /^taxedco\/(?:avatar|image|video)\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$|^taxedco\/document\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];

export function mediaPolicy(kind: MediaKind) {
  if (kind === "document")
    return {
      resourceType: "raw" as const,
      maxBytes: 10 * 1024 * 1024,
      formats: ["pdf"],
      contentTypes: ["application/pdf"],
    };
  return kind === "video"
    ? {
        resourceType: "video" as const,
        maxBytes: 25 * 1024 * 1024,
        formats: ["mp4", "webm"],
        contentTypes: VIDEO_TYPES,
      }
    : {
        resourceType: "image" as const,
        maxBytes: 5 * 1024 * 1024,
        formats: ["jpg", "png", "webp"],
        contentTypes: IMAGE_TYPES,
      };
}

export function validateDeclaredMedia(
  kind: MediaKind,
  size: number,
  contentType: string,
) {
  const policy = mediaPolicy(kind);
  if (!Number.isSafeInteger(size) || size <= 0)
    return { error: "File atau ukuran unggahan tidak valid.", status: 400 };
  if (size > policy.maxBytes)
    return {
      error:
        kind === "video"
          ? "Video maksimal 25 MB."
          : kind === "document"
            ? "PDF maksimal 10 MB."
            : "Gambar maksimal 5 MB.",
      status: 413,
    };
  if (!policy.contentTypes.includes(contentType))
    return {
      error: "Pilih format file yang sesuai: gambar, video MP4/WebM, atau PDF.",
      status: 400,
    };
  return null;
}

export function isOwnedMediaId(kind: MediaKind, publicId: string) {
  return (
    OWNED_MEDIA_ID.test(publicId) && publicId.startsWith(`taxedco/${kind}/`)
  );
}

export function createMediaTicket(
  input: Omit<MediaTicket, "expiresAt">,
  secret: string,
  now = Date.now(),
) {
  if (!secret || !input.userId || !isOwnedMediaId(input.kind, input.publicId))
    throw new Error("Invalid upload ticket configuration.");
  const payload = Buffer.from(
    JSON.stringify({ ...input, expiresAt: now + MEDIA_TICKET_TTL }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyMediaTicket(
  ticket: string,
  secret: string,
  userId: string,
  now = Date.now(),
): MediaTicket | null {
  if (!secret || ticket.length > 2048) return null;
  const parts = ticket.split(".");
  if (
    parts.length !== 2 ||
    !/^[A-Za-z0-9_-]+$/.test(parts[0]) ||
    !/^[A-Za-z0-9_-]{43}$/.test(parts[1])
  )
    return null;
  const expected = createHmac("sha256", secret)
    .update(parts[0])
    .digest("base64url");
  if (!timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expected)))
    return null;
  try {
    const payload = JSON.parse(
      Buffer.from(parts[0], "base64url").toString("utf8"),
    );
    if (
      !payload ||
      typeof payload !== "object" ||
      payload.userId !== userId ||
      !["avatar", "image", "video", "document"].includes(payload.kind) ||
      typeof payload.publicId !== "string" ||
      !isOwnedMediaId(payload.kind, payload.publicId) ||
      !Number.isSafeInteger(payload.expiresAt) ||
      payload.expiresAt <= now
    )
      return null;
    return {
      userId: payload.userId,
      kind: payload.kind,
      publicId: payload.publicId,
      expiresAt: payload.expiresAt,
    };
  } catch {
    return null;
  }
}

export function isSameMediaOrigin(
  origin: string | null,
  requestUrl: string,
  canonicalUrl?: string,
) {
  if (!origin) return false;
  try {
    const allowed = [new URL(requestUrl).origin];
    if (canonicalUrl) allowed.push(new URL(canonicalUrl).origin);
    return allowed.includes(origin);
  } catch {
    return false;
  }
}

type MediaResource = {
  public_id?: unknown;
  resource_type?: unknown;
  type?: unknown;
  format?: unknown;
  bytes?: unknown;
  secure_url?: unknown;
};

export function inspectCompletedMedia(
  ticket: MediaTicket,
  resource: MediaResource,
  cloudName: string,
) {
  const policy = mediaPolicy(ticket.kind);
  if (
    resource.public_id !== ticket.publicId ||
    !isOwnedMediaId(ticket.kind, ticket.publicId)
  )
    return {
      error: "Unggahan tidak sesuai dengan permintaan.",
      status: 400,
      destroy: false,
    };
  if (
    typeof resource.bytes !== "number" ||
    !Number.isSafeInteger(resource.bytes) ||
    resource.bytes <= 0
  )
    return { error: "File unggahan tidak valid.", status: 400, destroy: true };
  if (resource.bytes > policy.maxBytes)
    return {
      error:
        ticket.kind === "document"
          ? "PDF maksimal 10 MB."
          : ticket.kind === "video"
            ? "Video maksimal 25 MB."
            : "Gambar maksimal 5 MB.",
      status: 413,
      destroy: true,
    };
  if (
    resource.resource_type !== policy.resourceType ||
    resource.type !==
      (ticket.kind === "document" ? "authenticated" : "upload") ||
    (ticket.kind === "document"
      ? resource.format !== undefined && resource.format !== "pdf"
      : typeof resource.format !== "string" ||
        !policy.formats.includes(resource.format))
  )
    return {
      error: "Format unggahan tidak sesuai dengan jenis media.",
      status: 400,
      destroy: true,
    };
  try {
    const url = new URL(String(resource.secure_url));
    if (
      url.origin !== "https://res.cloudinary.com" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !url.pathname.startsWith(
        `/${cloudName}/${policy.resourceType}/${ticket.kind === "document" ? "authenticated" : "upload"}/`,
      ) ||
      !url.pathname.endsWith(
        ticket.kind === "document"
          ? `/${ticket.publicId}`
          : `/${ticket.publicId}.${resource.format}`,
      )
    )
      return {
        error: "Alamat unggahan tidak dapat diverifikasi.",
        status: 400,
        destroy: false,
      };
    return { url: url.toString() };
  } catch {
    return {
      error: "Alamat unggahan tidak dapat diverifikasi.",
      status: 400,
      destroy: false,
    };
  }
}
