import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hasCourseAccess } from "@/lib/access";
import { isAdmin } from "@/lib/roles";
import { getCloudinary } from "@/lib/cloudinary";
import { isOwnedMediaId } from "@/lib/media-ticket";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "Silakan masuk untuk membuka modul." },
      { status: 401, headers },
    );
  const lesson = await db.lesson.findUnique({
    where: { id: (await params).id },
    include: { course: true },
  });
  if (
    !lesson?.documentPublicId ||
    !isOwnedMediaId("document", lesson.documentPublicId) ||
    (!lesson.course.published && !isAdmin(user))
  )
    return Response.json(
      { error: "Modul tidak ditemukan." },
      { status: 404, headers },
    );
  if (!(await hasCourseAccess(user, lesson.course)))
    return Response.json(
      {
        error:
          "Akses kelas tidak aktif. Beli kelas atau aktifkan Premium untuk melanjutkan.",
      },
      { status: 403, headers },
    );
  if (!isAdmin(user)) {
    const enrollment = await db.enrollment.findUnique({
      where: {
        userId_courseId: { userId: user.id, courseId: lesson.courseId },
      },
      select: {
        attempts: {
          where: { quiz: { type: "PRE" } },
          select: { id: true },
          take: 1,
        },
      },
    });
    if (!enrollment?.attempts.length)
      return Response.json(
        { error: "Selesaikan pre-test sebelum membuka modul." },
        { status: 403, headers },
      );
  }
  const cloudinary = getCloudinary();
  if (!cloudinary)
    return Response.json(
      { error: "Modul belum dapat dibuka. Coba kembali." },
      { status: 503, headers },
    );
  const url = cloudinary.utils.private_download_url(
    lesson.documentPublicId,
    "",
    {
      resource_type: "raw",
      type: "authenticated",
      attachment: false,
      expires_at: Math.floor(Date.now() / 1000) + 60,
    },
  );
  if (new URL(request.url).searchParams.get("resolve") === "1")
    return Response.json({ url }, { headers });
  return new Response(null, {
    status: 302,
    headers: { ...headers, Location: url },
  });
}
