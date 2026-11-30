import { Queue } from "bullmq"; 
import { redisConnection } from "../config/redis.js"; 
export const emailQueue = new Queue("emailQueue", { 
connection: redisConnection, 
defaultJobOptions: { 
attempts: 3, 
backoff: { 
type: "exponential", 
delay: 5000, 
}, 
removeOnComplete: { 
age: 24 * 60 * 60, 
count: 1000, 
}, 
removeOnFail: { 
age: 7 * 24 * 60 * 60, 
}, 
}, 
});

export const addEmailJob = async ({ 
to, 
subject, 
text, 
html, 
}) => { 
return emailQueue.add( 
"send-notification-email", 
{ 
to, 
subject, 
text, 
html, 
}, 
{ 
} 
); 
}; 