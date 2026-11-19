import multer from 'multer';
// Configure memory storage. 
const storage = multer.memoryStorage(); 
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
export default upload; 