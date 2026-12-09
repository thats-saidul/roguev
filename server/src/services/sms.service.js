// server/src/services/sms.service.js
// Sends text messages. With SMS_PROVIDER=log (default) nothing is sent:
// the message is written to the server log (terminal locally, Vercel > Logs when live).
// To go live, add a Bangladeshi SMS gateway here and set SMS_PROVIDER to its name.
export async function sendSms(phone, message) {
  const provider = process.env.SMS_PROVIDER || "log";

  if (provider === "log") {
    console.log(`[SMS test mode] to ${phone}: ${message}`);
    return;
  }

  throw new Error(`Unknown SMS_PROVIDER: ${provider}`);
}
