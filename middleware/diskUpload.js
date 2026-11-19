import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
 
// Define the upload directory. 
const uploadDirectory = path.join( 
process.cwd(), 
'uploads', 
'profile-images' 
); 
// Create the directory if it does not exist. 
fs.mkdirSync(uploadDirectory, { recursive: true }); 
// Configure disk storage. 
const storage = multer.diskStorage({ 
// Determine where uploaded files will be saved. 
destination: (req, file, cb) => { 
cb(null, uploadDirectory); 
}, 
// Generate a unique filename. 
filename: (req, file, cb) => { 
const uniqueName = crypto.randomUUID(); 
const extension = path.extname(file.originalname).toLowerCase(); 
cb(null, `${uniqueName}${extension}`); 
} 
}); 
// Validate uploaded files. 
const fileFilter = (req, file, cb) => { 
const allowedTypes = [ 
'image/jpeg', 
'image/png', 
'image/webp' 
]; 
if (allowedTypes.includes(file.mimetype)) { 
cb(null, true); 
} else { 
cb(new Error('Only JPG, PNG, and WEBP images are allowed.')); 
} 
}; 
// Configure Multer. 
const upload = multer({ 
storage, 
limits: { 
fileSize: 2 * 1024 * 1024, 
files: 1 
}, 
fileFilter 
}); 
module.exports = upload;