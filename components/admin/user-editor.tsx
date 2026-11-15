"use client";

import { useActionState, useState } from "react";
import { updateManagedUser } from "@/lib/actions/users";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaUpload } from "@/components/media-upload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string;
  company: string;
  jobTitle: string;
  bio: string;
  isActive: boolean;
};

function UserForm({ user, pinned }: { user: ManagedUser; pinned: boolean }) {
  const [state, action, pending] = useActionState(updateManagedUser, null);
  const [image, setImage] = useState(user.image ?? "");
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="userId" value={user.id} />
      <div className="space-y-2">
        <Label htmlFor={`managed-email-${user.id}`}>Email akun</Label>
        <Input
          id={`managed-email-${user.id}`}
          value={user.email}
          readOnly
          aria-describedby={`email-help-${user.id}`}
        />
        <p
          id={`email-help-${user.id}`}
          className="text-xs text-muted-foreground"
        >
          Email merupakan identitas login dan tidak dapat dipindahkan dari
          formulir ini.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`managed-name-${user.id}`}>Nama lengkap</Label>
        <Input
          id={`managed-name-${user.id}`}
          name="name"
          defaultValue={user.name}
          minLength={2}
          maxLength={100}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`managed-phone-${user.id}`}>Nomor telepon</Label>
          <Input
            id={`managed-phone-${user.id}`}
            name="phone"
            type="tel"
            defaultValue={user.phone}
            maxLength={30}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`managed-company-${user.id}`}>Perusahaan</Label>
          <Input
            id={`managed-company-${user.id}`}
            name="company"
            defaultValue={user.company}
            maxLength={120}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`managed-job-${user.id}`}>Jabatan</Label>
        <Input
          id={`managed-job-${user.id}`}
          name="jobTitle"
          defaultValue={user.jobTitle}
          maxLength={120}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`managed-image-${user.id}`}>Alamat foto profil</Label>
        <Input
          id={`managed-image-${user.id}`}
          name="image"
          value={image}
          onChange={(event) => setImage(event.target.value)}
          placeholder="https://res.cloudinary.com/..."
          maxLength={2000}
        />
        <div className="flex items-center gap-3 py-2">
          <Avatar className="size-12">
            <AvatarImage src={image || undefined} alt="Foto profil pengguna" />
            <AvatarFallback>
              {user.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || !image}
            onClick={() => setImage("")}
          >
            Hapus foto
          </Button>
        </div>
        <MediaUpload
          kind="avatar"
          value={image}
          onChange={setImage}
          disabled={pending}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`managed-bio-${user.id}`}>Tentang pengguna</Label>
        <Textarea
          id={`managed-bio-${user.id}`}
          name="bio"
          defaultValue={user.bio}
          maxLength={1000}
          rows={3}
        />
      </div>
      <div className="flex items-start gap-3 rounded-md border p-4">
        {pinned ? <input type="hidden" name="isActive" value="on" /> : null}
        <Checkbox
          id={`managed-active-${user.id}`}
          name={pinned ? undefined : "isActive"}
          defaultChecked={user.isActive}
          disabled={pinned}
        />
        <div className="space-y-1">
          <Label htmlFor={`managed-active-${user.id}`}>Akun aktif</Label>
          <p className="text-xs leading-5 text-muted-foreground">
            {pinned
              ? "Super admin utama selalu aktif."
              : "Nonaktifkan untuk menghentikan akses akun. Riwayat belajar dan transaksi tetap tersimpan."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormFeedback state={state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan profil pengguna"}
        </Button>
      </div>
    </form>
  );
}

export function UserEditor({
  user,
  pinned = false,
}: {
  user: ManagedUser;
  pinned?: boolean;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Edit profil
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit profil pengguna</DialogTitle>
          <DialogDescription>
            Perbarui data {user.name} dan status akses akunnya.
          </DialogDescription>
        </DialogHeader>
        <UserForm user={user} pinned={pinned} />
      </DialogContent>
    </Dialog>
  );
}
