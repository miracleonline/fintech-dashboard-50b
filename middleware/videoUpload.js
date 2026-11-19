import multer from 'multer';
const allowedMimeTypes = [ 
'video/mp4', 
'video/webm', 
'video/quicktime' 
]; 
const storage = multer.memoryStorage(); 
const fileFilter = (req, file, cb) => { 
if (!allowedMimeTypes.includes(file.mimetype)) { 
return cb( 
new Error('Only MP4, WEBM, and MOV videos are allowed.') 
); 
} 
cb(null, true); 
}; 
const videoUpload = multer({ 
storage, 
limits: { 
fileSize: 25 * 1024 * 1024, 
files: 1, 
fields: 0, 
parts: 1 
}, 
fileFilter 
}); 
export default videoUpload; 