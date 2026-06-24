import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: process.env.SMTP_USER
    ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    : undefined,
});

interface EmailParams {
  to: string;
  subject: string;
  body: string;
  userName?: string;
}

export async function sendEmail(params: EmailParams): Promise<void> {
  const { to, subject, body, userName } = params;

  // If no SMTP is configured, log to console (dev mode)
  if (!process.env.SMTP_HOST) {
    console.log(`[EMAIL] To: ${to} | Subject: ${subject} | Body: ${body}`);
    return;
  }

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px; border-radius: 12px 12px 0 0; color: white;">
        <h2 style="margin: 0;">Mystery Rooms</h2>
      </div>
      <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        ${userName ? `<p>Hi ${userName},</p>` : ''}
        <p>${body}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="color: #6b7280; font-size: 12px;">This is an automated message from Mystery Rooms FSM Platform.</p>
      </div>
    </body>
    </html>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"Mystery Rooms" <noreply@mysteryrooms.com>',
    to,
    subject,
    html: htmlBody,
    text: body,
  });
}
