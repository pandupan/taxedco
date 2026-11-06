export type ActionState = {
  error?: string;
  success?: string;
  id?: string;
};

export function actionError(error: unknown): ActionState {
  const code =
    error && typeof error === "object" && "code" in error
      ? error.code
      : "unknown";
  if (code !== "P2002") console.error("Database mutation failed", { code });
  return {
    error:
      code === "P2002"
        ? "Alamat atau urutan tersebut sudah digunakan. Pilih nilai lain."
        : "Perubahan belum tersimpan. Silakan coba lagi.",
  };
}
