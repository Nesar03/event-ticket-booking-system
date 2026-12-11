import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

async function startServer() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured. Check your .env file.');
  }

  const { txInfo } = await connectDatabase(env.mongodbUri);
  console.log(
    `Connected to MongoDB (replicaSet=${txInfo.replicaSet || 'mongos'}, transactionsSupported=${txInfo.supportsTransactions})`
  );

  const server = app.listen(env.port, () => {
    console.log(`Server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
