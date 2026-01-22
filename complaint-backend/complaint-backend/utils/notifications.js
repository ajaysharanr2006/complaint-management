const nodemailer = require('nodemailer');

// Email configuration (optional for hackathon)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Send email notification
const sendEmail = async (to, subject, text) => {
  try {
    // Skip email if not configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
      console.log('Email not configured, skipping notification');
      return { success: false, message: 'Email not configured' };
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      text: text
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent to ${to}`);
    return { success: true };
  } catch (error) {
    console.error('Email error:', error.message);
    return { success: false, error: error.message };
  }
};

// Send complaint status update notification
const notifyStatusChange = async (user, complaint, newStatus) => {
  const subject = `Complaint Status Updated - ${complaint.title}`;
  const text = `
Hello ${user.name},

Your complaint "${complaint.title}" has been updated.

New Status: ${newStatus.toUpperCase()}

${newStatus === 'resolved' ? `Resolution Notes: ${complaint.resolutionNotes}` : ''}

Thank you for using our complaint management system.

Best regards,
Public Utility Management Team
  `;

  return await sendEmail(user.email, subject, text);
};

// Send complaint submission confirmation
const notifyComplaintSubmitted = async (user, complaint) => {
  const subject = `Complaint Received - ${complaint.title}`;
  const text = `
Hello ${user.name},

Your complaint has been successfully submitted.

Title: ${complaint.title}
Category: ${complaint.category}
Priority: ${complaint.priority}
Status: ${complaint.status}

We will update you on the progress.

Thank you,
Public Utility Management Team
  `;

  return await sendEmail(user.email, subject, text);
};

// Generic notification function (used by complaints route)
const sendNotification = async (user, complaint, type = 'submitted') => {
  try {
    if (type === 'submitted') {
      return await notifyComplaintSubmitted(user, complaint);
    } else if (type === 'status_change') {
      return await notifyStatusChange(user, complaint, complaint.status);
    }
    
    // If email not configured, just log
    console.log(`📧 Notification: ${type} for complaint ${complaint.title} to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Notification error:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = { 
  sendEmail, 
  notifyStatusChange, 
  notifyComplaintSubmitted,
  sendNotification  // ← Added this export
};