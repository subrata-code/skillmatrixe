
const nodemailer = require("nodemailer");

async function sendEmail({ to, subject, html }) {
  const user = process.env.EMAIL_USER?.trim();
  const password = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM?.trim();

  if (!user || !password || !from) {
    throw new Error(
      "EMAIL_USER, EMAIL_PASS, and EMAIL_FROM must be configured."
    );
  }

  const senderMatch = from.match(/<([^<>]+)>/);
  const senderAddress = senderMatch ? senderMatch[1].trim() : from;

  if (senderAddress.toLowerCase() !== user.toLowerCase()) {
    throw new Error(
      "EMAIL_FROM address must match EMAIL_USER when using Gmail SMTP."
    );
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user, pass: password },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 30000,
  });

  return transporter.sendMail({ from, to, subject, html });
}

module.exports = sendEmail;
