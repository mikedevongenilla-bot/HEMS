import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function createAsset(data) {
  return await prisma.asset.create({
    data: {
      itemCode: data.itemCode,
      itemName: data.itemName,
      quantity: data.quantity || 0,
    },
  });
}

export async function getAllAssets(filters = {}) {
  const assets = await prisma.asset.findMany({ orderBy: { createdAt: 'desc' } });
  if (filters.search) {
    const s = filters.search.toLowerCase();
    return assets.filter((a) => a.itemName.toLowerCase().includes(s) || a.itemCode.toLowerCase().includes(s));
  }
  return assets;
}

export async function getAssetById(id) {
  return await prisma.asset.findUnique({ where: { id } });
}

export async function updateAsset(id, data) {
  return await prisma.asset.update({
    where: { id },
    data: {
      itemName: data.itemName || undefined,
      quantity: typeof data.quantity === 'number' ? data.quantity : undefined,
    },
  });
}

export async function deleteAsset(id) {
  return await prisma.asset.delete({ where: { id } });
}
