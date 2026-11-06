import { requireUser } from "@/lib/session";
import { ProfileForm } from "@/components/learning/profile-form";

export const metadata = { title: "Profil saya" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Profil saya</h1>
      <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
        Lengkapi data diri agar pengalaman belajar dan nama pada sertifikat
        sesuai dengan Anda.
      </p>
      <ProfileForm
        user={{
          name: user.name,
          email: user.email,
          image: user.image,
          phone: user.phone,
          company: user.company,
          jobTitle: user.jobTitle,
          bio: user.bio,
        }}
      />
    </>
  );
}
