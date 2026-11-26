import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";

export async function createTestUser(overrides = {}) {
  const hashedPassword = await bcrypt.hash("TestPassword123!", 10);
  const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const user = await User.create({
    name: "Test User",
    username: `testuser_${uniqueSuffix}`,
    email: `test-${uniqueSuffix}@example.com`,
    password: hashedPassword,
    balance: 1000,
    isVerified: true,
    isActive: true,
    ...overrides,
  });

  if (user.balance > 0) {
    await Transaction.create({
      user: user._id,
      type: "credit",
      amount: user.balance,
      description: "Opening balance",
      balanceAfter: user.balance,
    });
  }

  return user;
}


export function createAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      ver: user.tokenVersion ?? 0,
    },
    process.env.JWT_SECRET || "test-secret",
    {
      algorithm: "HS256",
      issuer: "fintech-dashboard-api",
      audience: "fintech-dashboard",
      expiresIn: "15m",
    }
  );
}

export async function createAuthenticatedUser(overrides = {}) {
  const user = await createTestUser(overrides);
  const token = createAccessToken(user);
  return { user, token };
}

