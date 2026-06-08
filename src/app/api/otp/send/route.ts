import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || !/\S+@\S+\.\S+/.test(email)) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  // 1. Detect the magic test email
  const isTestAccount = email.trim().toLowerCase() === 'test@gmail.com';

  // 2. Use 123456 for the test account, otherwise generate a real one
  const otp = isTestAccount ? '123456' : generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  // Delete any existing OTPs for this email
  await supabaseAdmin
    .from('otp_verifications')
    .delete()
    .eq('email', email);

  // Store new OTP in Supabase
  const { error } = await supabaseAdmin
    .from('otp_verifications')
    .insert({ email, otp, expires_at: expiresAt.toISOString() });

  if (error) {
    return NextResponse.json({ error: 'Failed to create OTP' }, { status: 500 });
  }

  // 3. MAGIC BYPASS: If it's the test account, skip Resend entirely!
  if (isTestAccount) {
    console.log('Skipping email send for test account. OTP is 123456');
    return NextResponse.json({ success: true, testMode: true });
  }

  // Send real email via Resend for everyone else
  try {
    const { Resend } = await import('resend');
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      return NextResponse.json({ error: 'Email service not configured' }, { status: 500 });
    }
    const resend = new Resend(resendKey);
    await resend.emails.send({
      from: 'Cuemath Talent Team <onboarding@resend.dev>',
      to: email,
      subject: 'Your Cuemath Interview Verification Code',
      html: `<p>Your OTP is <strong>${otp}</strong>. Expires in 10 minutes.</p>`,
    });
  } catch (emailErr) {
    console.error('Email send error:', emailErr);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
