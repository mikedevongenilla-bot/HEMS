import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function createTransaction(data) {
  const transaction = await prisma.transaction.create({
    data: {
      itemId: data.itemId,
      type: data.type, // IN or OUT
      quantity: data.quantity,
      remarks: data.remarks || null,
      requestedBy: data.requestedBy,
      date: data.date ? new Date(data.date) : new Date(),
    },
  });

  // Update inventory quantity
  const item = await prisma.inventoryItem.findUnique({
    where: { id: data.itemId },
  });

  if (data.type === 'IN') {
    await prisma.inventoryItem.update({
      where: { id: data.itemId },
      data: {
        actualQuantity: item.actualQuantity + data.quantity,
      },
    });
  } else if (data.type === 'OUT') {
    const newQuantity = Math.max(0, item.actualQuantity - data.quantity);
    await prisma.inventoryItem.update({
      where: { id: data.itemId },
      data: {
        actualQuantity: newQuantity,
      },
    });
  }

  return transaction;
}

export async function getAllTransactions(filters = {}) {
  const transactions = await prisma.transaction.findMany({
    include: { item: true },
    orderBy: { date: 'desc' },
    take: filters.limit || 100,
  });

  // Filter by type if provided
  if (filters.type) {
    return transactions.filter((t) => t.type === filters.type);
  }

  // Search by item name or code
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return transactions.filter(
      (t) =>
        t.item.itemName.toLowerCase().includes(searchLower) ||
        t.item.itemCode.toLowerCase().includes(searchLower) ||
        (t.remarks && t.remarks.toLowerCase().includes(searchLower))
    );
  }

  return transactions;
}

export async function getTransactionById(id) {
  return await prisma.transaction.findUnique({
    where: { id },
    include: { item: true },
  });
}

export async function updateTransaction(id, data) {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { item: true },
    });

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // If quantity is being changed, adjust inventory accordingly
    if (data.quantity && data.quantity !== transaction.quantity) {
      const quantityDifference = data.quantity - transaction.quantity;

      if (transaction.type === 'IN') {
        // For IN transactions, add the difference
        await prisma.inventoryItem.update({
          where: { id: transaction.itemId },
          data: {
            actualQuantity: transaction.item.actualQuantity + quantityDifference,
          },
        });
      } else if (transaction.type === 'OUT') {
        // For OUT transactions, subtract the difference
        const newQuantity = Math.max(0, transaction.item.actualQuantity - quantityDifference);
        await prisma.inventoryItem.update({
          where: { id: transaction.itemId },
          data: {
            actualQuantity: newQuantity,
          },
        });
      }
    }

    return await prisma.transaction.update({
      where: { id },
      data: {
        remarks: data.remarks !== undefined ? data.remarks : undefined,
        quantity: data.quantity || undefined,
      },
      include: { item: true },
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    throw error;
  }
}

export async function deleteTransaction(id) {
  try {
    // Get the transaction before deleting to reverse inventory changes
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { item: true },
    });

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Reverse the inventory adjustment
    if (transaction.type === 'IN') {
      // If it was an IN transaction, subtract the quantity back
      await prisma.inventoryItem.update({
        where: { id: transaction.itemId },
        data: {
          actualQuantity: Math.max(0, transaction.item.actualQuantity - transaction.quantity),
        },
      });
    } else if (transaction.type === 'OUT') {
      // If it was an OUT transaction, add the quantity back
      await prisma.inventoryItem.update({
        where: { id: transaction.itemId },
        data: {
          actualQuantity: transaction.item.actualQuantity + transaction.quantity,
        },
      });
    }

    // Now delete the transaction
    return await prisma.transaction.delete({
      where: { id },
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    throw error;
  }
}

export async function getTransactionsByDateRange(startDate, endDate) {
  return await prisma.transaction.findMany({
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
