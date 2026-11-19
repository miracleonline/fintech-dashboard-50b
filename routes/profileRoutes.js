import express from 'express';
import upload from '../middleware/upload.js';
import { uploadProfileImage } from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Upload authenticated user's profile image. 
router.post( 
'/upload-profile', 
protect, 
upload.single('profile'), 
uploadProfileImage 
); 
export default router; 