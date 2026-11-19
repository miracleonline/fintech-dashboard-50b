import { resend } from "../config/resend.js"; 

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