import express from 'express';
import * as inventoryController from '../controllers/inventory.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Multer setup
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
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Invalid file type. Allowed: JPEG, PNG, WEBP'));
    }
    return cb(null, true);
  },
});

const router = express.Router();

// Create inventory item (supports optional photo upload)
router.post('/', upload.single('photo'), async (req, res) => {
  try {
    // if a file was uploaded, construct accessible photoUrl
    if (req.file) {
      req.body.photoUrl = `/uploads/${req.file.filename}`;
    }
    const item = await inventoryController.createInventoryItem(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get all inventory items
router.get('/', async (req, res) => {
  try {
    const items = await inventoryController.getAllInventoryItems(req.query);
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get inventory item by ID
router.get('/:id', async (req, res) => {
  try {
    const item = await inventoryController.getInventoryItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update inventory item (supports optional photo upload)
router.put('/:id', upload.single('photo'), async (req, res) => {
  try {
    if (req.file) {
      req.body.photoUrl = `/uploads/${req.file.filename}`;
    }
    const item = await inventoryController.updateInventoryItem(req.params.id, req.body);
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete inventory item
router.delete('/:id', async (req, res) => {
  try {
    const item = await inventoryController.deleteInventoryItem(req.params.id);
    res.json({ success: true, message: `Item "${item.itemName}" deleted successfully`, data: item });
  } catch (error) {
    console.error('Delete item error:', error.message);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get low stock items
router.get('/low-stock/list', async (req, res) => {
  try {
    const items = await inventoryController.getLowStockItems();
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
