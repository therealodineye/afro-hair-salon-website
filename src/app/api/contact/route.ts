import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit, getIP } from "@/lib/rate-limit";
import nodemailer from "nodemailer";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(254),
  phone: z.string().max(30).optional(),
  message: z.string().min(10).max(2000),
});

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

export async function POST(req: NextRequest) {
  // Rate limit — 3 contact messages per hour per IP
  const { allowed } = rateLimit(`contact:${getIP(req)}`, 3, 60 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "For mange forespørsler. Prøv igjen om en time." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ugyldig data" },
      { status: 400 }
    );
  }

  const { name, email, phone, message } = parsed.data;

  const ownerEmail = process.env.OWNER_EMAIL;
  const smtpHost = process.env.SMTP_HOST;

  if (smtpHost && ownerEmail) {
    try {
      const transport = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: Number(process.env.SMTP_PORT ?? 587) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });

      await transport.sendMail({
        from: process.env.SMTP_FROM,
        to: ownerEmail,
        replyTo: email,
        subject: `Ny henvendelse fra ${name} – Constance's Hair Art`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#faf8f5;padding:32px;border-radius:12px">
            <h2 style="color:#4a2c11;font-family:Georgia,serif">Ny henvendelse fra nettsiden</h2>
            <div style="background:#fff;border-radius:8px;padding:20px;margin:20px 0;border-left:4px solid #c75b39">
              <p><strong>Navn:</strong> ${esc(name)}</p>
              <p><strong>E-post:</strong> ${esc(email)}</p>
              ${phone ? `<p><strong>Telefon:</strong> ${esc(phone)}</p>` : ""}
              <p><strong>Melding:</strong></p>
              <p style="white-space:pre-wrap">${esc(message)}</p>
            </div>
            <p style="color:#888;font-size:12px;margin-top:32px">
              Svar direkte på denne e-posten for å kontakte avsenderen.
            </p>
          </div>
        `,
      });

      // Auto-reply to sender
      await transport.sendMail({
        from: process.env.SMTP_FROM,
        to: email,
        subject: "Vi har mottatt din henvendelse – Constance's Hair Art",
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#faf8f5;padding:32px;border-radius:12px">
            <h2 style="color:#4a2c11;font-family:Georgia,serif">Hei ${esc(name)}!</h2>
            <p>Takk for din henvendelse. Vi har mottatt meldingen din og svarer deg så snart som mulig.</p>
            <p>Har du det travelt? Du kan også booke tid direkte på nettsiden.</p>
            <p style="color:#888;font-size:12px;margin-top:32px">Constance's Hair Art – Stavanger, Norge</p>
          </div>
        `,
      });
    } catch (err) {
      console.error("Contact email failed:", err);
      // Don't expose email errors to client
    }
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
