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

  const isTestAccount = email.trim().toLowerCase() === 'test@gmail.com';
  const otp = isTestAccount ? '123456' : generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // Delete any existing OTPs for this email
  const { error: deleteError } = await supabaseAdmin
    .from('otp_verifications')
    .delete()
    .eq('email', email);

  if (deleteError) {
    console.error('DELETE ERROR:', JSON.stringify(deleteError));
    return NextResponse.json({ error: 'DB delete failed: ' + deleteError.message }, { status: 500 });
  }

  // Insert new OTP
  const { error: insertError } = await supabaseAdmin
    .from('otp_verifications')
    .insert({ email, otp, expires_at: expiresAt.toISOString() });

  if (insertError) {
    console.error('INSERT ERROR:', JSON.stringify(insertError));
    return NextResponse.json({ error: 'DB insert failed: ' + insertError.message }, { status: 500 });
  }

  // Test bypass - skip email sending
  if (isTestAccount) {
    console.log('Test account — OTP is 123456');
    return NextResponse.json({ success: true, testMode: true });
  }

  // Real email via Resend
  try {
    const { Resend } = await import('resend');
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      return NextResponse.json({ error: 'Email service not configured' }, { status: 500 });
    }
    const resend = new Resend(resendKey);
    await resend.emails.send({
      from: 'Anaya Talent Team <onboarding@resend.dev>',
      to: email,
      subject: 'Your Interview Verification Code',
      html: `<p>Your OTP is <strong>${otp}</strong>. Expires in 10 minutes.</p>`,
    });
  } catch (emailErr) {
    console.error('Email send error:', emailErr);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
