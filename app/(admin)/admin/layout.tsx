import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { AdminWorkspace } from "@/components/admin/admin-workspace";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAdmin();
  return <AdminWorkspace user={user}>{children}</AdminWorkspace>;
}
