"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CheckoutButton({
  purchase,
  children,
  className,
}: {
  purchase:
    { kind: "COURSE"; courseId: string } | { kind: "PREMIUM"; planId: string };
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function checkout() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(purchase),
      });
      if (response.status === 401) {
        router.push("/masuk");
        return;
      }
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Pembayaran belum dapat disiapkan.");
      const url = new URL(result.redirectUrl);
      if (url.origin !== "https://app.sandbox.midtrans.com")
        throw new Error("Alamat pembayaran tidak valid.");
      window.location.assign(url.toString());
    } catch (cause) {
      setError(
        cause instanceof Error &&
          !(cause instanceof TypeError) &&
          !(cause instanceof SyntaxError)
          ? cause.message
          : "Koneksi bermasalah. Silakan coba lagi.",
      );
      setPending(false);
    }
  }
  return (
    <div className={className}>
      <Button onClick={checkout} disabled={pending} className="w-full">
        {pending && (
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        {pending ? "Menyiapkan pembayaran..." : children}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm leading-6 text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
