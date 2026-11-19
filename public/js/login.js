const loginForm = document.getElementById("loginForm"); 
const loginButton = document.getElementById("loginButton"); 
const message = document.getElementById("message"); 
 
loginForm.addEventListener("submit", async (event) => { 
  event.preventDefault(); 
 
  loginButton.disabled = true; 
  loginButton.textContent = "Logging in..."; 
 
  message.className = "message"; 
 
  const credentials = { 
    username: document.getElementById("username").value.trim(), 
password: document.getElementById("password").value, 
}; 
try { 
const result = await apiRequest("/auth/login", { 
method: "POST", 
body: JSON.stringify(credentials), 
}); 
const accessToken = result.accessToken; 
if (!accessToken) { 
throw new Error( 
"Login succeeded, but no access token was returned." 
); 
} 
// Keep the access token in JavaScript memory. 
// Do not save it in localStorage or sessionStorage. 
setAccessToken(accessToken); 
// The browser automatically receives the HTTP-only 
// refresh-token cookie from the login response. 
message.className = "message success"; 
message.textContent = "Login successful."; 
setTimeout(() => { 
window.location.href = "/dashboard.html"; 
}, 700); 
} catch (error) { 
message.className = "message error"; 
message.textContent = error.message; 
} finally { 
loginButton.disabled = false; 
loginButton.textContent = "Login"; 
} 
});