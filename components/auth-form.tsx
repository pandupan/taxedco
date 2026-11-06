"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function AuthForm({
  mode,
  googleEnabled,
}: {
  mode: "login" | "register";
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const register = mode === "register";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim().toLowerCase();
    const password = String(data.get("password"));
    try {
      const result = register
        ? await authClient.signUp.email({
            name: String(data.get("name")).trim(),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(
          result.error.status === 429
            ? "Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi."
            : register
              ? "Akun belum dapat dibuat. Email mungkin sudah terdaftar; gunakan halaman masuk."
              : "Email atau kata sandi tidak sesuai.",
        );
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung. Periksa koneksi, lalu coba kembali.");
    } finally {
      setPending(false);
    }
  }

  async function googleLogin() {
    setError("");
    setPending(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
      if (result.error) {
        setError("Login Google belum dapat dimulai. Silakan coba kembali.");
        setPending(false);
      }
    } catch {
      setError("Login Google belum dapat dimulai. Silakan coba kembali.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={pending || !googleEnabled}
        onClick={googleLogin}
      >
        Lanjutkan dengan Google
      </Button>
      {!googleEnabled && (
        <p className="text-center text-xs text-muted-foreground">
          Login Google sedang disiapkan.
        </p>
      )}
      <div className="flex items-center gap-4">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">atau dengan email</span>
        <Separator className="flex-1" />
      </div>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <FieldGroup>
          {register && (
            <Field>
              <FieldLabel htmlFor="name">Nama lengkap</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
                disabled={pending}
                placeholder="Nama untuk sertifikat Anda"
              />
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              disabled={pending}
              placeholder="nama@email.com"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 12 : 1}
              maxLength={128}
              required
              disabled={pending}
              aria-describedby={register ? "password-help" : undefined}
            />
            {register && (
              <FieldDescription id="password-help">
                Gunakan minimal 12 karakter.
              </FieldDescription>
            )}
          </Field>
        </FieldGroup>
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Memproses..." : register ? "Buat akun" : "Masuk"}
        </Button>
        {register && (
          <p className="text-xs leading-6 text-muted-foreground">
            Sebelum mendaftar, baca{" "}
            <Link href="/ketentuan" className="underline underline-offset-4">
              ketentuan penggunaan
            </Link>{" "}
            dan{" "}
            <Link href="/privasi" className="underline underline-offset-4">
              informasi privasi MVP
            </Link>
            .
          </p>
        )}
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {register ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link
          href={register ? "/masuk" : "/daftar"}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {register ? "Masuk" : "Daftar akun"}
        </Link>
      </p>
    </div>
  );
}
