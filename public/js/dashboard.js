const welcomeMessage = document.getElementById("welcomeMessage");
const balanceElement = document.getElementById("balance");
const transactionList = document.getElementById("transactionList");
const transactionMessage = document.getElementById("transactionMessage");
const logoutButton = document.getElementById("logoutButton");

const currencyFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
});

function formatMoney(amount) {
  return currencyFormatter.format(Number(amount || 0));
}

async function loadDashboard() {
  try {
    const result = await apiRequest("/dashboard");
    const dashboard = result.data ?? result;
    const user = dashboard.user ?? dashboard;

    const profileImage = document.getElementById("profileImage");
    if (profileImage) {
      profileImage.src =
        dashboard.profileImage ||
        user.profileImage ||
        "/images/default-avatar.png";
    }

    balanceElement.textContent = formatMoney(
      dashboard.balance ?? user.balance
    );

    const verificationStatus = document.getElementById("verificationStatus");
    if (verificationStatus) {
      const statusLabels = {
        not_submitted: "Not submitted",
        pending_review: "Pending review",
        approved: "Approved",
        rejected: "Rejected",
      };
      const rawStatus =
        dashboard.verificationStatus ||
        user.verificationVideo?.status ||
        "not_submitted";
      verificationStatus.textContent =
        statusLabels[rawStatus] || "Not submitted";
    }

    welcomeMessage.textContent = `Welcome, ${
      user.name || user.fullName || user.username || "User"
    }`;
  } catch (error) {
    balanceElement.textContent = "Unavailable";
    welcomeMessage.textContent = error.message;

    if (error.status === 401) {
      await logout();
    }
  }
}

async function loadTransactions() {
  try {
    const result = await apiRequest("/dashboard/transactions");
    const data = result.data ?? result;
    const transactions = data.transactions ?? [];

    transactionList.replaceChildren();

    if (transactions.length === 0) {
      transactionMessage.textContent = "No transactions available yet.";
      return;
    }

    transactionMessage.textContent = "";

    transactions.forEach((transaction) => {
      const item = document.createElement("div");
      item.className = "transaction-item";

      const details = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = transaction.description || "Transaction";

      const date = document.createElement("p");
      date.textContent = transaction.createdAt
        ? new Date(transaction.createdAt).toLocaleString()
        : "";

      details.append(title, date);

      const amount = document.createElement("strong");
      amount.className = transaction.type;
      const sign = transaction.type === "credit" ? "+" : "-";
      amount.textContent = `${sign}${formatMoney(transaction.amount)}`;

      item.append(details, amount);
      transactionList.appendChild(item);
    });
  } catch (error) {
    transactionMessage.textContent = error.message;
    if (error.status === 401) {
      await logout();
    }
  }
}

logoutButton.addEventListener("click", async () => {
  await logout();
});

async function initializeDashboard() {
  const authenticated = await requireAuthentication();
  if (!authenticated) return;

  await Promise.all([loadDashboard(), loadTransactions()]);
}

initializeDashboard();

const depositForm = document.getElementById("depositForm");
const paymentMessage = document.getElementById("paymentMessage");

if (depositForm) {
  depositForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const amount = Number(document.getElementById("amount").value);

    try {
      paymentMessage.textContent = "Initializing payment...";

      const result = await apiRequest("/payments/initialize", {
        method: "POST",
        body: JSON.stringify({ amount }),
      });

      const authUrl =
        result.data?.authorizationUrl || result.authorizationUrl;
      if (!authUrl) {
        throw new Error("Payment initialization failed.");
      }

      window.location.href = authUrl;
    } catch (error) {
      paymentMessage.textContent = error.message;
    }
  });
}
