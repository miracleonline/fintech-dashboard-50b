import { resend } from "../config/resend.js"; 
import nodemailer from "nodemailer"; 

export const sendVerificationEmail = async (email, otp) => { 
const { data, error } = await resend.emails.send({ 
from: process.env.EMAIL_FROM, 
to: [email], 
subject: "Verify your Fintech Dashboard account", 
text: `Your verification code is ${otp}. It expires in 10 
minutes.`, 
html: ` 
<div style="font-family: Arial, sans-serif; max-width: 520px; 
margin: auto; padding: 24px;"> 
<h2>Verify Your Email Address</h2> 
<p>Use the verification code below to complete your 
registration.</p> 
<h1 style="letter-spacing: 8px;">${otp}</h1> 
<p>This code expires in 10 minutes.</p> 
<p>If you did not request this code, ignore this email.</p> 
</div> 
`, 
}); 
if (error) { 
console.error("Resend email error:", error); 
throw new Error("Unable to send verification email"); 
} 
return data; 
};

if ( 
!process.env.SMTP_HOST || 
!process.env.SMTP_USER || 
!process.env.SMTP_PASSWORD 
) { 
throw new Error("Email service environment variables are missing"); 
} 
const transporter = nodemailer.createTransport({ 
host: process.env.SMTP_HOST, 
port: Number(process.env.SMTP_PORT || 587), 
secure: process.env.SMTP_SECURE === "true", 
auth: { 
user: process.env.SMTP_USER, 
pass: process.env.SMTP_PASSWORD, 
}, 
}); 
export const sendEmail = async ({ 
to, 
subject, 
text, 
html, 
}) => { 
if (!to || !subject || (!text && !html)) { 
throw new Error("Invalid email job data"); 
} 
const result = await transporter.sendMail({ 
from: process.env.EMAIL_FROM || process.env.SMTP_USER, 
to, 
subject, 
text, 
html, 
}); 
console.log("Email sent:", result.messageId); 
return result; 
}; 