import { mkdir, writeFile } from "node:fs/promises";
import { renderWelcomeEmail, renderPaymentEmail } from "../lib/email-templates";

async function main() {
  const destination = ".local/email-previews";
  const appUrl = "https://taxedco.vercel.app";
  const paidAt = new Date("2026-11-15T03:30:00Z");
  const previews = {
    welcome: renderWelcomeEmail({
      name: "Pandu Pangestu",
      appUrl,
      createdAt: paidAt,
    }),
    payment: renderPaymentEmail({
      name: "Pandu Pangestu",
      appUrl,
      orderId: "PRATINJAU-TAXEDCO-001",
      productName: "Premium 1 bulan",
      kind: "PREMIUM",
      amount: 99000,
      paidAt,
      accessStartsAt: paidAt,
      accessExpiresAt: new Date("2026-12-15T03:30:00Z"),
    }),
  };
  await mkdir(destination, { recursive: true });
  for (const [name, content] of Object.entries(previews)) {
    await writeFile(`${destination}/${name}.html`, content.html);
    await writeFile(`${destination}/${name}.txt`, content.text);
    await writeFile(
      `${destination}/${name}.json`,
      JSON.stringify(content, null, 2),
    );
  }
  console.log(`Email previews saved to ${destination}. No email was sent.`);
}

main().catch(() => {
  console.error("Email previews could not be created.");
  process.exitCode = 1;
});
