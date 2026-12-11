import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import eventRoutes from './routes/event.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (_req, res) => {
  const readyState = mongoose.connection.readyState;
  let replicaSet = null;

  if (readyState === 1) {
    try {
      const hello = await mongoose.connection.db.admin().command({ hello: 1 });
      replicaSet = hello.setName || null;
    } catch {
      replicaSet = null;
    }
  }

  res.status(200).json({
    success: true,
    message: 'API is healthy',
    data: {
      status: 'ok',
      dbConnected: readyState === 1,
      transactionsSupported: Boolean(replicaSet),
      replicaSet,
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
