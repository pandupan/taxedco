"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CheckPaymentButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function check() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/payments/${encodeURIComponent(orderId)}/status`,
        { method: "POST" },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Status belum dapat diperiksa.");
      setMessage(
        result.status === "PAID"
          ? "Pembayaran terkonfirmasi. Akses belajar telah aktif."
          : "Status pembayaran telah diperbarui.",
      );
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error &&
          !(cause instanceof TypeError) &&
          !(cause instanceof SyntaxError)
          ? cause.message
          : "Koneksi bermasalah. Silakan coba lagi.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Button variant="outline" size="sm" onClick={check} disabled={pending}>
        <RefreshCw
          className={`size-4 motion-reduce:animate-none ${pending ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        {pending ? "Memeriksa..." : "Periksa status"}
      </Button>
      {error && (
        <p
          role="alert"
          className="mt-2 max-w-xs text-xs leading-5 text-destructive"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground"
        >
          {message}
        </p>
      )}
    </div>
  );
}
