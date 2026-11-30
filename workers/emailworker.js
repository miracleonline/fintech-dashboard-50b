import "dotenv/config"; 
import { Worker } from "bullmq"; 
import { redisConnection } from "../config/redis.js"; 
import { sendEmail } from "../services/emailService.js"; 
const emailWorker = new Worker( 
"emailQueue", 
async (job) => { 
console.log(`Processing email job: ${job.id}`); 
switch (job.name) { 
case "send-notification-email": { 
const result = await sendEmail(job.data); 
return { 
success: true, 
messageId: result.messageId, 
}; 
} 
default: 
    throw new Error(`Unsupported job type: ${job.name}`); 
} 
}, 
{ 
    connection: redisConnection, 
    concurrency: 5, 
} 
); 
emailWorker.on("completed", (job) => { 
console.log(`Email job ${job.id} completed`); 
}); 
emailWorker.on("failed", (job, error) => { 
console.error( 
`Email job ${job?.id} failed:`, 
error.message 
); 
}); 
emailWorker.on("error", (error) => { 
console.error("Worker error:", error.message); 
}); 
const shutdown = async (signal) => { 
console.log(`${signal} received. Closing email worker...`); 
await emailWorker.close(); 
await redisConnection.quit(); 
process.exit(0); 
}; 
process.on("SIGTERM", () => shutdown("SIGTERM")); 
process.on("SIGINT", () => shutdown("SIGINT")); 
console.log("Email worker started and waiting for jobs...");