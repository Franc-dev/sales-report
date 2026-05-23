import { Resend } from "resend";
import { ReactElement } from "react";
import { renderAsync } from "@react-email/components";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM ?? "Sales App <noreply@example.com>";

export async function sendEmail({
  to,
  subject,
  template,
}: {
  to: string;
  subject: string;
  template: ReactElement;
}) {
  try {
    const html = await renderAsync(template);
    await resend.emails.send({ from: FROM, to, subject, html });
  } catch (err) {
    console.error("[resend] Failed to send email:", err);
  }
}
