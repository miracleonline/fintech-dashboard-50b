import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { sendVerificationEmail } from '../services/emailService.js';
import { trackEvent } from '../services/analyticsService.js';

const generateOtp = () => {
 return crypto.randomInt(100000, 1000000).toString();
};
const hashOtp = (otp) => {
 return crypto
 .createHash('sha256')
 .update(otp)
 .digest('hex');
};
const ACCESS_TOKEN_TTL = '10m';
const REFRESH_TOKEN_DAYS = 7;
const COOKIE_NAME = 'refreshToken';
const cookieOptions = () => ({
 httpOnly: true,
 secure: process.env.NODE_ENV === 'production',
 sameSite: 'strict',
 path: '/api/auth'
});
const createAccessToken = (user) => {
 return jwt.sign(
 {
 ver: user.tokenVersion
 },
 process.env.JWT_SECRET,
 {
 subject: user._id.toString(),
 issuer: 'fintech-dashboard-api',
 audience: 'fintech-dashboard',
 expiresIn: ACCESS_TOKEN_TTL,
 algorithm: 'HS256'
 }
 );
};
const createRefreshSecret = () => {
 return crypto.randomBytes(48).toString('hex');
};
const hashRefreshToken = (token) => {
 return crypto
 .createHash('sha256')
 .update(token)
 .digest('hex');
};
const setRefreshCookie = (res, token) => {
 res.cookie(COOKIE_NAME, token, {
 ...cookieOptions(),
 maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
 });
};
const clearRefreshCookie = (res) => {
 res.clearCookie(COOKIE_NAME, cookieOptions());
};
const issueSession = async (user, familyId = crypto.randomUUID()) => 
{
 const refreshToken = createRefreshSecret();
 const tokenHash = hashRefreshToken(refreshToken);
 const expiresAt = new Date(
 Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
 );
 await RefreshToken.create({
 userId: user._id,
 tokenHash,
 familyId,
 expiresAt
 });
 return {
 accessToken: createAccessToken(user),
 refreshToken
 };
};
// Register
export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Username, email, and password are required',
      });
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 50) {
      return res.status(400).json({
        message: 'Username must be between 3 and 50 characters',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address',
      });
    }

    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and no more than 72 UTF-8 bytes',
      });
    }

    const existingUser = await User.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    });

    if (existingUser) {
      const field = existingUser.email === normalizedEmail ? 'Email' : 'Username';
      return res.status(409).json({
        message: `${field} already taken`,
      });
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      isVerified: false,
      otpHash,
      otpExpiresAt,
    });

    // await sendVerificationEmail(normalizedEmail, otp);

    
    console.log(`[DEV OTP] ${normalizedEmail}: ${otp}`);
    await trackEvent("user_registered", user._id); 


    return res.status(201).json({
      message: 'Registration successful. Check your email for the 6-digit verification code.',
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Username or email already taken',
      });
    }
    console.error('Registration failed:', error);
    return res.status(500).json({
      message: 'Unable to register user',
    });
  }
};

// verifyEmail controller
export const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (typeof email !== 'string' || typeof otp !== 'string' || !email.trim() || !otp.trim()) {
      return res.status(400).json({
        message: 'Email and verification code are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        message: 'Account not found',
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: 'Email is already verified. Please log in.',
      });
    }

    if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt <= new Date()) {
      return res.status(400).json({
        message: 'Verification code has expired. Please request a new one.',
      });
    }

    if (hashOtp(otp.trim()) !== user.otpHash) {
      return res.status(400).json({
        message: 'Invalid verification code',
      });
    }

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpiresAt = null;
    await user.save();

    const session = await issueSession(user);
    setRefreshCookie(res, session.refreshToken);

    await trackEvent("otp_verified", user._id); 

    return res.status(200).json({
      message: 'Email verified successfully.',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      accessToken: session.accessToken,
    });
  } catch (error) {
    console.error('Email verification failed:', error);
    return res.status(500).json({
      message: 'Unable to verify email',
    });
  }
};

// resendOtp controller
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        message: 'Email is required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.isVerified) {
      return res.status(200).json({
        message: 'If an unverified account exists, a new code has been sent.',
      });
    }

    const otp = generateOtp();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    // await sendVerificationEmail(normalizedEmail, otp);
    console.log(`[DEV OTP] ${normalizedEmail}: ${otp}`);

    return res.status(200).json({
      message: 'A new verification code has been sent to your email.',
    });
  } catch (error) {
    console.error('Resend OTP failed:', error);
    return res.status(500).json({
      message: 'Unable to resend verification code',
    });
  }
};

// Login
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Username and password are required',
      });
    }

    const user = await User.findOne({
      username: username.trim().toLowerCase(),
    }).select('+password');

    if (
      !user ||
      !user.isActive ||
      !(await user.matchPassword(password))
    ) {
      return res.status(401).json({
        message: 'Invalid credentials',
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in',
      });
    }

    const session = await issueSession(user);
    setRefreshCookie(res, session.refreshToken);

    await trackEvent("user_logged_in", user._id); 

    return res.json({
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
      },
      accessToken: session.accessToken,
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({
      message: 'Unable to log in',
    });
  }
};

// Refresh access token and rotate refresh token
export const refresh = async (req, res) => {
 const suppliedToken = req.cookies?.[COOKIE_NAME];
 if (!suppliedToken) {
 return res.status(401).json({
 message: 'Refresh token required'
 });
 }
 const tokenHash = hashRefreshToken(suppliedToken);
 try {
 const storedToken = await RefreshToken.findOne({
 tokenHash
 });
 if (!storedToken) {
 clearRefreshCookie(res);
 return res.status(401).json({
 message: 'Invalid refresh token'
 });
 }
 // A previously rotated token has been reused.
 // Revoke the remaining tokens in its session family.
 if (storedToken.revokedAt) {
 await RefreshToken.updateMany(
 {
 familyId: storedToken.familyId,
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 clearRefreshCookie(res);
 return res.status(401).json({
 message: 'Refresh token reuse detected; log in again'
 });
 }
 if (storedToken.expiresAt <= new Date()) {
 storedToken.revokedAt = new Date();
 await storedToken.save();
 clearRefreshCookie(res);
 return res.status(401).json({
 message: 'Refresh token expired'
 });
 }
 const user = await User.findById(storedToken.userId);
 if (!user || !user.isActive) {
 await RefreshToken.updateMany(
 {
 familyId: storedToken.familyId,
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 clearRefreshCookie(res);
 return res.status(401).json({
 message: 'Session is no longer valid'
 });
 }
 // Atomically consume the old token to prevent reuse.
 const consumed = await RefreshToken.updateOne(
 {
 _id: storedToken._id,
 revokedAt: null,
 expiresAt: { $gt: new Date() }
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 if (consumed.modifiedCount !== 1) {
 await RefreshToken.updateMany(
 {
 familyId: storedToken.familyId,
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 clearRefreshCookie(res);
 return res.status(401).json({
 message: 'Refresh token already used'
 });
 }
 const newRefreshToken = createRefreshSecret();
 const newTokenHash = hashRefreshToken(newRefreshToken);
 storedToken.replacedByTokenHash = newTokenHash;
 await storedToken.save();
 await RefreshToken.create({
 userId: user._id,
 tokenHash: newTokenHash,
 familyId: storedToken.familyId,
 expiresAt: new Date(
 Date.now() +
 REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
 )
 });
 setRefreshCookie(res, newRefreshToken);
 return res.json({
 accessToken: createAccessToken(user)
 });
 } catch (error) {
 console.error('Token refresh failed');
 return res.status(500).json({
 message: 'Unable to refresh session'
 });
 }
};
// Logout the current session
export const logout = async (req, res) => {
 try {
 const suppliedToken = req.cookies?.[COOKIE_NAME];
 if (suppliedToken) {
 await RefreshToken.updateMany(
 {
 tokenHash: hashRefreshToken(suppliedToken),
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 }
 clearRefreshCookie(res);
 return res.status(204).end();
 } catch (error) {
 console.error('Logout failed');
 return res.status(500).json({
 message: 'Unable to log out'
 });
 }
};
// Logout all sessions for the authenticated user
export const logoutAll = async (req, res) => {
 try {
 await RefreshToken.updateMany(
 {
 userId: req.user._id,
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 await User.updateOne(
 { _id: req.user._id },
 { $inc: { tokenVersion: 1 } }
 );
 clearRefreshCookie(res);
 return res.status(204).end();
 } catch (error) {
 console.error('Logout-all failed');
 return res.status(500).json({
 message: 'Unable to end sessions'
 });
 }
};
// Change password
export const changePassword = async (req, res) => {
 try {
 const { currentPassword, newPassword } = req.body;
 if (
 typeof currentPassword !== 'string' ||
 typeof newPassword !== 'string' ||
 !currentPassword ||
 newPassword.length < 8 ||
 Buffer.byteLength(newPassword, 'utf8') > 72
 ) {
 return res.status(400).json({
 message: 'Provide the current password and a valid new password'
 });
 }
 const user = await User.findById(req.user._id)
 .select('+password');
 if (!user || !(await user.matchPassword(currentPassword))) {
 return res.status(401).json({
 message: 'Current password is incorrect'
 });
 }
 user.password = newPassword;
 user.tokenVersion += 1;
 await user.save();
 await RefreshToken.updateMany(
 {
 userId: user._id,
 revokedAt: null
 },
 {
 $set: { revokedAt: new Date() }
 }
 );
 clearRefreshCookie(res);
 return res.json({
 message: 'Password changed. Please log in again.'
 });
 } catch (error) {
 console.error('Password change failed');
 return res.status(500).json({
 message: 'Unable to change password'
 });
 }
};