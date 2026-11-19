import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({ 
  username: { 
    type: String, 
    required: true, 
    unique: true, 
    trim: true, 
    lowercase: true, 
    minlength: 3, 
    maxlength: 50 
  }, 
  password: { 
    type: String, 
    required: true, 
    minlength: 8, 
    select: false 
  }, 
  role: { 
    type: String, 
    enum: ['user', 'admin'], 
    default: 'user' 
  }, 
  isActive: { 
    type: Boolean, 
    default: true 
  }, 
  tokenVersion: { 
    type: Number, 
    default: 0 
  },
  balance: { 
    type: Number, 
    required: true, 
    default: 1000, 
    min: 0 
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  otpHash: {
    type: String,
    default: null
  },
  otpExpiresAt: {
    type: Date,
    default: null
  },
  // Profile image information. 
  profileImage: { 
    type: String, 
    default: '' 
  }, 
  profileImagePublicId: { 
    type: String, 
    default: '' 
  }, 
  // Verification video information. 
  verificationVideo: { 
    publicId: { 
      type: String, 
      default: '' 
    }, 
    resourceType: { 
      type: String, 
      enum: ['video'], 
      default: 'video' 
    }, 
    deliveryType: { 
      type: String, 
      enum: ['authenticated'], 
      default: 'authenticated' 
    }, 
    format: { 
      type: String, 
      default: '' 
    }, 
    size: { 
      type: Number, 
      default: 0 
    }, 
    duration: { 
      type: Number, 
      default: 0 
    }, 
    status: { 
      type: String, 
      enum: [ 
        'not_submitted', 
        'pending_review', 
        'approved', 
        'rejected' 
      ], 
      default: 'not_submitted' 
    }, 
    uploadedAt: { 
      type: Date, 
      default: null 
    }, 
    reviewedAt: { 
      type: Date, 
      default: null 
    }, 
    reviewedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      default: null 
    }, 
    rejectionReason: { 
      type: String, 
      default: '' 
    } 
  }  
}, { 
  timestamps: true 
}); 

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) { 
  return bcrypt.compare(enteredPassword, this.password); 
}; 

export default mongoose.model('User', userSchema);
