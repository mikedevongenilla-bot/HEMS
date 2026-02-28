import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export async function createInventoryItem(data) {
  try {
    console.log('Processing create with data:', {
      itemCode: data.itemCode,
      itemName: data.itemName,
      category: data.category,
      reorderLevel: parseInt(data.reorderLevel),
      quantityDelivered: parseInt(data.quantityDelivered),
    });

    // Validate required fields
    if (!data.itemCode || !data.itemName || !data.category) {
      throw new Error('Missing required fields: itemCode, itemName, category');
    }

    // Check for duplicate item code or name
    const existing = await prisma.inventoryItem.findFirst({
      where: {
        OR: [{ itemCode: data.itemCode }, { itemName: data.itemName }],
      },
    });

    if (existing) {
      throw new Error(`Duplicate item: code "${data.itemCode}" or name "${data.itemName}" already exists`);
    }

    const reorderLevel = parseInt(data.reorderLevel) || 10;
    const quantityDelivered = parseInt(data.quantityDelivered) || 0;

    console.log('Creating item with values:', {
      reorderLevel,
      quantityDelivered,
      date: data.date,
    });

    const item = await prisma.inventoryItem.create({
      data: {
        itemCode: data.itemCode,
        itemName: data.itemName,
        category: data.category,
        reorderLevel: reorderLevel,
        photoUrl: data.photoUrl || null,
        actualQuantity: quantityDelivered,
      },
    });

    console.log('Item created:', item.id);

    // Create delivery record if quantity provided
    if (quantityDelivered > 0) {
      try {
        const deliveryDate = data.date ? new Date(data.date) : new Date();
        console.log('Creating delivery with date:', deliveryDate);
        
        await prisma.delivery.create({
          data: {
            itemId: item.id,
            quantityDelivered: quantityDelivered,
            date: deliveryDate,
          },
        });
        console.log('Delivery created successfully');
      } catch (deliveryError) {
        console.error('Delivery creation error:', deliveryError.message);
        throw deliveryError;
      }
    }

    // Create a transaction (stock log) for the delivered quantity
    if (quantityDelivered > 0) {
      try {
        await prisma.transaction.create({
          data: {
            itemId: item.id,
            type: 'IN',
            quantity: quantityDelivered,
            date: data.date ? new Date(data.date) : new Date(),
            remarks: data.remarks || 'Initial delivery',
            requestedBy: data.requestedBy || 'System',
          },
        });
        console.log('Transaction (stock log) created successfully');
      } catch (txError) {
        console.error('Transaction creation error:', txError.message);
        throw txError;
      }
    }

    return item;
  } catch (error) {
    console.error('Create inventory item error:', error.message);
    console.error('Full error:', error);
    throw error;
  }
}

export async function getAllInventoryItems(filters = {}) {
  const items = await prisma.inventoryItem.findMany({
    include: {
      deliveries: {
        orderBy: { date: 'desc' },
        take: 1,
      },
      transactions: {
        orderBy: { date: 'desc' },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Filter by category if provided
  if (filters.category) {
    return items.filter((item) => item.category === filters.category);
  }

  // Search by name or code
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return items.filter(
      (item) =>
        item.itemName.toLowerCase().includes(searchLower) ||
        item.itemCode.toLowerCase().includes(searchLower)
    );
  }

  return items;
}

export async function getInventoryItemById(id) {
  return await prisma.inventoryItem.findUnique({
    where: { id },
    include: {
      deliveries: { orderBy: { date: 'desc' } },
      transactions: { orderBy: { date: 'desc' } },
      orderRequests: { orderBy: { dateRequested: 'desc' } },
    },
  });
}

export async function updateInventoryItem(id, data) {
  return await prisma.inventoryItem.update({
    where: { id },
    data: {
      itemName: data.itemName || undefined,
      category: data.category || undefined,
      reorderLevel: data.reorderLevel || undefined,
      photoUrl: data.photoUrl || undefined,
      financeProcessing:
        typeof data.financeProcessing === 'boolean'
          ? data.financeProcessing
          : undefined,
      actualQuantity:
        typeof data.actualQuantity === 'number'
          ? data.actualQuantity
          : undefined,
    },
  });
}

export async function deleteInventoryItem(id) {
  return await prisma.inventoryItem.delete({
    where: { id },
  });
}

export async function getLowStockItems() {
  const items = await prisma.inventoryItem.findMany({
    where: {
      actualQuantity: {
        lte: prisma.inventoryItem.fields.reorderLevel,
      },
    },
    orderBy: { actualQuantity: 'asc' },
  });

  return items.map((item) => ({
    ...item,
    stockStatus:
      item.actualQuantity === 0
        ? 'Out of Stock'
        : item.actualQuantity <= item.reorderLevel / 2
        ? 'Critical'
        : 'Low',
  }));
}
