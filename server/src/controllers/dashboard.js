import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function getDashboardData() {
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const twooDaysAgo = new Date(startOfToday);
  twooDaysAgo.setDate(twooDaysAgo.getDate() - 2);

  const fifteenDaysAgo = new Date(startOfToday);
  fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

  // Get all items with stock status
  const allItems = await prisma.inventoryItem.findMany({
    include: {
      transactions: { orderBy: { date: 'desc' }, take: 5 },
      deliveries: { orderBy: { date: 'desc' }, take: 5 },
    },
  });

  // Get low stock items
  const lowStockItems = allItems
    .filter((item) => item.actualQuantity <= item.reorderLevel)
    .map((item) => ({
      id: item.id,
      itemCode: item.itemCode,
      itemName: item.itemName,
      actualQuantity: item.actualQuantity,
      reorderLevel: item.reorderLevel,
      category: item.category,
      stockStatus:
        item.actualQuantity === 0 ? 'Out of Stock' : item.actualQuantity <= item.reorderLevel / 2 ? 'Critical' : 'Low',
    }))
    .sort((a, b) => a.actualQuantity - b.actualQuantity);

  // Get stock trend (last 15 days)
  const stockTrendData = [];
  for (let i = 14; i >= 0; i--) {
    const date = new Date(startOfToday);
    date.setDate(date.getDate() - i);
    const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];

    const deliveriesOnDate = await prisma.delivery.findMany({
      where: {
        date: {
          gte: date,
          lt: nextDate,
        },
      },
    });

    const transactionsOnDate = await prisma.transaction.findMany({
      where: {
        date: {
          gte: date,
          lt: nextDate,
        },
        type: 'OUT',
      },
    });

    const totalDelivered = deliveriesOnDate.reduce((sum, d) => sum + d.quantityDelivered, 0);
    const totalUsed = transactionsOnDate.reduce((sum, t) => sum + t.quantity, 0);

    stockTrendData.push({
      date: dateStr,
      delivered: totalDelivered,
      used: totalUsed,
    });
  }

  // Get recently delivered items
  const recentlyDeliveredItems = await prisma.delivery.findMany({
    where: {
      date: {
        gte: fifteenDaysAgo,
      },
    },
    include: { item: true },
    orderBy: { date: 'desc' },
  });

  // Get stock log (last 2 days)
  const stockLog = await prisma.transaction.findMany({
    where: {
      date: {
        gte: twooDaysAgo,
      },
    },
    include: { item: true },
    orderBy: { date: 'desc' },
    take: 50,
  });

  // Get delivery history (last 15 days)
  const deliveryHistory = await prisma.delivery.findMany({
    where: {
      date: {
        gte: fifteenDaysAgo,
      },
    },
    include: { item: true },
    orderBy: { date: 'desc' },
    take: 50,
  });

  // Get highest to lowest stock chart data
  const highestToLowestStock = allItems
    .map((item) => ({
      itemCode: item.itemCode,
      itemName: item.itemName,
      quantity: item.actualQuantity,
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  // Get category distribution (count and total quantity per category)
  const categoryStats = {};
  allItems.forEach((item) => {
    if (!categoryStats[item.category]) {
      categoryStats[item.category] = { itemCount: 0, totalQuantity: 0 };
    }
    categoryStats[item.category].itemCount += 1;
    categoryStats[item.category].totalQuantity += item.actualQuantity;
  });

  const categoryDistribution = Object.entries(categoryStats)
    .map(([category, stats]) => ({
      category,
      itemCount: stats.itemCount,
      totalQuantity: stats.totalQuantity,
    }))
    .sort((a, b) => b.totalQuantity - a.totalQuantity);

  // Get pending orders count
  const pendingOrdersCount = await prisma.orderRequest.count({
    where: {
      status: 'Pending',
    },
  });

  // Get total deliveries count (last 30 days)
  const thirtyDaysAgo = new Date(startOfToday);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentDeliveriesCount = await prisma.delivery.count({
    where: {
      date: {
        gte: thirtyDaysAgo,
      },
    },
  });

  // Get total stock value (sum of all quantities)
  const totalStockQuantity = allItems.reduce((sum, item) => sum + item.actualQuantity, 0);

  // Get assets borrowed count
  const assetsBorrowedCount = await prisma.assetBorrowed.count({
    where: {
      returnedStatus: 'Pending',
    },
  });

  return {
    summary: {
      totalItems: allItems.length,
      lowStockCount: lowStockItems.length,
      outOfStockCount: lowStockItems.filter((item) => item.stockStatus === 'Out of Stock').length,
      pendingOrders: pendingOrdersCount,
      recentDeliveries: recentDeliveriesCount,
      totalStockQuantity,
      assetsBorrowed: assetsBorrowedCount,
    },
    lowStockItems,
    stockTrendData,
    recentlyDeliveredItems: recentlyDeliveredItems.slice(0, 10),
    stockLog: stockLog.slice(0, 20),
    deliveryHistory: deliveryHistory.slice(0, 15),
    highestToLowestStock,
    categoryDistribution,
  };
}

export async function getStockTrend(days = 15) {
  const trendData = [];
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(startOfToday);
    date.setDate(date.getDate() - i);
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const deliveries = await prisma.delivery.findMany({
      where: {
        date: {
          gte: date,
          lt: nextDate,
        },
      },
    });

    const transactions = await prisma.transaction.findMany({
      where: {
        date: {
          gte: date,
          lt: nextDate,
        },
      },
    });

    const totalIn = deliveries.reduce((sum, d) => sum + d.quantityDelivered, 0);
    const totalOut = transactions
      .filter((t) => t.type === 'OUT')
      .reduce((sum, t) => sum + t.quantity, 0);

    trendData.push({
      date: date.toISOString().split('T')[0],
      inbound: totalIn,
      outbound: totalOut,
      net: totalIn - totalOut,
    });
  }

  return trendData;
}
