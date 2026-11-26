import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import { createAuthenticatedUser } from "./helpers.js";


describe("Fintech transactions", () => {
  test("credits an account and creates a transaction record", async () => {
    const { user, token } = await createAuthenticatedUser({
      balance: 1000,
    });

    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "credit",
        amount: 500,
        description: "Test deposit",
      });

    expect(response.status).toBe(201);

    const updatedUser = await User.findById(user._id);
    expect(updatedUser.balance).toBe(1500);

    const transaction = await Transaction.findOne({
      user: user._id,
      type: "credit",
    });
    expect(transaction).not.toBeNull();
    expect(transaction.amount).toBe(500);
    expect(transaction.description).toBe("Test deposit");
    expect(transaction.balanceAfter).toBe(1500);
  });

  test.each([
    {
      name: "rejects an unsupported transaction type",
      payload: { type: "transfer", amount: 100 },
    },
    {
      name: "rejects a zero amount",
      payload: { type: "credit", amount: 0 },
    },
    {
      name: "rejects a negative amount",
      payload: { type: "debit", amount: -100 },
    },
    {
      name: "rejects a non-numeric amount",
      payload: { type: "credit", amount: "abc" },
    },
    {
      name: "rejects an amount with too many decimal places",
      payload: { type: "credit", amount: 100.123 },
    },
    {
      name: "rejects an amount above the maximum",
      payload: { type: "credit", amount: 1000001 },
    },
    {
      name: "rejects a missing amount",
      payload: { type: "credit" },
    },
  ])("$name", async ({ payload }) => {
    const { user, token } = await createAuthenticatedUser({
      balance: 1000,
    });

    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(response.status).toBe(400);

    const savedUser = await User.findById(user._id);
    expect(savedUser.balance).toBe(1000);

    const transactionCount = await Transaction.countDocuments({
      user: user._id,
    });
    expect(transactionCount).toBe(0);
  });

  test("debits an account and records the updated balance", async () => {
    const { user, token } = await createAuthenticatedUser({
      balance: 1000,
    });

    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "debit",
        amount: 300,
        description: "Test withdrawal",
      });

    expect(response.status).toBe(201);

    const updatedUser = await User.findById(user._id);
    expect(updatedUser.balance).toBe(700);

    const transaction = await Transaction.findOne({
      user: user._id,
      type: "debit",
    });
    expect(transaction).not.toBeNull();
    expect(transaction.amount).toBe(300);
    expect(transaction.balanceAfter).toBe(700);
  });

  test("rejects a debit that exceeds the available balance", async () => {
    const { user, token } = await createAuthenticatedUser({
      balance: 1000,
    });

    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "debit",
        amount: 1500,
        description: "Excess withdrawal",
      });

    expect(response.status).toBe(400);

    const updatedUser = await User.findById(user._id);
    expect(updatedUser.balance).toBe(1000);

    const transactionCount = await Transaction.countDocuments({
      user: user._id,
    });
    expect(transactionCount).toBe(0);
  });

  test("rejects a transaction without authentication", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .send({
        type: "credit",
        amount: 500,
        description: "Unauthenticated credit",
      });

    expect(response.status).toBe(401);
  });

  test("returns only the authenticated user's transactions", async () => {
    const first = await createAuthenticatedUser({
      email: "history-first@example.com",
      balance: 1200,
    });
    const second = await createAuthenticatedUser({
      email: "history-second@example.com",
      balance: 9000,
    });

    await Transaction.create([
      {
        user: first.user._id,
        type: "credit",
        amount: 200,
        description: "First user's deposit",
        balanceAfter: 1200,
      },
      {
        user: second.user._id,
        type: "credit",
        amount: 500,
        description: "Second user's deposit",
        balanceAfter: 9000,
      },
    ]);

    const response = await request(app)
      .get("/api/transactions")
      .set("Authorization", `Bearer ${first.token}`);

    expect(response.status).toBe(200);

    const body = response.body.data ?? response.body;
    const transactions = body.transactions;
    expect(Array.isArray(transactions)).toBe(true);
    expect(transactions).toHaveLength(1);
    expect(transactions[0].description).toBe("First user's deposit");
    expect(
      transactions.some(
        (transaction) => transaction.user === second.user._id.toString()
      )
    ).toBe(false);
  });
});
