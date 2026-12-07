import { newToken } from "./tokens.js";

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

function apiOrigin() {
  const candidates = [
    process.env.PUBLIC_APP_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.APP_ORIGIN,
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const trimmed = candidate.trim().replace(/\/+$/, "");
    if (/^https?:\/\/[^/]+/i.test(trimmed)) return trimmed;
  }
  return "";
}

function smtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function mailFrom() {
  if (process.env.MAIL_FROM) return process.env.MAIL_FROM;
  if (smtpConfigured()) return `VisionQuest <${process.env.SMTP_USER}>`;
  return "VisionQuest <onboarding@resend.dev>";
}

export function resetLink(token, email) {
  const query = `token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;
  return `${apiOrigin()}/reset-password?${query}`;
}

export function mailConfigured() {
  return smtpConfigured() || Boolean(process.env.RESEND_API_KEY);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resetEmail(link) {
  const safe = escapeHtml(link);
  const button = [
    '<a href="' + safe + '" style="display:inline-block;padding:12px 22px;border-radius:999px;',
    'background:#E9B84A;color:#241804;font-weight:600;text-decoration:none">Choose a new password</a>',
  ].join("");
  return {
    subject: "Reset your VisionQuest password",
    text: [
      "Someone asked to reset the password for your VisionQuest account.",
      "",
      "Open this link to choose a new password. It expires in one hour and works once:",
      link,
      "",
      "If this was not you, ignore this email and your password stays the same.",
    ].join("\n"),
    html: [
      '<div style="font:16px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;color:#241804">',
      "<p>Someone asked to reset the password for your VisionQuest account.</p>",
      "<p>" + button + "</p>",
      "<p>This link expires in one hour and works once. If this was not you, ignore this email and your password stays the same.</p>",
      "</div>",
    ].join(""),
  };
}

async function sendViaSmtp({ to, subject, text, html }) {
  const { default: nodemailer } = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({ from: mailFrom(), to, subject, text, html });
  return true;
}

export async function sendResetEmail(email, link) {
  if (!mailConfigured()) {
    console.warn(`Password reset requested for ${email}, but no mail provider is configured.`);
    return false;
  }

  const { subject, text, html } = resetEmail(link);

  if (smtpConfigured()) {
    await sendViaSmtp({ to: email, subject, text, html });
    return true;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from: mailFrom(), to: [email], subject, text, html }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the reset email (${response.status}): ${detail.slice(0, 200)}`);
  }
  return true;
}

export function newResetToken() {
  return newToken(32);
}
