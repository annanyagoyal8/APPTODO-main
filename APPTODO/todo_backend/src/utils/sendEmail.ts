import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

export const sendVerificationEmail = async (to: string, url: string) => {
  await transporter.sendMail({
    from: `"Todo App" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Verify your email',
    html: `<h4>Email Verification</h4><p>Click to verify: <a href="${url}">${url}</a></p>`
  });
};

export const sendStatusUpdateEmail = async (
  to: string,
  employeeName: string,
  taskTitle: string,
  oldStatus: string,
  newStatus: string
) => {
  const mailOptions = {
    from: `"Todo App" <${process.env.EMAIL_USER}>`,
    to,
    subject: `Task Status Updated by ${employeeName}`,
    html: `
      <h3>Task Status Update</h3>
      <p><strong>Employee:</strong> ${employeeName}</p>
      <p><strong>Task:</strong> ${taskTitle}</p>
      <p><strong>Old Status:</strong> ${oldStatus}</p>
      <p><strong>New Status:</strong> ${newStatus}</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};