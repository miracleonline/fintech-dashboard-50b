import IORedis from "ioredis"; 
if (!process.env.REDIS_URL) { 
throw new Error("REDIS_URL is not configured"); 
} 
export const redisConnection = new IORedis( 
process.env.REDIS_URL, 
{ 
maxRetriesPerRequest: null, 
} 
); 
redisConnection.on("connect", () => { 
console.log("Redis connection established"); 
}); 
redisConnection.on("error", (error) => { 
console.error("Redis connection error:", error.message); 
}); 