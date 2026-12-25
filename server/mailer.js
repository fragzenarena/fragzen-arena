import nodemailer from 'nodemailer';

export function buildGmailReceiptHtml(booking) {
  const foodRows =
    booking.foodItems && booking.foodItems.length > 0
      ? booking.foodItems
          .map(
            (item) => `
          <tr>
            <td style="padding:8px 0;color:#d4d4d8;border-bottom:1px solid #27272a;">Meal Choice: ${item.name}</td>
            <td style="padding:8px 0;color:${item.extraPrice > 0 ? '#f4f4f5' : '#22c55e'};text-align:right;border-bottom:1px solid #27272a;">${item.extraPrice > 0 ? `+₹${item.extraPrice}` : 'INCLUDED'}</td>
          </tr>`
          )
          .join('')
      : '';

  const playersList = booking.players
    .map(
      (p, idx) =>
        `<li style="margin:4px 0;color:#e4e4e7;"><strong>P${idx + 1}:</strong> ${p.name} <span style="color:#ff4d00;">(${p.pubgId})</span></li>`
    )
    .join('');

  return `
  <div style="background:#09090b;color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;padding:32px;max-width:640px;margin:0 auto;border:1px solid #27272a;border-radius:16px;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #ff4d00;padding-bottom:16px;margin-bottom:24px;">
      <div>
        <div style="font-size:11px;letter-spacing:3px;color:#00f5d4;font-weight:bold;">FRAGZEN ARENA • BENGALURU</div>
        <h1 style="margin:6px 0 0;font-size:24px;color:#ffffff;">SQUAD SLOT CONFIRMED</h1>
      </div>
      <div style="background:#ff4d00;color:#09090b;padding:8px 14px;border-radius:8px;font-weight:bold;font-size:13px;">
        PAID ₹${booking.totalAmount}
      </div>
    </div>

    <p style="color:#a1a1aa;font-size:14px;line-height:1.6;">
      Operator <strong style="color:#ffffff;">${booking.squadName}</strong>, your PUBG 4-Player Squad slot at <strong style="color:#ffffff;">Fragzen Arena</strong> is locked in. Present your Booking Code at the check-in desk 20 minutes before drop.
    </p>

    <div style="background:#18181b;border:1px solid #27272a;border-radius:12px;padding:18px;margin:20px 0;">
      <div style="font-size:11px;letter-spacing:2px;color:#a1a1aa;">BOOKING CODE</div>
      <div style="font-size:26px;font-weight:bold;color:#ff4d00;letter-spacing:3px;margin:4px 0 12px;">${booking.bookingCode}</div>
      <div style="font-size:13px;color:#d4d4d8;"><strong>Slot:</strong> ${booking.slotLabel}</div>
      <div style="font-size:13px;color:#d4d4d8;margin-top:4px;"><strong>Date:</strong> ${booking.date}</div>
      <div style="font-size:13px;color:#d4d4d8;margin-top:4px;"><strong>Venue:</strong> Fragzen Arena HQ — 3rd & 4th Floor, 39/40, Lady Curzon Rd, off Infantry Road, Tasker Town, Shivaji Nagar, Bengaluru 560001</div>
      <div style="font-size:13px;color:#d4d4d8;margin-top:4px;"><strong>Prize Pool:</strong> 1st Winner ₹10,000 • 2nd Winner ₹5,000</div>
      <div style="font-size:13px;color:#d4d4d8;margin-top:4px;"><strong>Transaction ID:</strong> ${booking.transactionId} (${booking.paymentMethod})</div>
    </div>

    <div style="margin:20px 0;">
      <div style="font-size:12px;letter-spacing:2px;color:#ff4d00;font-weight:bold;margin-bottom:8px;">4-PLAYER SQUAD ROSTER</div>
      <ul style="list-style:none;padding:0;margin:0;background:#18181b;border-radius:10px;padding:14px 18px;border:1px solid #27272a;">
        ${playersList}
      </ul>
    </div>

    <div style="margin:20px 0;">
      <div style="font-size:12px;letter-spacing:2px;color:#f2a900;font-weight:bold;margin-bottom:8px;">PAYMENT BREAKDOWN</div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <tr>
          <td style="padding:8px 0;color:#d4d4d8;border-bottom:1px solid #27272a;">PUBG 4-Player Squad Ticket</td>
          <td style="padding:8px 0;color:#f4f4f5;text-align:right;border-bottom:1px solid #27272a;">₹${booking.squadPrice}</td>
        </tr>
        ${foodRows}
        <tr>
          <td style="padding:12px 0 0;color:#ffffff;font-weight:bold;font-size:15px;">Total Paid</td>
          <td style="padding:12px 0 0;color:#f2a900;font-weight:bold;font-size:16px;text-align:right;">₹${booking.totalAmount}</td>
        </tr>
      </table>
    </div>

    <div style="border-top:1px solid #27272a;padding-top:16px;margin-top:24px;font-size:12px;color:#71717a;text-align:center;">
      Fragzen Arena • Automated Dispatch to ${booking.userEmail}
    </div>
  </div>`;
}

function createGmailTransporter(gmailUser, gmailPass) {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 10000,
  });
}

const emailCircuit = {
  failures: 0,
  openUntil: 0,
};

async function deliverEmail({ to, subject, html }) {
  if (Date.now() < emailCircuit.openUntil) {
    return {
      mode: 'circuit_open',
      sent: false,
      note: 'Email service temporarily cooling down after repeated failures. Try again in 30s.',
    };
  }

  const brevoApiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.GMAIL_USER || 'fragzenarena@gmail.com').trim();

  if (brevoApiKey) {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'api-key': brevoApiKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Fragzen Arena', email: senderEmail },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        emailCircuit.failures += 1;
        if (emailCircuit.failures >= 5) emailCircuit.openUntil = Date.now() + 30000;
        return {
          mode: 'brevo_error',
          sent: false,
          note: `Brevo API error (${response.status}): ${result.message || 'Check BREVO_API_KEY and verified sender'}`,
        };
      }
      emailCircuit.failures = 0;
      return {
        mode: 'brevo_api',
        sent: true,
        messageId: result.messageId,
        note: `Dispatched via Brevo HTTPS to ${to}`,
      };
    } catch (err) {
      emailCircuit.failures += 1;
      if (emailCircuit.failures >= 5) emailCircuit.openUntil = Date.now() + 30000;
      return {
        mode: 'brevo_error',
        sent: false,
        note: `Brevo error: ${err.message}`,
      };
    }
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailPass) {
    return {
      mode: 'preview',
      sent: false,
      note: 'Email not configured. Add BREVO_API_KEY (recommended for Render) or GMAIL_USER & GMAIL_APP_PASSWORD.',
    };
  }

  try {
    const transporter = createGmailTransporter(gmailUser, gmailPass);
    const info = await transporter.sendMail({
      from: `"Fragzen Arena" <${gmailUser}>`,
      to,
      subject,
      html,
    });
    return {
      mode: 'live_smtp',
      sent: true,
      messageId: info.messageId,
      note: `Dispatched live to ${to}`,
    };
  } catch (err) {
    return {
      mode: 'smtp_error',
      sent: false,
      note: `SMTP error: ${err.message}`,
    };
  }
}

export async function sendBookingEmail(booking) {
  const html = buildGmailReceiptHtml(booking);
  const res = await deliverEmail({
    to: booking.userEmail,
    subject: `[CONFIRMED] Fragzen Arena PUBG Squad Pass — ${booking.bookingCode}`,
    html,
  });
  return { ...res, html };
}

export async function sendReminderEmail(booking) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  const mapsUrl =
    'https://www.google.com/maps/search/?api=1&query=39%2F40+Lady+Curzon+Rd+Infantry+Road+Shivaji+Nagar+Bengaluru+560001';

  const html = `
  <div style="background:#050507;color:#f8fafc;font-family:Arial,Helvetica,sans-serif;padding:28px;max-width:600px;margin:0 auto;border:1px solid #ff1e2d;border-radius:14px;">
    <div style="font-size:11px;letter-spacing:3px;color:#ff1e2d;font-weight:bold;">FRAGZEN ARENA • MATCH REMINDER</div>
    <h1 style="margin:8px 0 12px;font-size:22px;color:#ffffff;">GET READY TO DROP, ${booking.squadName}!</h1>
    <p style="color:#cbd5e1;font-size:14px;line-height:1.6;">
      This is your official reminder for the <strong>Fragzen Arena 4-Match Championship</strong>. Please arrive 20 minutes early for check-in.
    </p>
    <div style="background:#11131a;border:1px solid #27272a;border-radius:10px;padding:16px;margin:18px 0;">
      <div style="font-size:13px;color:#f8fafc;margin-bottom:6px;"><strong>Booking Code:</strong> <span style="color:#ff1e2d;">${booking.bookingCode}</span></div>
      <div style="font-size:13px;color:#cbd5e1;margin-bottom:6px;"><strong>Date:</strong> ${booking.date}</div>
      <div style="font-size:13px;color:#cbd5e1;margin-bottom:6px;"><strong>Venue:</strong> 3rd & 4th Floor, 39/40, Lady Curzon Rd, off Infantry Rd, Shivaji Nagar, Bengaluru 560001</div>
      <div style="font-size:13px;color:#22c55e;"><strong>Rule:</strong> Bring your phone only (iPhone or Android — no laptops).</div>
    </div>
    <a href="${mapsUrl}" style="display:inline-block;background:#ff1e2d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:13px;">
      OPEN VENUE IN GOOGLE MAPS
    </a>
  </div>`;

  return deliverEmail({
    to: booking.userEmail,
    subject: `[REMINDER] Fragzen Arena Match Day — ${booking.squadName} (${booking.bookingCode})`,
    html,
  });
}

export async function sendMarketingEmail({ to, subject, headline, bodyText, ctaText, ctaUrl }) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  const html = `
  <div style="background:#050507;color:#f8fafc;font-family:Arial,Helvetica,sans-serif;padding:28px;max-width:600px;margin:0 auto;border:1px solid #ff1e2d;border-radius:14px;">
    <div style="font-size:11px;letter-spacing:3px;color:#ff1e2d;font-weight:bold;">FRAGZEN ARENA • BENGALURU</div>
    <h1 style="margin:8px 0 12px;font-size:22px;color:#ffffff;">${headline}</h1>
    <p style="color:#cbd5e1;font-size:14px;line-height:1.65;white-space:pre-line;">${bodyText}</p>
    ${
      ctaText && ctaUrl
        ? `<div style="margin-top:20px;"><a href="${ctaUrl}" style="display:inline-block;background:#ff1e2d;color:#ffffff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:13px;">${ctaText}</a></div>`
        : ''
    }
    <div style="border-top:1px solid #27272a;padding-top:14px;margin-top:22px;font-size:11px;color:#71717a;">
      Fragzen Arena • 39/40 Lady Curzon Rd, Shivaji Nagar, Bengaluru • Phone-Only Mobile LAN
    </div>
  </div>`;

  return deliverEmail({
    to,
    subject,
    html,
  });
}

export async function sendOtpEmail({ to, code, purpose }) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  const title = purpose === 'reset' ? 'PASSWORD RESET CODE' : 'VERIFY YOUR GMAIL';
  const desc =
    purpose === 'reset'
      ? 'Use the 6-digit code below to reset your Fragzen Arena password:'
      : 'Use the 6-digit verification code below to complete your Fragzen Arena registration:';

  const html = `
  <div style="background:#050507;color:#f8fafc;font-family:Arial,Helvetica,sans-serif;padding:28px;max-width:520px;margin:0 auto;border:1px solid #ff1e2d;border-radius:14px;text-align:center;">
    <div style="font-size:11px;letter-spacing:3px;color:#ff1e2d;font-weight:bold;">FRAGZEN ARENA • SECURITY</div>
    <h1 style="margin:10px 0;font-size:22px;color:#ffffff;">${title}</h1>
    <p style="color:#cbd5e1;font-size:14px;line-height:1.5;">${desc}</p>
    <div style="background:#11131a;border:1px solid #ff1e2d;border-radius:10px;padding:16px;margin:20px auto;max-width:220px;font-size:32px;font-weight:900;letter-spacing:8px;color:#ffffff;">
      ${code}
    </div>
    <p style="color:#94a3b8;font-size:12px;">This code expires in 10 minutes.</p>
  </div>`;

  return deliverEmail({
    to,
    subject: `[${code}] Fragzen Arena ${purpose === 'reset' ? 'Password Reset' : 'Verification Code'}`,
    html,
  });
}
