import nodemailer from 'nodemailer';

export interface OtpEmailResult {
  sentViaSmtp: boolean;
  previewNote?: string;
}

export async function sendOtpEmail(email: string, otp: string, brandName = 'JerseyCraft BD'): Promise<OtpEmailResult> {
  const host = process.env['SMTP_HOST'];
  const port = Number(process.env['SMTP_PORT'] || 587);
  const user = process.env['SMTP_USER'];
  const pass = process.env['SMTP_PASS'];
  const from = process.env['SMTP_FROM'] || user || 'noreply@jerseycraft.bd';

  if (!host || !user || !pass) {
    return {
      sentViaSmtp: false,
      previewNote: 'SMTP কনফিগার না থাকায় প্রিভিউ ভেরিফিকেশন কোড দেখানো হয়েছে। প্রোডাকশনে .env এ SMTP_HOST/USER/PASS সেট করুন।',
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"${brandName}" <${from}>`,
    to: email,
    subject: `${brandName} — আপনার ইমেইল ভেরিফিকেশন কোড (OTP)`,
    text: `আপনার ${brandName} অ্যাকাউন্ট ভেরিফিকেশন কোড হলো: ${otp}\nএই কোডটি ১০ মিনিট কার্যকর থাকবে।`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #0f172a;">${brandName}</h2>
        <p style="margin: 0 0 16px; color: #334155;">আপনার অ্যাকাউন্ট ভেরিফাই করতে নিচের ৬-ডিজিটের OTP কোডটি ব্যবহার করুন:</p>
        <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #065f46; background: #ecfdf5; padding: 16px; text-align: center; border-radius: 8px; margin-bottom: 16px;">
          ${otp}
        </div>
        <p style="margin: 0; font-size: 13px; color: #64748b;">এই কোডটি আগামী ১০ মিনিট কার্যকর থাকবে। আপনি যদি এই অনুরোধ না করে থাকেন, তবে ইমেইলটি উপেক্ষা করুন।</p>
      </div>
    `,
  });

  return { sentViaSmtp: true };
}
