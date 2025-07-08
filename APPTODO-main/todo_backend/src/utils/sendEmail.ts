import nodemailer from 'nodemailer';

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
