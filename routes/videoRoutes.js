import express from 'express';
import { uploadVerificationVideo } from '../controllers/videoController.js';
import { protect } from '../middleware/authMiddleware.js';
import videoUpload from '../middleware/videoUpload.js';
import { rateLimit } from 'express-rate-limit';

const router = express.Router();

// Limit repeated verification video submissions. 
const videoUploadLimiter = rateLimit({ 
windowMs: 15 * 60 * 1000, 
limit: 3, 
standardHeaders: 'draft-8', 
legacyHeaders: false, 
message: { 
success: false, 
message: 'Too many upload attempts. Please try again later.' 
} 
}); 
router.post( 
'/verification-video', 
protect, 
videoUploadLimiter, 
videoUpload.single('video'), 
uploadVerificationVideo 
); 
export default router;