import express from 'express';
import * as assetsController from '../controllers/assets.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const asset = await assetsController.createAsset(req.body);
    res.status(201).json({ success: true, data: asset });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const assets = await assetsController.getAllAssets(req.query);
    res.json({ success: true, data: assets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const asset = await assetsController.getAssetById(req.params.id);
    res.json({ success: true, data: asset });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const asset = await assetsController.updateAsset(req.params.id, req.body);
    res.json({ success: true, data: asset });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const asset = await assetsController.deleteAsset(req.params.id);
    res.json({ success: true, data: asset });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
