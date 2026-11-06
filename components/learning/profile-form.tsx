"use client";

import { useActionState, useState } from "react";
import { updateProfile } from "@/lib/actions/profile";
import { MediaUpload } from "@/components/media-upload";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ProfileUser = {
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  bio: string | null;
};

export function ProfileForm({ user }: { user: ProfileUser }) {
  const [state, formAction, pending] = useActionState(updateProfile, null);
  const [image, setImage] = useState(user.image ?? "");

  return (
    <form action={formAction} className="mt-8 space-y-8">
      <section
        aria-labelledby="photo-heading"
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <h2 id="photo-heading" className="text-base font-semibold">
          Foto profil
        </h2>
        <p className="mt-2 mb-5 text-sm leading-6 text-muted-foreground">
          Gunakan foto yang membantu Anda dikenali di ruang belajar.
        </p>
        <Avatar className="mb-5 size-24">
          <AvatarImage src={image || undefined} alt="Foto profil" />
          <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <MediaUpload
          kind="avatar"
          value={image}
          onChange={setImage}
          disabled={pending}
        />
        <input type="hidden" name="image" value={image} />
      </section>
      <section
        aria-labelledby="personal-heading"
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <h2 id="personal-heading" className="mb-6 text-base font-semibold">
          Data diri
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Nama lengkap</Label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              defaultValue={user.name}
              required
              minLength={2}
              maxLength={100}
              disabled={pending}
            />
            <p className="text-xs text-muted-foreground">
              Nama ini akan digunakan saat sertifikat baru diterbitkan.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email akun</Label>
            <Input
              id="email"
              type="email"
              value={user.email}
              disabled
              readOnly
            />
            <p className="text-xs text-muted-foreground">
              Email digunakan untuk masuk ke akun.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Nomor telepon</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={user.phone ?? ""}
              maxLength={30}
              disabled={pending}
              placeholder="Contoh: 08xx xxxx xxxx"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company">Perusahaan / instansi</Label>
            <Input
              id="company"
              name="company"
              autoComplete="organization"
              defaultValue={user.company ?? ""}
              maxLength={120}
              disabled={pending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobTitle">Pekerjaan / jabatan</Label>
            <Input
              id="jobTitle"
              name="jobTitle"
              autoComplete="organization-title"
              defaultValue={user.jobTitle ?? ""}
              maxLength={120}
              disabled={pending}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="bio">Tentang saya</Label>
            <Textarea
              id="bio"
              name="bio"
              defaultValue={user.bio ?? ""}
              maxLength={1000}
              rows={4}
              disabled={pending}
              placeholder="Ceritakan kebutuhan dan tujuan belajar Anda."
            />
            <p className="text-xs text-muted-foreground">
              Opsional, maksimal 1.000 karakter.
            </p>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan perubahan"}
        </Button>
        {state?.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
        {state?.success && (
          <p role="status" className="text-sm text-primary">
            {state.success}
          </p>
        )}
      </div>
    </form>
  );
}
