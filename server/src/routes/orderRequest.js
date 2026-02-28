import express from 'express';
import * as orderRequestController from '../controllers/orderRequest.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Multer setup for delivery documents
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '..', '..', 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const unique = `${Date.now()}-${safeName}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/plain',
    ];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Invalid document type'));
    }
    return cb(null, true);
  },
});

const router = express.Router();

// Create order request
router.post('/', async (req, res) => {
  try {
    const orderRequest = await orderRequestController.createOrderRequest(req.body);
    res.status(201).json({ success: true, data: orderRequest });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get all order requests
router.get('/', async (req, res) => {
  try {
    const orderRequests = await orderRequestController.getAllOrderRequests(req.query);
    res.json({ success: true, data: orderRequests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get order request by ID
router.get('/:id', async (req, res) => {
  try {
    const orderRequest = await orderRequestController.getOrderRequestById(req.params.id);
    if (!orderRequest) {
      return res.status(404).json({ success: false, message: 'Order request not found' });
    }
    res.json({ success: true, data: orderRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update order request
router.put('/:id', async (req, res) => {
  try {
    const orderRequest = await orderRequestController.updateOrderRequest(req.params.id, req.body);
    res.json({ success: true, data: orderRequest });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Deliver order request (supports optional document upload)
router.post('/:id/deliver', upload.single('document'), async (req, res) => {
  try {
    if (req.file) {
      req.body.documentUrl = `/uploads/${req.file.filename}`;
    }
    const { quantityDelivered, supplierRemarks, documentUrl } = req.body;
    const result = await orderRequestController.deliverOrderRequest(
      req.params.id,
      parseInt(quantityDelivered, 10) || 0,
      supplierRemarks,
      documentUrl
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete order request
router.delete('/:id', async (req, res) => {
  try {
    const orderRequest = await orderRequestController.deleteOrderRequest(req.params.id);
    res.json({ success: true, data: orderRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
