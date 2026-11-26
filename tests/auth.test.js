import request from "supertest";
import app from "../app.js";
import { createAuthenticatedUser, createTestUser } from "./helpers.js";

describe("Authentication and authorization", () => {
  test("rejects a protected dashboard request without a token", async () => {
    const response = await request(app).get("/api/dashboard");
    expect(response.status).toBe(401);
  });

  test("allows an authenticated user to access the dashboard", async () => {
    const { token } = await createAuthenticatedUser();
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  test("an unverified user cannot log in", async () => {
    await createTestUser({
      email: "unverified@example.com",
      isVerified: false,
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unverified@example.com",
        password: "TestPassword123!",
      });

    expect([400, 401, 403]).toContain(response.status);
    expect(response.body.accessToken).toBeUndefined();
    expect(response.body.token).toBeUndefined();
  });
});
