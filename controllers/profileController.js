 
import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';
import { deleteCloudinaryImage } from '../utils/cloudinaryCleanup.js';

export const uploadProfileImage = async (req, res) => { 
  let uploadedAsset = null; 
  let databaseUpdated = false; 
 
  try { 
    // 1. Validate the uploaded file. 
    if (!req.file?.buffer) { 
      return res.status(400).json({ 
        success: false, 
        message: 'Please select a profile image.' 
      }); 
    } 
 
    // 2. Get the authenticated user's ID. 
    // Your protect middleware attaches the complete User document. 
    const userId = req.user?._id; 
 
    if (!userId) { 
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      }); 
    } 
 
    // 3. Upload the new image to Cloudinary. 
    uploadedAsset = await new Promise((resolve, reject) => { 
      const stream = cloudinary.uploader.upload_stream( 
        { 
          folder: 'fintech-dashboard/profile-images', 
          resource_type: 'image' 
        }, 
        (error, result) => { 
          if (error) { 
            return reject(error); 
          } 
 
          if (!result?.public_id || !result?.secure_url) { 
            return reject( 
              new Error('Invalid Cloudinary upload response.') 
            ); 
          } 
 
          resolve(result); 
        } 
      ); 
 
      stream.on('error', reject); 
      stream.end(req.file.buffer); 
    }); 
 
    // 4. Update MongoDB and retrieve the previous profile image ID. 
    const previousUser = await User.findOneAndUpdate( 
      { _id: userId }, 
      { 
        $set: { 
          profileImage: uploadedAsset.secure_url, 
          profileImagePublicId: uploadedAsset.public_id 
        } 
      }, 
      { 
        new: false, 
        runValidators: true 
      } 
    ).select('profileImagePublicId'); 
 
    if (!previousUser) { 
      throw Object.assign( 
      new Error('User not found.'), 
      { statusCode: 404 } 
      ); 
    }
 
    // MongoDB now references the new image. 
    databaseUpdated = true; 
 
    // 5. Delete the previous image only after the database update. 
    const previousPublicId = previousUser.profileImagePublicId; 
 
    if ( 
      previousPublicId && 
      previousPublicId !== uploadedAsset.public_id 
    ) { 
      await deleteCloudinaryImage(previousPublicId); 
    } 
 
    return res.status(200).json({ 
      success: true, 
      message: 'Profile image uploaded successfully.', 
      profileImage: uploadedAsset.secure_url 
    }); 
 
  } catch (error) { 
    console.error('Profile image upload error:', error); 
 
    // If the database update did not succeed, 
    // remove the newly uploaded Cloudinary image. 
    if (!databaseUpdated && uploadedAsset?.public_id) { 
      await deleteCloudinaryImage(uploadedAsset.public_id); 
    } 
 
    return res.status(error.statusCode || 500).json({ 
      success: false, 
      message: error.statusCode 
      ? error.message 
      : 'Failed to upload profile image.' 
    });
  } 
}; 