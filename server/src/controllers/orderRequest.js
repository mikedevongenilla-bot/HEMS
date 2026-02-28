import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function createOrderRequest(data) {
  const orderRequest = await prisma.orderRequest.create({
    data: {
      itemId: data.itemId,
      quantityRequested: data.quantityRequested,
      status: 'Pending',
      dateRequested: data.dateRequested ? new Date(data.dateRequested) : new Date(),
    },
  });

  return orderRequest;
}

export async function getAllOrderRequests(filters = {}) {
  const orderRequests = await prisma.orderRequest.findMany({
    include: { item: true },
    orderBy: { dateRequested: 'desc' },
  });

  // Filter by status if provided
  if (filters.status) {
    return orderRequests.filter((or) => or.status === filters.status);
  }

  // Search by item name or code
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return orderRequests.filter(
      (or) =>
        or.item.itemName.toLowerCase().includes(searchLower) ||
        or.item.itemCode.toLowerCase().includes(searchLower)
    );
  }

  return orderRequests;
}

export async function getOrderRequestById(id) {
  return await prisma.orderRequest.findUnique({
    where: { id },
    include: { item: true },
  });
}

export async function updateOrderRequest(id, data) {
  return await prisma.orderRequest.update({
    where: { id },
    data: {
      quantityRequested: data.quantityRequested || undefined,
      quantityDelivered: data.quantityDelivered || undefined,
      status: data.status || undefined,
      financeProcessing:
        typeof data.financeProcessing === 'boolean'
          ? data.financeProcessing
          : undefined,
    },
    include: { item: true },
  });
}

export async function deliverOrderRequest(id, quantityDelivered, supplierRemarks = null, documentUrl = null) {
  const orderRequest = await prisma.orderRequest.findUnique({
    where: { id },
    include: { item: true },
  });

  if (!orderRequest) {
    throw new Error('Order request not found');
  }

  // Calculate new delivered quantity
  const newQuantityDelivered = orderRequest.quantityDelivered + quantityDelivered;
  const isPartial = newQuantityDelivered < orderRequest.quantityRequested;
  const isCompleted = newQuantityDelivered >= orderRequest.quantityRequested;

  // Determine new status
  let newStatus = 'Pending';
  if (isCompleted) {
    newStatus = 'Completed';
  } else if (newQuantityDelivered > 0) {
    newStatus = 'Partial';
  }

  // Create delivery record
  let delivery;
  const deliveryData = {
    itemId: orderRequest.itemId,
    quantityDelivered,
    supplierRemarks: supplierRemarks || null,
    date: new Date(),
  };

  // Try to include documentUrl; if Prisma client was not regenerated, it may reject unknown arg
  try {
    const createData = { ...deliveryData };
    if (documentUrl) createData.documentUrl = documentUrl;
    delivery = await prisma.delivery.create({ data: createData });
  } catch (err) {
    // If unknown argument error for documentUrl, retry without it and then set via raw SQL
    if (String(err.message).includes('Unknown argument') && documentUrl) {
      delivery = await prisma.delivery.create({ data: deliveryData });
      try {
        await prisma.$executeRaw`
          UPDATE "Delivery"
          SET "documentUrl" = ${documentUrl}, "updatedAt" = ${new Date()}
          WHERE "id" = ${delivery.id}
        `;
      } catch (rawErr) {
        // ignore raw update error but log
        console.error('Failed raw update documentUrl:', rawErr);
      }
    } else {
      throw err;
    }
  }

  // Update inventory
  const updatedItem = await prisma.inventoryItem.update({
    where: { id: orderRequest.itemId },
    data: {
      actualQuantity: orderRequest.item.actualQuantity + quantityDelivered,
    },
  });

  // Create transaction record
  await prisma.transaction.create({
    data: {
      itemId: orderRequest.itemId,
      type: 'IN',
      quantity: quantityDelivered,
      remarks: `Delivery from Order #${orderRequest.id}`,
      requestedBy: 'System',
      date: new Date(),
    },
  });

  // Update order request
  const updatedOrderRequest = await prisma.orderRequest.update({
    where: { id },
    data: {
      quantityDelivered: newQuantityDelivered,
      status: newStatus,
    },
  });

  return {
    orderRequest: updatedOrderRequest,
    delivery,
    inventory: updatedItem,
  };
}

export async function deleteOrderRequest(id) {
  return await prisma.orderRequest.delete({
    where: { id },
  });
}
