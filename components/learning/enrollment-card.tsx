import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type EnrollmentCardProps = {
  course: {
    slug: string;
    title: string;
    image: string;
    category: string;
    level: string;
  };
  completed: number;
  total: number;
  certificateCode?: string;
};

export function EnrollmentCard({
  course,
  completed,
  total,
  certificateCode,
}: EnrollmentCardProps) {
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card">
      <Link
        href={`/belajar/${course.slug}`}
        className="relative block aspect-[16/9] overflow-hidden bg-muted"
      >
        <Image
          src={course.image}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 450px"
          className="object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </Link>
      <div className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{course.category}</Badge>
          <span className="text-xs text-muted-foreground">{course.level}</span>
        </div>
        <h2 className="min-h-14 text-lg leading-7 font-semibold">
          <Link href={`/belajar/${course.slug}`} className="hover:text-primary">
            {course.title}
          </Link>
        </h2>
        <div className="mt-5 space-y-2.5">
          <div className="flex justify-between gap-3 text-xs text-muted-foreground">
            <span>
              {completed} dari {total} materi selesai
            </span>
            <span className="font-medium text-foreground">{percentage}%</span>
          </div>
          <Progress
            value={percentage}
            aria-label={`${percentage}% materi selesai`}
            className="h-1.5"
          />
        </div>
        <div className="mt-5">
          {certificateCode ? (
            <Button variant="outline" className="w-full" asChild>
              <Link href={`/dashboard/sertifikat/${certificateCode}`}>
                Lihat sertifikat
              </Link>
            </Button>
          ) : (
            <Button className="w-full" asChild>
              <Link href={`/belajar/${course.slug}`}>
                <Play className="size-4" aria-hidden="true" />
                {completed ? "Lanjutkan belajar" : "Mulai belajar"}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
