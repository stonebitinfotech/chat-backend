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
      from: `"${process.env.EMAIL_FROM_NAME || 'LiveChat'}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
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
    subject: 'Welcome to LiveChat!',
    html: `<h1>Welcome, ${name}!</h1><p>Your account is ready. Start chatting with your visitors today.</p>`,
    text: `Welcome, ${name}! Your account is ready.`,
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
    subject: `You've been invited to join ${companyName} on LiveChat`,
    html: `<h1>Agent Invitation</h1><p>Hi ${name}, you've been added to ${companyName}. Login with:<br>Email: ${email}<br>Password: ${tempPassword}<br>Please change your password after first login.</p>`,
    text: `Hi ${name}, you've been added to ${companyName}. Email: ${email}, Password: ${tempPassword}`,
  });

exports.sendNewChatEmail = (email, name, visitorName) =>
  sendEmail({
    to: email,
    subject: 'New Chat Started',
    html: `<h1>New Chat</h1><p>Hi ${name}, ${visitorName || 'A visitor'} has started a chat.</p>`,
    text: `Hi ${name}, a new chat has started.`,
  });

exports.sendChatAssignedEmail = (email, name, visitorName) =>
  sendEmail({
    to: email,
    subject: 'Chat Assigned to You',
    html: `<h1>Chat Assigned</h1><p>Hi ${name}, a chat with ${visitorName || 'a visitor'} has been assigned to you.</p>`,
    text: `Hi ${name}, a chat has been assigned to you.`,
  });

exports.sendTicketCreatedEmail = (email, name, ticketNumber, subject) =>
  sendEmail({
    to: email,
    subject: `Ticket #${ticketNumber} Created`,
    html: `<h1>Support Ticket Created</h1><p>Hi ${name}, your ticket #${ticketNumber} "<em>${subject}</em>" has been received. We'll get back to you soon.</p>`,
    text: `Hi ${name}, your ticket #${ticketNumber} has been created.`,
  });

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
