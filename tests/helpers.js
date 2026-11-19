import bcrypt from "bcryptjs"; 
import jwt from "jsonwebtoken"; 
import User from "../models/User.js"; 
export async function createTestUser(overrides = {}) { 
const hashedPassword = await bcrypt.hash( 
"TestPassword123!", 
10 
); 
const user = await User.create({ 
name: "Test User", 
email: `test-${Date.now()}-${Math.random()}@example.com`, 
password: hashedPassword, 
balance: 1000, 
isVerified: true, 
...overrides, 
}); 
return user; 
} 
export function createAccessToken(user) { 
return jwt.sign( 
{ 
id: user._id.toString(), 
}, 
process.env.JWT_SECRET || "test-secret", 
{ 
expiresIn: "15m", 
} 
); 
} 
export async function createAuthenticatedUser(overrides = {}) { 
const user = await createTestUser(overrides); 
const token = createAccessToken(user); 
return { user, token }; 
}