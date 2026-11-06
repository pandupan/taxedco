import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { googleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Masuk" };
export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">
        Selamat datang kembali.
      </h1>
      <p className="mb-8 text-sm leading-6 text-muted-foreground">
        Masuk untuk melanjutkan kelas dan melihat perkembangan belajar Anda.
      </p>
      <AuthForm mode="login" googleEnabled={googleEnabled} />
    </>
  );
}
