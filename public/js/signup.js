const signupForm = document.getElementById("signupForm"); 
const signupButton = document.getElementById("signupButton"); 
const message = document.getElementById("message"); 
 
signupForm.addEventListener("submit", async (event) => { 
  event.preventDefault(); 
 
  signupButton.disabled = true; 
  signupButton.textContent = "Creating account..."; 
 
  message.className = "message"; 
  message.textContent = ""; 
 
  const formData = { 
    username: document.getElementById("username").value.trim(), 
    email: document.getElementById("email").value.trim(), 
    password: document.getElementById("password").value, 
  }; 
 
  try { 
    const result = await apiRequest("/auth/register", { 
      method: "POST", 
      body: JSON.stringify(formData), 
    }); 
 
    sessionStorage.setItem( 
      "verificationEmail", 
      formData.email 
    ); 
 
    message.className = "message success"; 
    message.textContent = 
      result.message || "Registration successful. Verify your email."; 
 
setTimeout(() => { 
window.location.href = "/verify-otp.html"; 
}, 1200); 
} catch (error) { 
message.className = "message error"; 
message.textContent = error.message; 
} finally { 
signupButton.disabled = false; 
signupButton.textContent = "Create Account"; 
} 
});