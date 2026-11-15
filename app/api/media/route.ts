import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCloudinary } from "@/lib/cloudinary";
import { isAdmin, resolveRole } from "@/lib/roles";
import {
  createMediaTicket,
  inspectCompletedMedia,
  isSameMediaOrigin,
  mediaPolicy,
  validateDeclaredMedia,
  verifyMediaTicket,
} from "@/lib/media-ticket";

export const runtime = "nodejs";
const MAX_JSON_BYTES = 4096;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const requestSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("sign"),
      kind: z.enum(["avatar", "image", "video", "document"]),
      size: z.number(),
      contentType: z.string().max(100),
    })
    .strict(),
  z
    .object({
      action: z.literal("complete"),
      ticket: z.string().min(1).max(2048),
    })
    .strict(),
]);

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function consumeUploadSlot(userId: string, role: string) {
  const key = `media:${userId}`;
  const now = BigInt(Date.now());
  const [, , consumed] = await db.$transaction([
    db.rateLimit.createMany({
      data: { key, count: 0, lastRequest: now },
      skipDuplicates: true,
    }),
    db.rateLimit.updateMany({
      where: { key, lastRequest: { lte: now - BigInt(RATE_WINDOW_MS) } },
      data: { count: 0, lastRequest: now },
    }),
    db.rateLimit.updateMany({
      where: { key, count: { lt: isAdmin({ role }) ? 100 : 10 } },
      data: { count: { increment: 1 } },
    }),
  ]);
  return consumed.count === 1;
}

export async function GET() {
  return json({
    enabled: Boolean(getCloudinary() && process.env.BETTER_AUTH_SECRET),
  });
}

export async function POST(request: Request) {
  if (
    !isSameMediaOrigin(
      request.headers.get("origin"),
      request.url,
      process.env.BETTER_AUTH_URL,
    )
  )
    return json({ error: "Permintaan tidak diizinkan." }, 403);
  let user: {
    id: string;
    role: string;
    isActive: boolean;
    email: string;
    emailVerified: boolean;
  } | null;
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Silakan masuk terlebih dahulu." }, 401);
    user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        role: true,
        isActive: true,
        email: true,
        emailVerified: true,
      },
    });
  } catch {
    console.error("Media upload authentication unavailable");
    return json(
      { error: "Layanan unggahan belum dapat diakses. Coba kembali." },
      503,
    );
  }
  if (!user?.isActive) return json({ error: "Akses unggahan dibatasi." }, 403);
  user.role = resolveRole(user);
  const cloudinary = getCloudinary();
  const ticketSecret = process.env.BETTER_AUTH_SECRET;
  if (!cloudinary || !ticketSecret)
    return json(
      {
        error:
          "Unggahan belum tersedia. Silakan coba setelah penyimpanan disiapkan.",
      },
      503,
    );
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return json({ error: "Format permintaan unggahan tidak valid." }, 400);
  if (Number(request.headers.get("content-length")) > MAX_JSON_BYTES)
    return json({ error: "Permintaan unggahan terlalu besar." }, 413);
  let input: z.infer<typeof requestSchema>;
  try {
    const reader = request.body?.getReader();
    if (!reader)
      return json({ error: "Permintaan unggahan tidak valid." }, 400);
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0;
    let text = "";
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_JSON_BYTES) {
        await reader.cancel().catch(() => undefined);
        return json({ error: "Permintaan unggahan terlalu besar." }, 413);
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    const parsed = requestSchema.safeParse(JSON.parse(text));
    if (!parsed.success)
      return json({ error: "Permintaan unggahan tidak valid." }, 400);
    input = parsed.data;
  } catch {
    return json({ error: "Permintaan unggahan tidak valid." }, 400);
  }

  try {
    const config = cloudinary.config();
    if (!config.api_key || !config.api_secret || !config.cloud_name)
      return json({ error: "Unggahan belum tersedia." }, 503);
    if (input.action === "sign") {
      if (input.kind !== "avatar" && !isAdmin(user))
        return json({ error: "Akses unggahan dibatasi." }, 403);
      const invalid = validateDeclaredMedia(
        input.kind,
        input.size,
        input.contentType,
      );
      if (invalid) return json({ error: invalid.error }, invalid.status);
      if (!(await consumeUploadSlot(user.id, user.role)))
        return json(
          {
            error:
              "Batas unggahan sementara tercapai. Coba kembali beberapa menit lagi.",
          },
          429,
        );
      const policy = mediaPolicy(input.kind);
      const publicId = `${randomUUID()}${input.kind === "document" ? ".pdf" : ""}`;
      const folder = `taxedco/${input.kind}`;
      const params: Record<string, string | number | boolean> = {
        timestamp: Math.floor(Date.now() / 1000),
        folder,
        public_id: publicId,
        overwrite: false,
        allowed_formats: policy.formats.join(","),
      };
      if (input.kind === "document") params.type = "authenticated";
      if (input.kind === "avatar" || input.kind === "image") {
        params.transformation =
          input.kind === "avatar"
            ? "c_fill,h_400,w_400/f_webp"
            : "c_limit,h_1400,w_1400/f_webp";
        params.format = "webp";
      }
      return json({
        uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloud_name}/${policy.resourceType}/upload`,
        params,
        apiKey: config.api_key,
        signature: cloudinary.utils.api_sign_request(params, config.api_secret),
        ticket: createMediaTicket(
          {
            userId: user.id,
            kind: input.kind,
            publicId: `${folder}/${publicId}`,
          },
          ticketSecret,
        ),
      });
    }

    const ticket = verifyMediaTicket(input.ticket, ticketSecret, user.id);
    if (!ticket || (ticket.kind !== "avatar" && !isAdmin(user)))
      return json(
        { error: "Izin unggahan tidak valid atau sudah kedaluwarsa." },
        403,
      );
    const policy = mediaPolicy(ticket.kind);
    const resource = await cloudinary.api.resource(ticket.publicId, {
      resource_type: policy.resourceType,
      type: ticket.kind === "document" ? "authenticated" : "upload",
    });
    const verified = inspectCompletedMedia(ticket, resource, config.cloud_name);
    if ("error" in verified) {
      if (verified.destroy) {
        const removed = await cloudinary.uploader.destroy(ticket.publicId, {
          resource_type: policy.resourceType,
          type: ticket.kind === "document" ? "authenticated" : "upload",
          invalidate: true,
        });
        if (removed.result !== "ok" && removed.result !== "not found")
          throw new Error("Rejected media cleanup failed.");
      }
      return json({ error: verified.error }, verified.status);
    }
    if (ticket.kind === "document") {
      const downloadUrl = cloudinary.utils.private_download_url(
        ticket.publicId,
        "",
        {
          resource_type: "raw",
          type: "authenticated",
          expires_at: Math.floor(Date.now() / 1000) + 60,
        },
      );
      const download = await fetch(downloadUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      const reader = download.body?.getReader();
      let header = "";
      if (download.ok && reader) {
        while (header.length < 5) {
          const chunk = await reader.read();
          if (chunk.done) break;
          header += new TextDecoder().decode(
            chunk.value.slice(0, 5 - header.length),
          );
        }
      }
      await reader?.cancel().catch(() => undefined);
      if (!download.ok || header !== "%PDF-") {
        await cloudinary.uploader.destroy(ticket.publicId, {
          resource_type: "raw",
          type: "authenticated",
          invalidate: true,
        });
        return json(
          { error: "Dokumen harus berupa file PDF yang valid." },
          400,
        );
      }
      return json({
        url: ticket.publicId,
        publicId: ticket.publicId,
        originalFilename: resource.original_filename || "Modul pembelajaran",
      });
    }
    return json({ url: verified.url });
  } catch {
    console.error("Cloudinary media verification failed");
    return json(
      { error: "Unggahan belum berhasil diverifikasi. Coba kembali." },
      502,
    );
  }
}
