import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type CourseSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  level: string;
  image: string;
  duration: number;
  price?: number;
  lessons: { id: string }[];
};

export function CourseCard({ course }: { course: CourseSummary }) {
  return (
    <Card className="group gap-0 overflow-hidden py-0 shadow-none transition-colors hover:border-primary/50">
      <Link
        href={`/kelas/${course.slug}`}
        className="relative block aspect-[1.7] overflow-hidden bg-muted"
      >
        <Image
          src={course.image}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
        <Badge
          variant="secondary"
          className="absolute left-4 top-4 rounded-sm bg-background/95 text-foreground shadow-none"
        >
          {course.level}
        </Badge>
      </Link>
      <CardContent className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-primary">{course.category}</span>
          <span className="text-muted-foreground">
            {course.price
              ? new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  maximumFractionDigits: 0,
                }).format(course.price)
              : "Gratis"}
          </span>
        </div>
        <h3 className="text-lg font-semibold leading-snug tracking-tight">
          <Link href={`/kelas/${course.slug}`} className="hover:text-primary">
            {course.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
          {course.description}
        </p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <BookOpen className="size-3.5" aria-hidden="true" />
            {course.lessons.length} modul
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="size-3.5" aria-hidden="true" />
            {course.duration} menit
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
