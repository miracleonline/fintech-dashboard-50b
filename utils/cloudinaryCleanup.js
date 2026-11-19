import cloudinary from '../config/cloudinary.js';

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) {
    return { success: false, error: 'Missing publicId' };
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true
    });

    if (!['ok', 'not found'].includes(result.result)) {
      console.error('Cloudinary image cleanup failed:', publicId, result);
      return { success: false, error: `Unexpected result: ${result.result}` };
    }

    return { success: true, result: result.result };
  } catch (error) {
    const message = error?.message || error?.error?.message || 'Unknown Cloudinary error';
    console.error('Cloudinary image cleanup error:', message, error);
    return { success: false, error: message };
  }
};
