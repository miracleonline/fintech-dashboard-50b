const transactionForm = 
  document.getElementById("transactionForm"); 
 
const transactionButton = 
  document.getElementById("transactionButton"); 
 
const message = 
  document.getElementById("message"); 
 
async function initializeTransactionPage() { 
  const authenticated = await requireAuthentication(); 
 
  if (!authenticated) return; 
 
  transactionForm.addEventListener("submit", async (event) => { 
    event.preventDefault(); 
 
    transactionButton.disabled = true; 
    transactionButton.textContent = "Processing..."; 
 
    message.className = "message"; 
    message.textContent = ""; 
 
    const payload = { 
      type: document.getElementById("type").value, 
      amount: Number(document.getElementById("amount").value), 
      description: document 
        .getElementById("description") 
        .value.trim(), 
    }; 
 
    try { 
      const result = await apiRequest("/transactions", { 
        method: "POST", 
        body: JSON.stringify(payload), 
      }); 
 
      message.className = "message success"; 
 
      message.textContent = 
        result.message || "Transaction completed successfully."; 
transactionForm.reset(); 
// Allow the user to see the success message before 
// returning to the dashboard. 
setTimeout(() => { 
window.location.href = "/dashboard.html"; 
}, 1500); 
} catch (error) { 
message.className = "message error"; 
message.textContent = error.message; 
if (error.status === 401) { 
await logout(); 
} 
} finally { 
transactionButton.disabled = false; 
transactionButton.textContent = "Submit Transaction"; 
} 
}); 
} 
initializeTransactionPage();