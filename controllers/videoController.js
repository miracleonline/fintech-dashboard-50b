import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';

const deleteCloudinaryVideo = async (publicId) => { 
if (!publicId) return; 
try { 
const result = await cloudinary.uploader.destroy(publicId, { 
resource_type: 'video', 
type: 'authenticated', 
invalidate: true 
}); 
if (!['ok', 'not found'].includes(result.result)) { 
console.error( 
'Cloudinary video cleanup failed:', 
publicId, 
result 
); 
} 
} catch (error) { 
console.error( 
'Cloudinary video cleanup error:', 
error.message 
); 
} 
}; 
export const uploadVerificationVideo = async (req, res) => { 
let uploadedAsset = null; 
let databaseUpdated = false; 
try { 
// 1. Confirm that a video was uploaded. 
if (!req.file?.buffer) { 
return res.status(400).json({ 
success: false, 
message: 'Please select a verification video.' 
}); 
} 
 
    // 2. Get the authenticated user. 
    const userId = req.user?._id; 
 
    if (!userId) { 
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      }); 
    } 
 
    // 3. Validate the actual file signature. 
    const { fileTypeFromBuffer } = await import('file-type'); 
 
    const detectedType = await fileTypeFromBuffer(req.file.buffer); 
 
    const allowedExtensions = [ 
      'mp4', 
      'webm', 
      'mov' 
    ]; 
 
    if ( 
      !detectedType || 
      !allowedExtensions.includes(detectedType.ext) 
    ) { 
      return res.status(400).json({ 
        success: false, 
        message: 'The uploaded file is not a supported video.' 
      }); 
    } 
 
    // 4. Confirm that the detected file type matches the submitted MIME type. 
    const expectedMimeTypes = { 
      mp4: ['video/mp4'], 
      webm: ['video/webm'], 
      mov: ['video/quicktime'] 
    }; 
 
    if ( 
      !expectedMimeTypes[detectedType.ext]?.includes(req.file.mimetype) 
    ) { 
      return res.status(400).json({ 
        success: false, 
        message: 'Video format does not match its file contents.' 
      }); 
    } 
 
    // 5. Check the user's current verification status. 
    const existingUser = await User.findById(userId) 
      .select('verificationVideo'); 
 
    if (!existingUser) { 
      return res.status(404).json({ 
        success: false, 
        message: 'User not found.' 
      }); 
    } 
 
    const currentStatus = 
      existingUser.verificationVideo?.status || 'not_submitted'; 
 
    if (['pending_review', 'approved'].includes(currentStatus)) { 
      return res.status(409).json({ 
        success: false, 
        message: 
          'A verification video is already submitted or approved.' 
      }); 
    } 
 
    // 6. Upload the video as an authenticated Cloudinary asset. 
    uploadedAsset = await new Promise((resolve, reject) => { 
      const stream = cloudinary.uploader.upload_stream( 
        { 
          folder: 'fintech-dashboard/verification-videos', 
          resource_type: 'video', 
          type: 'authenticated' 
        }, 
        (error, result) => { 
          if (error) { 
            return reject(error); 
          } 
 
          if ( 
            !result?.public_id || 
            result.resource_type !== 'video' || 
            result.type !== 'authenticated' 
          ) { 
            return reject( 
              new Error('Invalid Cloudinary video upload response.') 
            ); 
          } 
 
          resolve(result); 
        } 
      ); 
 
      stream.on('error', reject); 
      stream.end(req.file.buffer); 
    }); 
 
    // 7. Enforce the maximum video duration. 
    const MAX_DURATION_SECONDS = 60; 
 
    if ( 
      !Number.isFinite(uploadedAsset.duration) || 
      uploadedAsset.duration <= 0 || 
      uploadedAsset.duration > MAX_DURATION_SECONDS 
      ) { 
      throw Object.assign( 
      new Error('Verification video must be no longer than 60 seconds.'), 
      { statusCode: 400 } 
      ); 
    } 
 
    // 8. Update MongoDB only if the verification status 
    // still allows a new submission. 
    const previousUser = await User.findOneAndUpdate( 
      { 
        _id: userId, 
        'verificationVideo.status': { 
          $in: ['not_submitted', 'rejected'] 
        } 
      }, 
      { 
        $set: { 
          verificationVideo: { 
            publicId: uploadedAsset.public_id, 
            resourceType: 'video', 
            deliveryType: 'authenticated', 
            format: uploadedAsset.format, 
            size: uploadedAsset.bytes, 
            duration: uploadedAsset.duration, 
            status: 'pending_review', 
            uploadedAt: new Date(), 
            reviewedAt: null, 
            reviewedBy: null, 
            rejectionReason: '' 
          } 
        } 
      }, 
      { 
        new: false, 
        runValidators: true 
      } 
    ); 
 
    if (!previousUser) { 
      return res.status(409).json({ 
        success: false, 
        message: 
          'Your verification status changed. Please refresh and try again.' 
      }); 
    } 
 
    databaseUpdated = true; 
 
    // 9. Delete the previous rejected video after 
    // the new submission has been saved successfully. 
    const previousPublicId = 
      previousUser.verificationVideo?.publicId; 
 
    if ( 
      previousPublicId && 
      previousPublicId !== uploadedAsset.public_id 
    ) { 
      await deleteCloudinaryVideo(previousPublicId); 
    } 
 
    // 10. Return only non-sensitive metadata. 
    return res.status(201).json({ 
      success: true, 
      message: 'Verification video submitted successfully.', 
      verification: { 
        status: 'pending_review', 
        uploadedAt: new Date(), 
        format: uploadedAsset.format, 
        size: uploadedAsset.bytes, 
        duration: uploadedAsset.duration 
} 
}); 
} catch (error) { 
console.error('Verification video upload error:', error); 
// If MongoDB did not successfully update, 
// remove the new Cloudinary video. 
if (!databaseUpdated && uploadedAsset?.public_id) { 
await deleteCloudinaryVideo(uploadedAsset.public_id); 
} 
return res.status(error.statusCode || 500).json({ 
success: false, 
message: error.statusCode 
? error.message 
: 'Unable to upload verification video.' 
}); 
} 
}; 