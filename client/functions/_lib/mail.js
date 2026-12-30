import { connect } from "cloudflare:sockets";

// שליחת מייל דרך Gmail. דורש את הסודות GMAIL_USER ו-GMAIL_APP_PASSWORD
const HOST = "smtp.gmail.com";
const PORT = 465;
const TIMEOUT_MS = 15000;

const toBase64 = (text) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)));

const encodeHeader = (text) => `=?UTF-8?B?${toBase64(text)}?=`;

export const canSendMail = (env) => Boolean(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);

export const sendMail = async (env, { to, subject, html }) => {
  // כתובת עם רווח או סוגריים יכולה להזריק פקודות לשיחה עם שרת המייל
  if (!/^[^\s<>,;:"\\]+@[^\s<>,;:"\\]+$/.test(to)) throw new Error("Invalid recipient");

  const user = env.GMAIL_USER.trim();
  // Google מציגה את סיסמת האפליקציה עם רווחים
  const password = env.GMAIL_APP_PASSWORD.replace(/\s/g, "");
  const socket = connect({ hostname: HOST, port: PORT }, { secureTransport: "on" });
  const reader = socket.readable.pipeThrough(new TextDecoderStream()).getReader();
  const writer = socket.writable.getWriter();
  let buffer = "";

  const expect = async (code) => {
    // התשובה נגמרת בשורה שבה אחרי הקוד יש רווח ולא מקף
    let end;
    while (!(end = buffer.match(/^\d{3}(?: .*)?\r\n/m))) {
      const { value, done } = await reader.read();
      if (done) throw new Error("SMTP connection closed");
      buffer += value;
    }
    const reply = end[0].trim();
    buffer = buffer.slice(end.index + end[0].length);
    if (!reply.startsWith(code)) throw new Error(`SMTP: ${reply}`);
  };
  const send = async (line, code) => {
    await writer.write(new TextEncoder().encode(`${line}\r\n`));
    await expect(code);
  };

  const message = [
    `From: ${encodeHeader("אפליקציית המתכונים")} <${user}>`,
    `To: <${to}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${crypto.randomUUID()}@${user.split("@")[1]}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    ...toBase64(html).match(/.{1,76}/g),
    ".",
  ].join("\r\n");

  const deliver = async () => {
    await expect("220");
    await send("EHLO recipe-app", "250");
    await send(`AUTH PLAIN ${toBase64(`\0${user}\0${password}`)}`, "235");
    await send(`MAIL FROM:<${user}>`, "250");
    await send(`RCPT TO:<${to}>`, "250");
    await send("DATA", "354");
    await send(message, "250");
  };

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("SMTP timeout")), TIMEOUT_MS);
  });
  try {
    await Promise.race([deliver(), timeout]);
  } finally {
    clearTimeout(timer);
    socket.close().catch(() => {});
  }
};
