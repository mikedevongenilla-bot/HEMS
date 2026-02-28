import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function getAllDeliveries(filters = {}) {
  const deliveries = await prisma.delivery.findMany({
    include: { item: true },
    orderBy: { date: 'desc' },
  });

  // Filter by item if provided
  if (filters.itemId) {
    return deliveries.filter((d) => d.itemId === filters.itemId);
  }

  // Search by item name or code
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return deliveries.filter(
      (d) =>
        d.item.itemName.toLowerCase().includes(searchLower) ||
        d.item.itemCode.toLowerCase().includes(searchLower) ||
        (d.supplierRemarks && d.supplierRemarks.toLowerCase().includes(searchLower))
    );
  }

  // Get last 15 days by default
  if (!filters.skipDateFilter) {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
    return deliveries.filter((d) => d.date >= fifteenDaysAgo);
  }

  return deliveries;
}

export async function getDeliveryById(id) {
  return await prisma.delivery.findUnique({
    where: { id },
    include: { item: true },
  });
}

export async function updateDelivery(id, data) {
  return await prisma.delivery.update({
    where: { id },
    data: {
      quantityDelivered: data.quantityDelivered || undefined,
      supplierRemarks: data.supplierRemarks || undefined,
      date: data.date ? new Date(data.date) : undefined,
    },
  });
}

export async function deleteDelivery(id) {
  const delivery = await prisma.delivery.findUnique({
    where: { id },
  });

  if (!delivery) {
    throw new Error('Delivery not found');
  }

  // Update inventory to reverse the delivery
  const item = await prisma.inventoryItem.findUnique({
    where: { id: delivery.itemId },
  });

  await prisma.inventoryItem.update({
    where: { id: delivery.itemId },
    data: {
      actualQuantity: Math.max(0, item.actualQuantity - delivery.quantityDelivered),
    },
  });

  return await prisma.delivery.delete({
    where: { id },
  });
}

export async function getDeliveriesByDateRange(startDate, endDate) {
  return await prisma.delivery.findMany({
    where: {
      date: {
        gte: new Date(startDate),
        lte: new Date(endDate),
      },
    },
    include: { item: true },
    orderBy: { date: 'desc' },
  });
}

export async function getRecentlyDeliveredItems(days = 15) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return await prisma.delivery.findMany({
    where: {
      date: {
        gte: startDate,
      },
    },
    include: { item: true },
    orderBy: { date: 'desc' },
  });
}
