export type EmailContent = { subject: string; html: string; text: string };

type WelcomeEmail = { name: string; appUrl: string; createdAt: Date };
type PaymentEmail = {
  name: string;
  appUrl: string;
  orderId: string;
  productName: string;
  kind: "COURSE" | "PREMIUM";
  amount: number;
  paidAt: Date;
  accessStartsAt?: Date | null;
  accessExpiresAt?: Date | null;
  courseSlug?: string | null;
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]!,
  );
}

function link(appUrl: string, path: string) {
  const base = new URL(appUrl);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (
    base.username ||
    base.password ||
    (base.protocol !== "https:" && !(local && base.protocol === "http:"))
  )
    throw new Error("Alamat aplikasi email harus menggunakan HTTPS.");
  return new URL(path, base.origin).href;
}

function date(value: Date, withTime = false) {
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      ...(withTime ? { timeStyle: "short" as const } : {}),
      timeZone: "Asia/Jakarta",
    }).format(value) + (withTime ? " WIB" : "")
  );
}

function paragraph(content: string) {
  return `<p class="email-text" style="margin:0 0 18px;color:#334963;font-size:16px;line-height:1.7;overflow-wrap:anywhere;word-break:break-word">${content}</p>`;
}

function detail(label: string, value: string, total = false) {
  return `<tr><td class="email-muted" style="padding:12px 0;border-bottom:1px solid #DDE5F0;color:#53657A;font-size:14px;line-height:1.6;vertical-align:top;width:36%">${escapeHtml(label)}</td><td class="email-title" style="padding:12px 0 12px 14px;border-bottom:1px solid #DDE5F0;color:#172B43;font-size:${total ? 20 : 14}px;font-weight:${total ? 700 : 500};line-height:1.6;vertical-align:top;overflow-wrap:anywhere;word-break:break-word">${escapeHtml(value)}</td></tr>`;
}

function frame(input: {
  subject: string;
  preheader: string;
  title: string;
  body: string;
  buttonLabel: string;
  buttonUrl: string;
  secondary: string;
  appUrl: string;
  occurredAt: Date;
}) {
  const year = new Intl.DateTimeFormat("en", {
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(input.occurredAt);
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escapeHtml(input.subject)}</title>
<style>
body{margin:0;padding:0}table{border-collapse:collapse}a:focus-visible{outline:3px solid #2D5FA5;outline-offset:4px}a:hover{text-decoration:underline!important}
@media(max-width:620px){.email-outer{padding:20px 10px!important}.email-inner{padding:26px 22px!important}.email-heading{font-size:26px!important}.email-button{display:block!important;text-align:center!important}}
@media(prefers-color-scheme:dark){.email-bg{background:#101A29!important}.email-card{background:#152235!important;border-color:#2C4059!important}.email-title{color:#EDF3FB!important}.email-text{color:#D2DEED!important}.email-muted{color:#AFBED1!important}.email-panel{background:#1C2D43!important;border-color:#344A66!important}.email-logo{color:#9CC4F7!important}.email-logo-light{display:none!important}.email-logo-dark{display:block!important}.email-button{background:#9CC4F7!important;color:#12243D!important}.email-rule{border-color:#344A66!important}}
</style></head>
<body class="email-bg" style="background:#F1F5FA;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;mso-hide:all">${escapeHtml(input.preheader)}</div>
<table role="presentation" width="100%" class="email-bg" style="background:#F1F5FA"><tr><td align="center" class="email-outer" style="padding:40px 16px">
<table role="presentation" width="600" class="email-card" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #DDE5F0;border-top:4px solid #2D5FA5;border-radius:14px">
<tr><td class="email-inner" style="padding:32px 38px 28px"><a class="email-logo" href="${escapeHtml(link(input.appUrl, "/"))}" style="display:inline-block;text-decoration:none"><img class="email-logo-light" src="${escapeHtml(link(input.appUrl, "/assets/brand/taxedco-logo.png"))}" alt="TaxEdCo" width="150" height="50" style="display:block;border:0;height:auto;max-width:150px;color:#2D5FA5;font-size:24px;font-weight:700"><img class="email-logo-dark" src="${escapeHtml(link(input.appUrl, "/assets/brand/taxedco-logo-dark.png"))}" alt="TaxEdCo" width="150" height="50" style="display:none;border:0;height:auto;max-width:150px;color:#9CC4F7;font-size:24px;font-weight:700"></a><p class="email-muted" style="margin:7px 0 0;color:#53657A;font-size:12px;line-height:1.5">Tax Education &amp; Consulting</p></td></tr>
<tr><td class="email-inner" style="padding:0 38px 32px"><h1 class="email-title email-heading" style="margin:0 0 24px;color:#172B43;font-size:30px;font-weight:700;line-height:1.3">${escapeHtml(input.title)}</h1>
${input.body}
<table role="presentation" style="margin:26px 0 20px"><tr><td><a class="email-button" href="${escapeHtml(input.buttonUrl)}" style="display:inline-block;background:#2D5FA5;border:1px solid #2D5FA5;border-radius:9px;color:#FFFFFF;font-size:16px;font-weight:700;line-height:22px;padding:14px 22px;text-decoration:none;mso-padding-alt:14px 22px">${escapeHtml(input.buttonLabel)}</a></td></tr></table>
${input.secondary}
</td></tr>
<tr><td class="email-inner email-rule" style="padding:24px 38px;border-top:1px solid #DDE5F0"><p class="email-muted" style="margin:0 0 10px;color:#53657A;font-size:12px;line-height:1.7">Email ini dikirim otomatis terkait aktivitas akun Anda di Taxedco.</p><p class="email-muted" style="margin:0;color:#53657A;font-size:12px;line-height:1.7">&copy; ${escapeHtml(year)} Taxedco &nbsp;·&nbsp; <a class="email-logo" href="${escapeHtml(link(input.appUrl, "/privasi"))}" style="color:#2D5FA5;text-decoration:underline">Privasi</a> &nbsp;·&nbsp; <a class="email-logo" href="${escapeHtml(link(input.appUrl, "/dashboard/profil"))}" style="color:#2D5FA5;text-decoration:underline">Pengaturan akun</a></p></td></tr>
</table></td></tr></table></body></html>`;
}

export function renderWelcomeEmail(input: WelcomeEmail): EmailContent {
  const subject = "Selamat datang di Taxedco";
  const dashboard = link(input.appUrl, "/dashboard");
  const profile = link(input.appUrl, "/dashboard/profil");
  const body =
    paragraph(`Halo <strong>${escapeHtml(input.name)}</strong>,`) +
    paragraph(
      "Akun Anda sudah siap digunakan. Temukan kelas perpajakan yang sesuai dengan kebutuhan Anda dan mulai belajar dengan langkah yang terarah.",
    ) +
    `<table role="presentation" width="100%" class="email-panel" style="margin:24px 0;background:#F3F6FB;border:1px solid #DDE5F0;border-radius:10px"><tr><td style="padding:20px 22px"><p class="email-title" style="margin:0 0 10px;color:#172B43;font-size:16px;font-weight:700;line-height:1.6">Ruang belajar Anda</p><p class="email-text" style="margin:0;color:#334963;font-size:14px;line-height:1.8">Pilih kelas, kenali pemahaman awal melalui pre-test, lalu ikuti materi. Setelah selesai, gunakan post-test untuk melihat perkembangan belajar Anda.</p></td></tr></table>` +
    paragraph(
      "Progres kelas dan hasil pembelajaran tersimpan dalam akun Anda, sehingga Anda dapat melanjutkan dari langkah terakhir.",
    );
  const secondary = `<p class="email-muted" style="margin:0;color:#53657A;font-size:14px;line-height:1.8">Sebelum mulai, <a class="email-logo" href="${escapeHtml(profile)}" style="color:#2D5FA5;text-decoration:underline">lengkapi profil Anda</a>. Nama pada profil akan digunakan saat sertifikat penyelesaian diterbitkan.</p>`;
  return {
    subject,
    html: frame({
      subject,
      preheader:
        "Akun Anda siap. Pilih kelas dan mulai perjalanan belajar perpajakan Anda.",
      title: "Selamat datang di ruang belajar Anda.",
      body,
      buttonLabel: "Buka dashboard belajar",
      buttonUrl: dashboard,
      secondary,
      appUrl: input.appUrl,
      occurredAt: input.createdAt,
    }),
    text: `Halo ${input.name},\n\nAkun Anda sudah siap digunakan. Pilih kelas perpajakan, kerjakan pre-test, ikuti materi, lalu ukur perkembangan melalui post-test. Progres dan hasil pembelajaran tersimpan dalam akun Anda.\n\nBuka dashboard belajar: ${dashboard}\nLengkapi profil sebelum mulai: ${profile}\n\nTaxedco | Tax Education & Consulting\nEmail otomatis terkait pendaftaran akun Anda.`,
  };
}

export function renderPaymentEmail(input: PaymentEmail): EmailContent {
  if (!Number.isSafeInteger(input.amount) || input.amount < 0)
    throw new Error("Nominal pembayaran email tidak valid.");
  const amount = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(input.amount);
  const receipt = link(
    input.appUrl,
    `/pembayaran/${encodeURIComponent(input.orderId)}`,
  );
  const learning = link(
    input.appUrl,
    input.kind === "COURSE" && input.courseSlug
      ? `/belajar/${encodeURIComponent(input.courseSlug)}`
      : "/kelas",
  );
  const renewal =
    input.kind === "PREMIUM" &&
    input.accessStartsAt &&
    input.accessStartsAt.getTime() > input.paidAt.getTime() + 60000;
  const access =
    input.kind === "COURSE"
      ? "Tanpa batas waktu untuk kelas ini"
      : input.accessExpiresAt
        ? `${renewal && input.accessStartsAt ? `Mulai ${date(input.accessStartsAt)}, hingga` : "Aktif hingga"} ${date(input.accessExpiresAt)}`
        : "Lihat masa aktif pada dashboard Anda";
  const subject = "[Sandbox] Pembayaran Anda terkonfirmasi di Taxedco";
  const rows =
    detail("Nomor pesanan", input.orderId) +
    detail("Produk", input.productName) +
    detail("Akses", access) +
    detail("Dikonfirmasi", date(input.paidAt, true)) +
    detail("Nilai transaksi uji", amount, true);
  const body =
    paragraph(`Halo <strong>${escapeHtml(input.name)}</strong>,`) +
    paragraph(
      `Pembayaran untuk <strong>${escapeHtml(input.productName)}</strong> telah dikonfirmasi. Ringkasan transaksi dan akses belajar Anda tersedia di bawah ini.`,
    ) +
    `<table role="presentation" width="100%" class="email-panel" style="margin:24px 0;background:#F3F6FB;border:1px solid #DDE5F0;border-radius:10px"><tr><td style="padding:8px 22px"><table role="presentation" width="100%">${rows}</table></td></tr></table>` +
    paragraph(
      renewal
        ? "Perpanjangan Anda ditambahkan setelah masa aktif Premium yang sekarang berakhir. Progres belajar tetap tersimpan dalam akun Anda."
        : input.kind === "COURSE"
          ? "Kelas ini sudah tersedia dalam akun Anda. Mulai dari pre-test, lalu ikuti materi sesuai ritme belajar Anda."
          : "Premium membuka seluruh kelas yang diterbitkan selama masa aktif paket. Progres dan sertifikat tetap tersimpan ketika masa aktif berakhir.",
    ) +
    `<p class="email-muted" style="margin:22px 0 0;padding:14px 16px;border:1px solid #DDE5F0;border-radius:8px;color:#53657A;font-size:13px;line-height:1.7"><strong>Transaksi uji Midtrans Sandbox.</strong> Pembayaran ini tidak memotong dana nyata dan bukan bukti pembayaran uang nyata.</p>`;
  return {
    subject,
    html: frame({
      subject,
      preheader: `${input.productName}: ${amount}. ${access}. Transaksi uji Sandbox.`,
      title: "Pembayaran uji berhasil.",
      body,
      buttonLabel:
        input.kind === "COURSE" ? "Mulai belajar" : "Pilih kelas Premium",
      buttonUrl: learning,
      secondary: `<p class="email-muted" style="margin:0;color:#53657A;font-size:14px;line-height:1.8"><a class="email-logo" href="${escapeHtml(receipt)}" style="color:#2D5FA5;text-decoration:underline">Lihat detail transaksi</a> untuk memeriksa status dan rincian akses terbaru.</p>`,
      appUrl: input.appUrl,
      occurredAt: input.paidAt,
    }),
    text: `Halo ${input.name},\n\nPembayaran uji untuk ${input.productName} telah dikonfirmasi.\nNomor pesanan: ${input.orderId}\nNilai transaksi uji: ${amount}\nDikonfirmasi: ${date(input.paidAt, true)}\nAkses: ${access}\n\n${renewal ? "Perpanjangan dimulai setelah masa aktif yang sekarang berakhir.\n" : ""}Buka kelas: ${learning}\nDetail transaksi: ${receipt}\n\nMIDTRANS SANDBOX: transaksi uji, tidak memotong dana nyata. Bukan bukti pembayaran uang nyata.\n\nTaxedco | Tax Education & Consulting`,
  };
}
