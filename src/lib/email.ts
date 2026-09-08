import nodemailer from "nodemailer";

/** Escape HTML special chars to prevent XSS in email bodies */
function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function formatDate(date: Date) {
  return date.toLocaleString("nb-NO", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Oslo",
  });
}

/** Sent to the client and owner when a new booking is received */
export async function sendBookingEmails(
  clientEmail: string,
  clientName: string,
  clientPhone: string,
  serviceName: string,
  date: Date,
  duration: number
) {
  const transport = createTransport();
  const dateStr = esc(formatDate(date));
  const safeName = esc(clientName);
  const safeService = esc(serviceName);
  const safePhone = esc(clientPhone);
  const safeEmail = esc(clientEmail);

  await transport.sendMail({
    from: process.env.SMTP_FROM,
    to: clientEmail,
    subject: `Booking mottatt – ${serviceName} hos Constance's Hair Art`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#faf8f5;padding:32px;border-radius:12px">
        <h2 style="color:#4a2c11;font-family:Georgia,serif">Hei ${safeName}!</h2>
        <p>Vi har mottatt din bookingforespørsel og vil bekrefte snart.</p>
        <div style="background:#fff;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #c75b39">
          <p><strong>Tjeneste:</strong> ${safeService}</p>
          <p><strong>Tid:</strong> ${dateStr}</p>
          <p><strong>Varighet:</strong> ca. ${duration} minutter</p>
        </div>
        <p>Kontakt oss om du trenger å avlyse eller endre timen.</p>
        <p style="color:#888;font-size:12px;margin-top:32px">Constance's Hair Art – Stavanger, Norge</p>
      </div>
    `,
  });

  await transport.sendMail({
    from: process.env.SMTP_FROM,
    to: process.env.OWNER_EMAIL,
    replyTo: clientEmail,
    subject: `Ny bookingforespørsel: ${clientName} – ${serviceName}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto">
        <h2>Ny booking!</h2>
        <p><strong>Kunde:</strong> ${safeName}</p>
        <p><strong>E-post:</strong> ${safeEmail}</p>
        <p><strong>Telefon:</strong> ${safePhone}</p>
        <p><strong>Tjeneste:</strong> ${safeService}</p>
        <p><strong>Tid:</strong> ${dateStr}</p>
        <p><strong>Varighet:</strong> ${duration} min</p>
      </div>
    `,
  });
}

/** Sent to the client when admin confirms or cancels their booking */
export async function sendStatusEmail(
  clientEmail: string,
  clientName: string,
  serviceName: string,
  date: Date,
  newStatus: "CONFIRMED" | "CANCELLED"
) {
  const transport = createTransport();
  const dateStr = esc(formatDate(date));
  const safeName = esc(clientName);
  const safeService = esc(serviceName);

  const isConfirmed = newStatus === "CONFIRMED";
  const subject = isConfirmed
    ? `Timen din er bekreftet – ${serviceName}`
    : `Timen din er avlyst – ${serviceName}`;

  const body = isConfirmed
    ? `<p>Vi er glade for å bekrefte timen din!</p>
       <div style="background:#fff;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #1a3b2b">
         <p><strong>Tjeneste:</strong> ${safeService}</p>
         <p><strong>Tid:</strong> ${dateStr}</p>
       </div>
       <p>Vi gleder oss til å se deg. Kontakt oss om du må avlyse.</p>`
    : `<p>Vi beklager, men timen din er dessverre avlyst.</p>
       <div style="background:#fff;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #c75b39">
         <p><strong>Tjeneste:</strong> ${safeService}</p>
         <p><strong>Tid:</strong> ${dateStr}</p>
       </div>
       <p>Ta gjerne kontakt for å finne en ny tid.</p>`;

  await transport.sendMail({
    from: process.env.SMTP_FROM,
    to: clientEmail,
    subject,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#faf8f5;padding:32px;border-radius:12px">
        <h2 style="color:#4a2c11;font-family:Georgia,serif">Hei ${safeName}!</h2>
        ${body}
        <p style="color:#888;font-size:12px;margin-top:32px">Constance's Hair Art – Stavanger, Norge</p>
      </div>
    `,
  });
}
