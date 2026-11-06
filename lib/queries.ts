import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export const getCourses = cache(async () =>
  db.course.findMany({
    where: { published: true },
    include: {
      lessons: {
        select: { id: true, title: true, duration: true, position: true },
        orderBy: { position: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  }),
);

export const getCourse = cache(async (slug: string) =>
  db.course.findUnique({
    where: { slug, published: true },
    include: {
      lessons: {
        select: { id: true, title: true, duration: true, position: true },
        orderBy: { position: "asc" },
      },
      quizzes: {
        select: {
          id: true,
          type: true,
          _count: { select: { questions: true } },
        },
      },
    },
  }),
);

export const getArticles = cache(async () =>
  db.article.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
  }),
);

export const getArticle = cache(async (slug: string) =>
  db.article.findUnique({ where: { slug, published: true } }),
);
