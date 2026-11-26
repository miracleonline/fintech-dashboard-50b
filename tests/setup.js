import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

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
});
