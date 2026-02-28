import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function createAssetBorrowed(data) {
  const asset = await prisma.assetBorrowed.create({
    data: {
      itemCode: data.itemCode,
      itemName: data.itemName,
      quantity: data.quantity,
      timeBorrowed: data.timeBorrowed,
      borrowerName: data.borrowerName,
      departmentName: data.departmentName,
      dateBorrowed: data.dateBorrowed ? new Date(data.dateBorrowed) : new Date(),
      returnedStatus: 'Pending',
    },
  });

  return asset;
}

export async function getAllAssetsBorrowed(filters = {}) {
  const assets = await prisma.assetBorrowed.findMany({
    orderBy: { dateBorrowed: 'desc' },
  });

  // Filter by status if provided
  if (filters.status) {
    return assets.filter((a) => a.returnedStatus === filters.status);
  }

  // Search by item name or borrower name
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return assets.filter(
      (a) =>
        a.itemName.toLowerCase().includes(searchLower) ||
        a.itemCode.toLowerCase().includes(searchLower) ||
        a.borrowerName.toLowerCase().includes(searchLower) ||
        a.departmentName.toLowerCase().includes(searchLower)
    );
  }

  return assets;
}

export async function getAssetBorrowedById(id) {
  return await prisma.assetBorrowed.findUnique({
    where: { id },
  });
}

export async function returnAssetBorrowed(id, data) {
  const asset = await prisma.assetBorrowed.findUnique({
    where: { id },
  });

  if (!asset) {
    throw new Error('Asset borrowed record not found');
  }

  return await prisma.assetBorrowed.update({
    where: { id },
    data: {
      dateReturned: data.dateReturned ? new Date(data.dateReturned) : new Date(),
      timeReturned: data.timeReturned,
      returnedBy: data.returnedBy,
      returnedStatus: 'Returned',
    },
  });
}

export async function updateAssetBorrowed(id, data) {
  return await prisma.assetBorrowed.update({
    where: { id },
    data: {
      itemName: data.itemName || undefined,
      quantity: data.quantity || undefined,
      borrowerName: data.borrowerName || undefined,
      departmentName: data.departmentName || undefined,
    },
  });
}

export async function deleteAssetBorrowed(id) {
  return await prisma.assetBorrowed.delete({
    where: { id },
  });
}

export async function getPendingAssets() {
  return await prisma.assetBorrowed.findMany({
    where: { returnedStatus: 'Pending' },
    orderBy: { dateBorrowed: 'desc' },
  });
}
