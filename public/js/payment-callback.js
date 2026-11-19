const statusMessage = document.getElementById("statusMessage"); 
async function verifyCallbackPayment() { 
const params = new URLSearchParams(window.location.search); 
const reference = params.get("reference"); 
if (!reference) { 
statusMessage.textContent = 
"No payment reference was provided."; 
return; 
} 
try { 
const response = await fetch( 
`http://localhost:5000/api/payments/verify/${encodeURIComponent(refer
ence)}`, 
{ 
method: "GET", 
headers: { 
Authorization: `Bearer ${accessToken}`, 
}, 
credentials: "include", 
} 
); 
const result = await response.json(); 
if (!response.ok || !result.success) { 
throw new Error(result.message || "Payment verification 
failed."); 
} 
statusMessage.textContent = 
"Payment confirmed. Your dashboard balance will be updated."; 
} catch (error) { 
statusMessage.textContent = error.message; 
} 
} 
verifyCallbackPayment();