import mongoose from "mongoose"; 
import logger from "./logger.js"; 
const connectDB = async () => { 
try { 
await mongoose.connect(process.env.MONGODB_URI); 
logger.info("MongoDB Atlas connected successfully"); 
} catch (error) { 
logger.error( 
{ err: error }, 
"MongoDB connection failed" 
); 
process.exit(1); 
} 
}; 
export default connectDB;