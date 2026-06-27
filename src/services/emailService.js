const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || 587),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_email@gmail.com') {
    console.log(`[EMAIL] To: ${to} | Subject: ${subject}`);
    return;
  }
  try {
    await getTransporter().sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || 'SBIT - Live Chat'}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error(`Email send failed to ${to}:`, err.message);
  }
};

exports.sendWelcomeEmail = (email, name) =>
  sendEmail({
    to: email,
    subject: 'Welcome to SBIT - Live Chat!',
    html: `<h1>Welcome, ${name}!</h1><p>Your SBIT - Live Chat account is ready. Start chatting with your visitors today.</p>`,
    text: `Welcome to SBIT - Live Chat, ${name}! Your account is ready.`,
  });

exports.sendPasswordResetEmail = (email, name, resetURL) =>
  sendEmail({
    to: email,
    subject: 'Password Reset Request',
    html: `<h1>Password Reset</h1><p>Hi ${name}, click <a href="${resetURL}">here</a> to reset your password. This link expires in 1 hour.</p>`,
    text: `Hi ${name}, reset your password at: ${resetURL}`,
  });

exports.sendAgentInviteEmail = (email, name, companyName, tempPassword) =>
  sendEmail({
    to: email,
    subject: `You've been invited to join ${companyName} on SBIT - Live Chat`,
    html: `<h1>Agent Invitation</h1><p>Hi ${name}, you've been added to ${companyName}. Login with:<br>Email: ${email}<br>Password: ${tempPassword}<br>Please change your password after first login.</p>`,
    text: `Hi ${name}, you've been added to ${companyName}. Email: ${email}, Password: ${tempPassword}`,
  });

exports.sendNewChatEmail = (email, adminName, visitor, firstMessage, companyName) => {
  const vName = visitor?.name || 'Anonymous';
  const vEmail = visitor?.email || null;
  const vPage = visitor?.currentPage || null;
  const preview = firstMessage || 'No message';
  const now = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

    <div style="background:#ea4e00;padding:28px 32px;">
      <p style="margin:0;font-size:13px;font-weight:600;color:#fff;letter-spacing:.04em;text-transform:uppercase;">${companyName || 'SBIT - Live Chat'}</p>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#fff;">New chat started</h1>
    </div>

    <div style="padding:32px;">
      <p style="margin:0 0 24px;font-size:14px;color:#6b7280;">Hi <strong>${adminName}</strong>, a visitor just started a new chat on your website.</p>

      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#9ca3af;width:120px;">Visitor</td>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1a1a2e;font-weight:500;">${vName}</td>
        </tr>
        ${vEmail ? `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#9ca3af;">Email</td>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1a1a2e;">${vEmail}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#9ca3af;">Time</td>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1a1a2e;">${now}</td>
        </tr>
        ${vPage ? `<tr>
          <td style="padding:10px 0;font-size:13px;color:#9ca3af;vertical-align:top;">Page</td>
          <td style="padding:10px 0;font-size:13px;color:#1a1a2e;word-break:break-all;">${vPage}</td>
        </tr>` : ''}
      </table>

      <div style="background:#f9fafb;border-left:3px solid #ea4e00;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:28px;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:.05em;">First message</p>
        <p style="margin:0;font-size:14px;color:#1a1a2e;line-height:1.6;">${preview}</p>
      </div>

      <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.6;">Log in to your dashboard to respond to this chat.</p>
    </div>

    <div style="padding:20px 32px;border-top:1px solid #f3f4f6;background:#f9fafb;">
      <p style="margin:0;font-size:12px;color:#9ca3af;">This notification was sent by <strong>${companyName || 'SBIT - Live Chat'}</strong>. You are receiving this because you are the account admin.</p>
    </div>
  </div>
</body>
</html>`;

  return sendEmail({
    to: email,
    subject: `New chat from ${vName} — ${companyName || 'SBIT - Live Chat'}`,
    html,
    text: `Hi ${adminName},\n\nA new chat has started.\n\nVisitor: ${vName}${vEmail ? '\nEmail: ' + vEmail : ''}\nTime: ${now}${vPage ? '\nPage: ' + vPage : ''}\n\nFirst message:\n${preview}\n\nLog in to your dashboard to respond.`,
  });
};

exports.sendNewMessageEmail = (email, adminName, visitor, messageContent, companyName) => {
  const vName = visitor?.name || 'Anonymous';
  const vEmail = visitor?.email || null;
  const preview = messageContent || 'Attachment';
  const now = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

    <div style="background:#ea4e00;padding:28px 32px;">
      <p style="margin:0;font-size:13px;font-weight:600;color:#fff;letter-spacing:.04em;text-transform:uppercase;">${companyName || 'SBIT - Live Chat'}</p>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#fff;">New message from visitor</h1>
    </div>

    <div style="padding:32px;">
      <p style="margin:0 0 24px;font-size:14px;color:#6b7280;">Hi <strong>${adminName}</strong>, you have a new message in an ongoing chat.</p>

      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#9ca3af;width:120px;">Visitor</td>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1a1a2e;font-weight:500;">${vName}</td>
        </tr>
        ${vEmail ? `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#9ca3af;">Email</td>
          <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1a1a2e;">${vEmail}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:10px 0;font-size:13px;color:#9ca3af;">Time</td>
          <td style="padding:10px 0;font-size:13px;color:#1a1a2e;">${now}</td>
        </tr>
      </table>

      <div style="background:#f9fafb;border-left:3px solid #ea4e00;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:28px;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:.05em;">Message</p>
        <p style="margin:0;font-size:14px;color:#1a1a2e;line-height:1.6;">${preview}</p>
      </div>

      <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.6;">Log in to your dashboard to respond to this chat.</p>
    </div>

    <div style="padding:20px 32px;border-top:1px solid #f3f4f6;background:#f9fafb;">
      <p style="margin:0;font-size:12px;color:#9ca3af;">This notification was sent by <strong>${companyName || 'SBIT - Live Chat'}</strong>. You are receiving this because you are the account admin.</p>
    </div>
  </div>
</body>
</html>`;

  return sendEmail({
    to: email,
    subject: `New message from ${vName} — ${companyName || 'SBIT - Live Chat'}`,
    html,
    text: `Hi ${adminName},\n\nNew message from ${vName}${vEmail ? ' (' + vEmail + ')' : ''}:\n\n${preview}\n\nTime: ${now}\n\nLog in to your dashboard to respond.`,
  });
};

exports.sendChatAssignedEmail = (email, name, visitorName) =>
  sendEmail({
    to: email,
    subject: 'Chat Assigned to You',
    html: `<h1>Chat Assigned</h1><p>Hi ${name}, a chat with ${visitorName || 'a visitor'} has been assigned to you.</p>`,
    text: `Hi ${name}, a chat has been assigned to you.`,
  });

exports.sendTicketCreatedEmail = (email, name, ticketNumber, subject, companyName, portalUrl) => {
  const portalBtn = portalUrl ? `<div style="margin-top:24px;"><a href="${portalUrl}" style="display:inline-block;background:#ea4e00;color:#fff;text-decoration:none;padding:11px 24px;border-radius:8px;font-size:13px;font-weight:600;">View Your Ticket</a></div>` : '';
  const portalText = portalUrl ? `\n\nTrack your ticket: ${portalUrl}` : '';
  return sendEmail({
    to: email,
    subject: `Ticket #${ticketNumber} Created — ${companyName || 'Support'}`,
    html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
<div style="max-width:520px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
  <div style="background:#ea4e00;padding:24px 32px;"><p style="margin:0;font-size:13px;color:#fff;font-weight:600;">${companyName || 'Support'}</p><h1 style="margin:4px 0 0;font-size:20px;color:#fff;font-weight:600;">Ticket #${ticketNumber} Created</h1></div>
  <div style="padding:28px 32px;">
    <p style="margin:0 0 16px;font-size:14px;color:#374151;">Hi <strong>${name}</strong>, your support ticket has been received.</p>
    <div style="background:#f9fafb;border-left:3px solid #ea4e00;padding:12px 16px;border-radius:0 8px 8px 0;margin-bottom:16px;">
      <p style="margin:0 0 4px;font-size:11px;color:#9ca3af;font-weight:600;text-transform:uppercase;">Subject</p>
      <p style="margin:0;font-size:14px;color:#1a1a2e;">${subject}</p>
    </div>
    <p style="margin:0;font-size:13px;color:#6b7280;">We'll review your ticket and get back to you shortly.${portalUrl ? ' You can track your ticket status from the portal.' : ''}</p>
    ${portalBtn}
  </div>
</div></body></html>`,
    text: `Hi ${name}, your ticket #${ticketNumber} "${subject}" has been created. We'll get back to you soon.${portalText}`,
  });
};

exports.sendTicketUpdatedEmail = (email, name, ticketNumber, status) =>
  sendEmail({
    to: email,
    subject: `Ticket #${ticketNumber} Updated`,
    html: `<h1>Ticket Updated</h1><p>Hi ${name}, ticket #${ticketNumber} status is now <strong>${status}</strong>.</p>`,
    text: `Hi ${name}, ticket #${ticketNumber} status: ${status}`,
  });

exports.sendTicketReplyEmail = (email, name, ticketNumber, reply) =>
  sendEmail({
    to: email,
    subject: `New Reply on Ticket #${ticketNumber}`,
    html: `<h1>New Reply</h1><p>Hi ${name}, you have a new reply on ticket #${ticketNumber}:</p><blockquote>${reply}</blockquote>`,
    text: `Hi ${name}, new reply on #${ticketNumber}: ${reply}`,
  });

exports.sendCustomerWelcomeEmail = (email, name, password, companyName, companyId) => {
  const portalUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/portal/${companyId}`;
  return sendEmail({
    to: email,
    subject: `Your ${companyName || 'Support'} portal account is ready`,
    html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
<div style="max-width:520px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
  <div style="background:#ea4e00;padding:28px 32px;">
    <p style="margin:0;font-size:13px;font-weight:600;color:#fff;text-transform:uppercase;letter-spacing:.04em;">${companyName || 'Support Portal'}</p>
    <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#fff;">Your account is ready</h1>
  </div>
  <div style="padding:32px;">
    <p style="margin:0 0 20px;font-size:14px;color:#374151;">Hi <strong>${name}</strong>, your support portal account has been created.</p>
    <div style="background:#f9fafb;border-radius:8px;padding:20px;margin-bottom:24px;">
      <p style="margin:0 0 8px;font-size:12px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Your login details</p>
      <p style="margin:0 0 6px;font-size:14px;color:#374151;"><strong>Email:</strong> ${email}</p>
      <p style="margin:0;font-size:14px;color:#374151;"><strong>Password:</strong> <span style="font-family:monospace;background:#e5e7eb;padding:2px 8px;border-radius:4px;font-size:15px;">${password}</span></p>
    </div>
    <p style="margin:0 0 24px;font-size:13px;color:#6b7280;">Use the password above to log in. You can view and manage your support tickets from the portal.</p>
    <a href="${portalUrl}" style="display:inline-block;background:#ea4e00;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;">Go to Support Portal</a>
  </div>
  <div style="padding:20px 32px;border-top:1px solid #f3f4f6;background:#f9fafb;">
    <p style="margin:0;font-size:12px;color:#9ca3af;">If you did not request this account, please ignore this email.</p>
  </div>
</div></body></html>`,
    text: `Hi ${name},\n\nYour support portal account is ready.\n\nEmail: ${email}\nPassword: ${password}\n\nLogin at: ${portalUrl}`,
  });
};

exports.sendCustomerForgotPasswordEmail = (email, name, newPassword, companyName, companyId) => {
  const portalUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/portal/${companyId}`;
  return sendEmail({
    to: email,
    subject: `Your new password — ${companyName || 'Support Portal'}`,
    html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
<div style="max-width:520px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
  <div style="background:#ea4e00;padding:28px 32px;">
    <p style="margin:0;font-size:13px;font-weight:600;color:#fff;text-transform:uppercase;letter-spacing:.04em;">${companyName || 'Support Portal'}</p>
    <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#fff;">Password Reset</h1>
  </div>
  <div style="padding:32px;">
    <p style="margin:0 0 20px;font-size:14px;color:#374151;">Hi <strong>${name}</strong>, a new password has been generated for your account.</p>
    <div style="background:#f9fafb;border-radius:8px;padding:20px;margin-bottom:24px;">
      <p style="margin:0 0 8px;font-size:12px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Your new password</p>
      <p style="margin:0;font-size:14px;color:#374151;"><span style="font-family:monospace;background:#e5e7eb;padding:2px 8px;border-radius:4px;font-size:15px;">${newPassword}</span></p>
    </div>
    <a href="${portalUrl}" style="display:inline-block;background:#ea4e00;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;">Log in to Portal</a>
  </div>
  <div style="padding:20px 32px;border-top:1px solid #f3f4f6;background:#f9fafb;">
    <p style="margin:0;font-size:12px;color:#9ca3af;">If you did not request a password reset, please ignore this email.</p>
  </div>
</div></body></html>`,
    text: `Hi ${name},\n\nYour new password: ${newPassword}\n\nLogin at: ${portalUrl}`,
  });
};

exports.sendCustomerTicketReplyEmail = (email, name, ticketNumber, replyContent, companyName, companyId, ticketId) => {
  const ticketUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/portal/${companyId}/tickets/${ticketId}`;
  return sendEmail({
    to: email,
    subject: `Re: Ticket #${ticketNumber} — ${companyName || 'Support'}`,
    html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Poppins',Arial,sans-serif;">
<div style="max-width:520px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
  <div style="background:#ea4e00;padding:28px 32px;">
    <p style="margin:0;font-size:13px;font-weight:600;color:#fff;text-transform:uppercase;letter-spacing:.04em;">${companyName || 'Support'}</p>
    <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#fff;">New reply on your ticket</h1>
  </div>
  <div style="padding:32px;">
    <p style="margin:0 0 8px;font-size:13px;color:#9ca3af;">Ticket #${ticketNumber}</p>
    <p style="margin:0 0 20px;font-size:14px;color:#374151;">Hi <strong>${name}</strong>, the support team has replied to your ticket.</p>
    <div style="background:#f9fafb;border-left:3px solid #ea4e00;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:24px;">
      <p style="margin:0;font-size:14px;color:#1a1a2e;line-height:1.6;">${replyContent}</p>
    </div>
    <a href="${ticketUrl}" style="display:inline-block;background:#ea4e00;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;">View Ticket</a>
  </div>
</div></body></html>`,
    text: `Hi ${name},\n\nNew reply on ticket #${ticketNumber}:\n\n${replyContent}\n\nView ticket: ${ticketUrl}`,
  });
};

exports.sendChatTranscriptEmail = (email, name, ticketNumber, messages, companyName, portalUrl) => {
  const formatTime = (d) => {
    try {
      return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch { return ''; }
  };

  const transcriptLines = (messages || [])
    .map(m => {
      const time = formatTime(m.createdAt);
      let senderLabel;
      if (!m.sender || m.sender.type === 'system') {
        senderLabel = 'System';
      } else if (m.sender.type === 'visitor') {
        senderLabel = name || 'Visitor';
      } else {
        senderLabel = `${m.sender.name || 'Support'} (Support)`;
      }
      const content = m.content || (m.type === 'image' ? '[Image]' : m.type === 'audio' ? '[Voice message]' : '[Attachment]');
      return `<p style="margin:0 0 8px;font-size:14px;color:#1a1a1a;line-height:1.5;">${time} ${senderLabel}: ${content}</p>`;
    }).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#ffffff;font-family:'Poppins',Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:40px 24px;color:#1a1a1a;">

    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">Hi <strong>${name}</strong>,</p>

    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1a1a1a;">
      Thank you for contacting ${companyName || 'us'} today. Your chat has been logged and can be referenced by the ticket number <strong>${ticketNumber}</strong>.
    </p>

    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#1a1a1a;">
      To add further comments, just reply to this email and you'll hear from us soon!
    </p>
    ${portalUrl ? `<p style="margin:0 0 32px;"><a href="${portalUrl}" style="display:inline-block;background:#ea4e00;color:#fff;text-decoration:none;padding:11px 24px;border-radius:8px;font-size:13px;font-weight:600;">Track Your Ticket in Portal</a></p>` : ''}

    <p style="margin:0 0 32px;font-size:15px;color:#1a1a1a;">${companyName || 'Support'}</p>

    <hr style="border:none;border-top:1px solid #e5e5e5;margin:0 0 24px;">

    <p style="margin:0 0 20px;font-size:14px;color:#555555;">Full chat transcript below. All timestamps in UTC timezone.</p>

    ${transcriptLines || '<p style="margin:0;font-size:14px;color:#888;">No messages in this conversation.</p>'}

  </div>
</body>
</html>`;

  const textLines = (messages || [])
    .map(m => {
      const time = formatTime(m.createdAt);
      const sender = !m.sender || m.sender.type === 'system' ? 'System' : m.sender.type === 'visitor' ? (name || 'Visitor') : `${m.sender.name || 'Support'} (Support)`;
      return `${time} ${sender}: ${m.content || '[Attachment]'}`;
    });

  return sendEmail({
    to: email,
    subject: `${companyName || 'Support'} Chat Logged`,
    html,
    text: `Hi ${name},\n\nThank you for contacting ${companyName || 'us'} today. Your chat has been logged and can be referenced by the ticket number ${ticketNumber}.\n\nTo add further comments, just reply to this email.\n\n${companyName || 'Support'}\n\n---\n\nFull chat transcript below. All timestamps in UTC timezone.\n\n${textLines.join('\n')}`,
  });
};
