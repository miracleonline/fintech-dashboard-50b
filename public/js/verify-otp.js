const verifyForm = document.getElementById("verifyForm");
const emailInput = document.getElementById("email");
const otpInput = document.getElementById("otp");
const verifyButton = document.getElementById("verifyButton");
const resendButton = document.getElementById("resendButton");
const message = document.getElementById("message");

const savedEmail = sessionStorage.getItem("verificationEmail");
if (savedEmail && emailInput) {
  emailInput.value = savedEmail;
}

verifyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  verifyButton.disabled = true;
  verifyButton.textContent = "Verifying...";
  message.className = "message";
  message.textContent = "";

  const email = emailInput.value.trim();
  const otp = otpInput.value.trim();

  try {
    const result = await apiRequest("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });

    if (result.accessToken) {
      setAccessToken(result.accessToken);
    }

    sessionStorage.removeItem("verificationEmail");
    message.className = "message success";
    message.textContent = result.message || "Email verified! Redirecting...";

    setTimeout(() => {
      window.location.href = "/dashboard.html";
    }, 1000);
  } catch (error) {
    message.className = "message error";
    message.textContent = error.message;
  } finally {
    verifyButton.disabled = false;
    verifyButton.textContent = "Verify Email";
  }
});

resendButton.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    message.className = "message error";
    message.textContent = "Please enter your email address first.";
    return;
  }

  resendButton.disabled = true;
  message.className = "message";
  message.textContent = "";

  try {
    const result = await apiRequest("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    message.className = "message success";
    message.textContent = result.message;
  } catch (error) {
    message.className = "message error";
    message.textContent = error.message;
  } finally {
    resendButton.disabled = false;
  }
});
