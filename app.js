
import "dotenv/config"; 
import "./config/sentry.js"; 
import express from "express"; 
import cors from "cors"; 
import helmet from "helmet"; 
import cookieParser from "cookie-parser"; 
import path from "node:path"; 
import { fileURLToPath } from "node:url"; 
import { rateLimit } from "express-rate-limit"; 
import connectDB from "./config/db.js"; 
import authRoutes from "./routes/authRoutes.js"; 
import dashboardRoutes from "./routes/dashboardRoutes.js"; 
import transactionRoutes from "./routes/transactionRoutes.js"; 
import profileRoutes from "./routes/profileRoutes.js"; 
import paymentRoutes from "./routes/paymentRoutes.js"; 
import swaggerUi from "swagger-ui-express"; 
import swaggerSpec from "./swagger.js"; 
import errorHandler from "./middleware/errorHandler.js"; 
import requestLogger from "./middleware/requestLogger.js"; 
const __filename = fileURLToPath(import.meta.url); 
const __dirname = path.dirname(__filename); 
const app = express(); 
// Trust the hosting provider's reverse proxy when required. 
// Confirm the correct setting for your hosting platform. 
if (process.env.TRUST_PROXY === "true") { 
app.set("trust proxy", 1); 
} 
// Security headers 
app.use(helmet()); 
// CORS configuration 
const allowedOrigins = ( 
process.env.CLIENT_URL || "" 
) 
.split(",") 
.map((origin) => origin.trim()) 
.filter(Boolean); 
app.use( 
cors({ 
origin(origin, callback) { 
// Allow requests without an Origin header, such as 
// server-to-server and certain health-check requests. 
if (!origin || allowedOrigins.includes(origin)) { 
return callback(null, true); 
} 
return callback( 
new Error("Origin not allowed by CORS") 
); 
}, 
credentials: true, 
}) 
); 
// Request body and cookie parsing 
app.use(express.json({ limit: "10kb" })); 
app.use(express.urlencoded({ extended: true, limit: "10kb" })); 
app.use(cookieParser()); 
// General API rate limiting 
const apiLimiter = rateLimit({ 
windowMs: 15 * 60 * 1000, 
limit: 200, 
standardHeaders: "draft-8", 
legacyHeaders: false, 
message: { 
success: false, 
message: "Too many requests. Please try again later.", 
}, 
}); 
// Apply rate limiting to API requests 
app.use("/api", apiLimiter); 
app.use(requestLogger); 



// Health-check endpoint 
app.get("/health", (req, res) => { 
res.status(200).json({ 
success: true, 
message: "Fintech Dashboard API is running", 
environment: process.env.NODE_ENV, 
timestamp: new Date().toISOString(), 
}); 
}); 
// API routes 
app.use("/api/auth", authRoutes); 
app.use("/api/dashboard", dashboardRoutes); 
app.use("/api/transactions", transactionRoutes); 
app.use("/api/profile", profileRoutes); 
app.use("/api/payments", paymentRoutes); 
// API documentation 
if (process.env.ENABLE_API_DOCS === "true") { 
app.use( 
"/api-docs", 
swaggerUi.serve, 
swaggerUi.setup(swaggerSpec) 
); 
} 
// Serve frontend files 
app.use(express.static(path.join(__dirname, "public"))); 
// Handle unknown API endpoints 
app.use("/api", (req, res) => { 
res.status(404).json({ 
success: false, 
message: "API endpoint not found", 
}); 
}); 
// Handle other unknown routes 
app.use((req, res) => { 
res.status(404).json({ 
success: false, 
message: "Resource not found", 
}); 
}); 
// Centralized error handler must remain last 
app.use(errorHandler); 
const PORT = process.env.PORT || 5000; 
let server; 
async function startServer() { 
try { 
await connectDB(); 
server = app.listen(PORT, () => { 
console.log(`Server running on port ${PORT}`); 
console.log(`Environment: ${process.env.NODE_ENV}`); 
}); 
} catch (error) { 
console.error("Application startup failed:", error); 
process.exit(1); 
} 
} 
// Graceful shutdown 
async function shutdown(signal) { 
console.log(`${signal} received. Shutting down...`); 
if (!server) { 
process.exit(0); 
} 
server.close(async () => { 
try { 
// Add database disconnection here if your db.js 
// exports a disconnect function. 
console.log("HTTP server closed successfully."); 
process.exit(0); 
} catch (error) { 
console.error("Shutdown error:", error); 
process.exit(1); 
} 
}); 
setTimeout(() => { 
console.error("Forced shutdown due to timeout."); 
process.exit(1); 
}, 10000).unref(); 
} 
process.on("SIGTERM", () => shutdown("SIGTERM")); 
process.on("SIGINT", () => shutdown("SIGINT")); 

if (process.env.NODE_ENV !== "test") {
  startServer();
}

export default app;
