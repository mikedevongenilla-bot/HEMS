import express from 'express';
import * as assetBorrowedController from '../controllers/assetBorrowed.js';

const router = express.Router();

// Create asset borrowed
router.post('/', async (req, res) => {
  try {
    const asset = await assetBorrowedController.createAssetBorrowed(req.body);
    res.status(201).json({ success: true, data: asset });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get all assets borrowed
router.get('/', async (req, res) => {
  try {
    const assets = await assetBorrowedController.getAllAssetsBorrowed(req.query);
    res.json({ success: true, data: assets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get asset borrowed by ID
router.get('/:id', async (req, res) => {
  try {
    const asset = await assetBorrowedController.getAssetBorrowedById(req.params.id);
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Return asset borrowed
router.post('/:id/return', async (req, res) => {
  try {
    const asset = await assetBorrowedController.returnAssetBorrowed(req.params.id, req.body);
    res.json({ success: true, data: asset });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Update asset borrowed
router.put('/:id', async (req, res) => {
  try {
    const asset = await assetBorrowedController.updateAssetBorrowed(req.params.id, req.body);
    res.json({ success: true, data: asset });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete asset borrowed
router.delete('/:id', async (req, res) => {
  try {
    const asset = await assetBorrowedController.deleteAssetBorrowed(req.params.id);
    res.json({ success: true, data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get pending assets
router.get('/pending/list', async (req, res) => {
  try {
    const assets = await assetBorrowedController.getPendingAssets();
    res.json({ success: true, data: assets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
