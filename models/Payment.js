import mongoose from "mongoose";
const paymentSchema = new mongoose.Schema( 
{ 
user: { 
type: mongoose.Schema.Types.ObjectId, 
ref: "User", 
required: true, 
index: true, 
}, 
reference: { 
type: String, 
required: true, 
unique: true, 
index: true, 
}, 
amount: { 
type: Number, 
required: true, 
min: 1, 
}, 
currency: { 
type: String, 
default: "NGN", 
}, 
provider: { 
type: String, 
enum: ["paystack", "flutterwave"], 
default: "paystack", 
}, 
status: { 
type: String, 
enum: ["pending", "success", "failed"], 
default: "pending", 
index: true, 
}, 
providerTransactionId: { 
type: String, 
default: null, 
}, 
paidAt: { 
type: Date, 
default: null, 
}, 
metadata: { 
type: mongoose.Schema.Types.Mixed, 
default: {}, 
}, 
}, 
{ 
timestamps: true, 
} 
); 
export default mongoose.model("Payment", paymentSchema);