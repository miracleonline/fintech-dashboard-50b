import resend from "../config/email.js";
const sendEmail = async ({ to, subject, html }) => { 
const result = await resend.emails.send({ 
from: "Fintech Dashboard <notifications@your-verified
domain.com>", 
to, 
subject, 
html, 
}); 
if (result.error) { 
throw new Error(result.error.message); 
} 
return result.data; 
}; 
module.exports = sendEmail;