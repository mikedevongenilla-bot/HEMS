import express from 'express';
import * as dashboardController from '../controllers/dashboard.js';

const router = express.Router();

// Get dashboard data
router.get('/', async (req, res) => {
  try {
    console.log('Fetching dashboard data...');
    const data = await dashboardController.getDashboardData();
    console.log('Dashboard data fetched successfully');
    res.json({ success: true, data });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get stock trend
router.get('/stock-trend', async (req, res) => {
  try {
    const { days = 15 } = req.query;
    const data = await dashboardController.getStockTrend(parseInt(days));
    res.json({ success: true, data });
  } catch (error) {
    console.error('Stock trend error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
