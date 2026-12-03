import { EmailMessage } from "cloudflare:email";

const enc = new TextEncoder();

export function rfc2047(s) {
  const bytes = enc.encode(String(s || ""));
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return "=?UTF-8?B?" + btoa(bin) + "?=";
}

export function emailRaw(from, to, subject, body) {
  return [
    "From: " + from,
    "To: " + to,
    "Subject: " + rfc2047(subject),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body,
  ].join("\r\n");
}

export const donateEmailRaw = emailRaw;

export async function sendNotifyEmail(env, { from, subject, body }) {
  if (!env.SEND_EMAIL) return;
  const to = String(env.DONATE_NOTIFY || "yerkebulantazabek@gmail.com")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, 200);
  if (!to) return;
  await env.SEND_EMAIL.send(new EmailMessage(from, to, emailRaw(from, to, subject, body)));
}
