import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import inventoryRoutes from './routes/inventory.js';
import transactionRoutes from './routes/transaction.js';
import orderRequestRoutes from './routes/orderRequest.js';
import deliveryRoutes from './routes/delivery.js';
import assetBorrowedRoutes from './routes/assetBorrowed.js';
import assetsRoutes from './routes/assets.js';
import dashboardRoutes from './routes/dashboard.js';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

app.use('/api', apiLimiter);

// Ensure uploads directory exists and serve it statically
const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '..', 'uploads');
try {
  fs.mkdirSync(uploadsDir, { recursive: true });
} catch (err) {
  console.error('Failed to create uploads directory', err);
}

// Health check (before routes)
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/inventory', inventoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/order-requests', orderRequestRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/assets-borrowed', assetBorrowedRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use('/uploads', express.static(uploadsDir));

// Error handling middleware (must be last)
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler for API routes only
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

const PORT = process.env.PORT || 5000;

let serverInstance;

export function startServer(port = PORT) {
  if (serverInstance) {
    return Promise.resolve(serverInstance);
  }

  return new Promise((resolve, reject) => {
    serverInstance = app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      resolve(serverInstance);
    });

    serverInstance.once('error', (error) => {
      serverInstance = null;
      reject(error);
    });
  });
}

if (process.env.START_SERVER !== 'false') {
  startServer();
}

export { app, prisma };
