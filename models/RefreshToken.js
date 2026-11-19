import mongoose from 'mongoose';
const refreshTokenSchema = new mongoose.Schema({ 
userId: { 
type: mongoose.Schema.Types.ObjectId, 
ref: 'User', 
required: true, 
index: true 
}, 
tokenHash: { 
type: String, 
required: true, 
unique: true 
}, 
familyId: { 
type: String, 
required: true, 
index: true 
}, 
expiresAt: { 
type: Date, 
required: true, 
index: { expires: 0 } 
}, 
revokedAt: { 
type: Date, 
default: null 
}, 
replacedByTokenHash: { 
type: String, 
default: null 
} 
}, { 
}); 
timestamps: true 
export default mongoose.model('RefreshToken', refreshTokenSchema);