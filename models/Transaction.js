import mongoose from 'mongoose';
const transactionSchema = new mongoose.Schema({ 
user: { 
type: mongoose.Schema.Types.ObjectId, 
ref: 'User', 
required: true, 
index: true 
}, 
type: { 
type: String, 
enum: ['credit', 'debit'], 
required: true 
}, 
amount: { 
type: Number, 
required: true, 
min: [0, 'Amount must be positive'] 
}, 
description: { 
type: String, 
trim: true, 
maxlength: 200, 
default: '' 
}, 
balanceAfter: { 
type: Number, 
required: true, 
min: 0 
}, 
createdAt: { 
type: Date, 
default: Date.now 
} 
}); 
transactionSchema.index({ user: 1, createdAt: -1 }); 
export default mongoose.model('Transaction', transactionSchema); 