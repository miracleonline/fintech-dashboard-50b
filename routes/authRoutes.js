import express from 'express'; 
import {
 register,
 verifyEmail,
 resendOtp,
 login,
 refresh,
 logout,
 logoutAll,
 changePassword
} from '../controllers/authController.js'; 
import { protect } from '../middleware/authMiddleware.js'; 

const router = express.Router(); 

router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/resend-otp', resendOtp);
router.post('/login', login);
// Refresh token is supplied through the HttpOnly cookie
router.post('/refresh', refresh);
// Current-session logout
router.post('/logout', logout);
// End all sessions for the authenticated user
router.post('/logout-all', protect, logoutAll);
// Requires an authenticated user
router.post('/change-password', protect, changePassword);
export default router;