const nodemailer = require("nodemailer");

const DEFAULT_TIMEOUT_MS = 20000;

function resolveGoogleScriptUrl() {
  const explicitUrl = process.env.GOOGLE_SCRIPT_URL?.trim();
  const deploymentId = process.env.GOOGLE_SCRIPT_DEPLOYMENT_ID?.trim();

  if (explicitUrl) {
    let parsedUrl;
    try {
      parsedUrl = new URL(explicitUrl);
    } catch {
      throw new Error(
        "GOOGLE_SCRIPT_URL must be a valid https://script.google.com/macros/s/.../exec URL."
      );
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error(
        "GOOGLE_SCRIPT_URL must use http or https."
      );
    }

    return parsedUrl.toString();
  }

  if (deploymentId) {
    return `https://script.google.com/macros/s/${encodeURIComponent(
      deploymentId
    )}/exec`;
  }

  return "";
}

async function sendViaGoogleScript({ scriptUrl, to, subject, html }) {
  const payload = {
    to,
    subject,
    html,
  };

  const from = process.env.EMAIL_FROM?.trim();
  if (from) {
    payload.from = from;
  }

  const secret = process.env.GOOGLE_SCRIPT_SECRET?.trim();
  if (secret) {
    payload.secret = secret;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(scriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Google Apps Script email request timed out.");
    }
    throw new Error(
      `Failed to reach Google Apps Script Web App: ${error?.message || "Unknown network error"}`
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const rawBody = await response.text();

  if (/^\s*</.test(rawBody)) {
    throw new Error(
      `Google Apps Script returned HTML (HTTP ${response.status}) instead of JSON. Check GOOGLE_SCRIPT_URL / GOOGLE_SCRIPT_DEPLOYMENT_ID, ensure doPost(e) is deployed, and set "Who has access" to "Anyone".`
    );
  }

  let parsed = null;
  if (rawBody.trim()) {
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      if (!response.ok) {
        throw new Error(
          `Google Apps Script failed (HTTP ${response.status}): ${rawBody.slice(0, 200)}`
        );
      }
    }
  }

  if (!response.ok) {
    const detail =
      parsed?.error ||
      parsed?.message ||
      rawBody.slice(0, 200) ||
      `HTTP ${response.status}`;
    throw new Error(`Google Apps Script failed (HTTP ${response.status}): ${detail}`);
  }

  if (
    parsed &&
    (parsed.success === false || parsed.ok === false || parsed.error)
  ) {
    throw new Error(
      parsed.error ||
        parsed.message ||
        "Google Apps Script reported an email delivery failure."
    );
  }

  return parsed || { success: true, rawBody };
}

async function sendViaSmtp({ to, subject, html }) {
  const user = process.env.EMAIL_USER?.trim();
  const password = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM?.trim();

  if (!user || !password || !from) {
    throw new Error(
      "Email service is not configured. Set GOOGLE_SCRIPT_URL or GOOGLE_SCRIPT_DEPLOYMENT_ID (or EMAIL_USER, EMAIL_PASS, and EMAIL_FROM for local SMTP)."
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
    connectionTimeout: DEFAULT_TIMEOUT_MS,
    greetingTimeout: DEFAULT_TIMEOUT_MS,
    socketTimeout: 30000,
  });

  return transporter.sendMail({ from, to, subject, html });
}

async function sendEmail({ to, subject, html }) {
  if (!to || !subject || !html) {
    throw new Error("Recipient, subject, and html are required to send email.");
  }

  const scriptUrl = resolveGoogleScriptUrl();
  if (scriptUrl) {
    return sendViaGoogleScript({ scriptUrl, to, subject, html });
  }

  return sendViaSmtp({ to, subject, html });
}

sendEmail.resolveGoogleScriptUrl = resolveGoogleScriptUrl;

module.exports = sendEmail;
