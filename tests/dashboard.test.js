import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import { createAuthenticatedUser } from "./helpers.js";

async function seedOpeningBalance(user, amount) {
  await Transaction.create({
    user: user._id,
    type: "credit",
    amount,
    description: "Opening balance",
    balanceAfter: amount,
  });
}

describe("Fintech dashboard", () => {
  test("returns the authenticated user's current balance", async () => {
    const { user, token } = await createAuthenticatedUser({
      balance: 2500,
    });
    await seedOpeningBalance(user, 2500);

    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    const dashboard = response.body.data ?? response.body;
    expect(Number(dashboard.balance)).toBe(2500);

    // Ensure the account still has the expected balance in MongoDB.
    const savedUser = await User.findById(user._id);
    expect(savedUser.balance).toBe(2500);
  });

  test("does not expose another user's private account data", async () => {
    const { user: firstUser, token } = await createAuthenticatedUser({
      email: "first-user@example.com",
      balance: 1500,
    });
    await seedOpeningBalance(firstUser, 1500);

    const secondUser = await createAuthenticatedUser({
      email: "second-user@example.com",
      balance: 9000,
    });
    await seedOpeningBalance(secondUser.user, 9000);

    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    const dashboard = response.body.data ?? response.body;
    expect(Number(dashboard.balance)).toBe(1500);
    expect(JSON.stringify(dashboard)).not.toContain(
      secondUser.user._id.toString()
    );
    expect(firstUser._id.toString()).not.toBe(
      secondUser.user._id.toString()
    );
  });

  test("shows the updated balance after a successful credit", async () => {
    const { user, token } = await createAuthenticatedUser({
      balance: 1000,
    });
    await seedOpeningBalance(user, 1000);

    const creditResponse = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "credit",
        amount: 500,
        description: "Dashboard integration test",
      });

    expect(creditResponse.status).toBe(201);

    const dashboardResponse = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(dashboardResponse.status).toBe(200);
    const dashboard = dashboardResponse.body.data ?? dashboardResponse.body;
    expect(Number(dashboard.balance)).toBe(1500);

    const savedUser = await User.findById(user._id);
    expect(savedUser.balance).toBe(1500);

    const savedTransaction = await Transaction.findOne({
      user: user._id,
      description: "Dashboard integration test",
    });
    expect(savedTransaction).not.toBeNull();
  });
});
