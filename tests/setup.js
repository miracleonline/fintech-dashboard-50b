import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { redisConnection } from "../config/redis.js";
import { emailQueue } from "../queues/emailQueue.js"; // Include if exported

let mongoReplicaSet;

beforeAll(async () => {
  mongoReplicaSet = await MongoMemoryReplSet.create({
    instanceOpts: [
      {
        launchTimeout: 30000,
      },
    ],
    replSet: {
      count: 1,
    },
  });
  const mongoUri = mongoReplicaSet.getUri();
  await mongoose.connect(mongoUri);
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoReplicaSet) {
    await mongoReplicaSet.stop();
  }
  if (emailQueue) {
    await emailQueue.close();
  }
  if (redisConnection) {
    await redisConnection.quit();
  }
});

