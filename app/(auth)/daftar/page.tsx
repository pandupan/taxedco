import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { googleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Daftar" };
export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">
        Mulai perjalanan belajar.
      </h1>
      <p className="mb-8 text-sm leading-6 text-muted-foreground">
        Buat akun untuk mengakses materi dan menyimpan hasil belajar Anda.
      </p>
      <AuthForm mode="register" googleEnabled={googleEnabled} />
    </>
  );
}
