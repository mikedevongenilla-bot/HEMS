import express from 'express';
import * as deliveryController from '../controllers/delivery.js';

const router = express.Router();

// Get all deliveries
router.get('/', async (req, res) => {
  try {
    const deliveries = await deliveryController.getAllDeliveries(req.query);
    res.json({ success: true, data: deliveries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get delivery by ID
router.get('/:id', async (req, res) => {
  try {
    const delivery = await deliveryController.getDeliveryById(req.params.id);
    if (!delivery) {
      return res.status(404).json({ success: false, message: 'Delivery not found' });
    }
    res.json({ success: true, data: delivery });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update delivery
router.put('/:id', async (req, res) => {
  try {
    const delivery = await deliveryController.updateDelivery(req.params.id, req.body);
    res.json({ success: true, data: delivery });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete delivery
router.delete('/:id', async (req, res) => {
  try {
    const delivery = await deliveryController.deleteDelivery(req.params.id);
    res.json({ success: true, data: delivery });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get deliveries by date range
router.get('/range/date-range', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const deliveries = await deliveryController.getDeliveriesByDateRange(startDate, endDate);
    res.json({ success: true, data: deliveries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get recently delivered items
router.get('/recent/list', async (req, res) => {
  try {
    const { days = 15 } = req.query;
    const items = await deliveryController.getRecentlyDeliveredItems(parseInt(days));
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
