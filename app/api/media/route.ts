import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCloudinary } from "@/lib/cloudinary";
import type { UploadApiResponse } from "cloudinary";

export const runtime = "nodejs";
const MAX_BODY = 26 * 1024 * 1024;

export async function GET() {
  return Response.json({ enabled: Boolean(getCloudinary()) });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json(
      { error: "Permintaan tidak diizinkan." },
      { status: 403 },
    );
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session)
    return Response.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 },
    );
  const cloudinary = getCloudinary();
  if (!cloudinary)
    return Response.json(
      {
        error:
          "Unggahan belum tersedia. Silakan coba setelah penyimpanan disiapkan.",
      },
      { status: 503 },
    );
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.startsWith("multipart/form-data"))
    return Response.json(
      { error: "Format unggahan tidak valid." },
      { status: 400 },
    );
  const reader = request.body?.getReader();
  if (!reader)
    return Response.json({ error: "File belum dipilih." }, { status: 400 });
  const chunks: ArrayBuffer[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return Response.json(
        { error: "Ukuran unggahan maksimal 25 MB." },
        { status: 413 },
      );
    }
    const chunk = new Uint8Array(value.byteLength);
    chunk.set(value);
    chunks.push(chunk.buffer);
  }
  let data: FormData;
  try {
    data = await new Response(new Blob(chunks), {
      headers: { "Content-Type": contentType },
    }).formData();
  } catch {
    return Response.json(
      { error: "File tidak dapat dibaca." },
      { status: 400 },
    );
  }
  const file = data.get("file");
  const kind = data.get("kind");
  if (
    !(file instanceof File) ||
    !["avatar", "image", "video"].includes(String(kind))
  )
    return Response.json(
      { error: "File atau jenis media tidak valid." },
      { status: 400 },
    );
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (!user || (kind !== "avatar" && user.role !== "ADMIN"))
    return Response.json(
      { error: "Akses unggahan dibatasi." },
      { status: 403 },
    );
  const isVideo = kind === "video";
  if (!file.size || file.size > (isVideo ? 25 : 5) * 1024 * 1024)
    return Response.json(
      { error: isVideo ? "Video maksimal 25 MB." : "Gambar maksimal 5 MB." },
      { status: 413 },
    );
  const bytes = Buffer.from(await file.arrayBuffer());
  const validImage =
    (file.type === "image/jpeg" &&
      bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ||
    (file.type === "image/png" &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (file.type === "image/webp" &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP");
  const validVideo =
    (file.type === "video/mp4" && bytes.toString("ascii", 4, 8) === "ftyp") ||
    (file.type === "video/webm" &&
      bytes.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])));
  if (isVideo ? !validVideo : !validImage)
    return Response.json(
      {
        error:
          "Format file tidak sesuai. Gunakan JPG, PNG, WebP atau video MP4/WebM.",
      },
      { status: 400 },
    );
  try {
    const upload = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `taxedco/${kind}`,
          public_id: randomUUID(),
          resource_type: isVideo ? "video" : "image",
          ...(isVideo
            ? {}
            : {
                format: "webp",
                transformation: [
                  {
                    width: kind === "avatar" ? 400 : 1400,
                    height: kind === "avatar" ? 400 : 1400,
                    crop: kind === "avatar" ? "fill" : "limit",
                  },
                ],
              }),
        },
        (error, result) => (error || !result ? reject(error) : resolve(result)),
      );
      stream.end(bytes);
    });
    return Response.json({ url: upload.secure_url });
  } catch {
    console.error("Cloudinary upload failed");
    return Response.json(
      { error: "Unggahan belum berhasil. Coba kembali." },
      { status: 502 },
    );
  }
}
