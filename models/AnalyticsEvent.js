import mongoose from "mongoose"; 
const analyticsEventSchema = new mongoose.Schema({ 
eventType: { 
type: String, 
required: true 
}, 
userId: { 
type: mongoose.Schema.Types.ObjectId, 
ref: "User" 
}, 
createdAt: { 
type: Date, 
default: Date.now 
} 
}); 
const AnalyticsEvent = mongoose.model( 
"AnalyticsEvent", 
analyticsEventSchema 
); 
export default AnalyticsEvent;