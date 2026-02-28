import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.delivery.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.orderRequest.deleteMany();
  await prisma.assetBorrowed.deleteMany();
  await prisma.inventoryItem.deleteMany();

  console.log('Creating sample inventory items...');

  // Create sample inventory items
  const items = await prisma.inventoryItem.createMany({
    data: [
      {
        itemCode: 'EM001',
        itemName: 'Motor - 3HP',
        category: 'Electro Mech',
        actualQuantity: 5,
        reorderLevel: 3,
        photoUrl: null,
      },
      {
        itemCode: 'EM002',
        itemName: 'Pump - Centrifugal',
        category: 'Electro Mech',
        actualQuantity: 2,
        reorderLevel: 5,
        photoUrl: null,
      },
      {
        itemCode: 'AC001',
        itemName: 'Compressor Unit',
        category: 'AC Tech',
        actualQuantity: 8,
        reorderLevel: 4,
        photoUrl: null,
      },
      {
        itemCode: 'AC002',
        itemName: 'Condenser Coil',
        category: 'AC Tech',
        actualQuantity: 12,
        reorderLevel: 6,
        photoUrl: null,
      },
      {
        itemCode: 'KT001',
        itemName: 'Stainless Steel Pan',
        category: 'Kitchen Tech',
        actualQuantity: 15,
        reorderLevel: 8,
        photoUrl: null,
      },
      {
        itemCode: 'KT002',
        itemName: 'Commercial Oven',
        category: 'Kitchen Tech',
        actualQuantity: 1,
        reorderLevel: 2,
        photoUrl: null,
      },
      {
        itemCode: 'AV001',
        itemName: 'Projector Bulb',
        category: 'AV Tech',
        actualQuantity: 0,
        reorderLevel: 5,
        photoUrl: null,
      },
      {
        itemCode: 'PT001',
        itemName: 'Industrial Paint (20L)',
        category: 'Plant Tech',
        actualQuantity: 10,
        reorderLevel: 5,
        photoUrl: null,
      },
      {
        itemCode: 'PL001',
        itemName: 'Copper Pipe (1 inch)',
        category: 'Plumber',
        actualQuantity: 20,
        reorderLevel: 10,
        photoUrl: null,
      },
      {
        itemCode: 'PL002',
        itemName: 'Brass Valve',
        category: 'Plumber',
        actualQuantity: 7,
        reorderLevel: 8,
        photoUrl: null,
      },
    ],
  });

  console.log('Creating sample transactions...');

  // Get all items
  const allItems = await prisma.inventoryItem.findMany();

  // Create sample transactions
  for (let i = 0; i < 5; i++) {
    const randomItem = allItems[Math.floor(Math.random() * allItems.length)];
    const date = new Date();
    date.setDate(date.getDate() - i);

    await prisma.transaction.create({
      data: {
        itemId: randomItem.id,
        type: Math.random() > 0.5 ? 'IN' : 'OUT',
        quantity: Math.floor(Math.random() * 10) + 1,
        remarks: 'Sample transaction',
        requestedBy: 'System Admin',
        date,
      },
    });
  }

  console.log('Creating sample deliveries...');

  // Create sample deliveries
  for (let i = 0; i < 8; i++) {
    const randomItem = allItems[Math.floor(Math.random() * allItems.length)];
    const date = new Date();
    date.setDate(date.getDate() - i);

    await prisma.delivery.create({
      data: {
        itemId: randomItem.id,
        quantityDelivered: Math.floor(Math.random() * 20) + 1,
        supplierRemarks: 'Quality checked and verified',
        date,
      },
    });
  }

  console.log('Creating sample order requests...');

  // Create sample order requests
  for (let i = 0; i < 5; i++) {
    const randomItem = allItems[Math.floor(Math.random() * allItems.length)];
    const status = ['Pending', 'Partial', 'Completed'][Math.floor(Math.random() * 3)];

    await prisma.orderRequest.create({
      data: {
        itemId: randomItem.id,
        quantityRequested: Math.floor(Math.random() * 50) + 10,
        quantityDelivered:
          status === 'Completed'
            ? Math.floor(Math.random() * 50) + 10
            : status === 'Partial'
            ? Math.floor(Math.random() * 25) + 1
            : 0,
        status,
        dateRequested: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log('Creating sample asset borrowed records...');

  // Create sample asset borrowed records
  for (let i = 0; i < 6; i++) {
    const randomItem = allItems[Math.floor(Math.random() * allItems.length)];
    const isReturned = Math.random() > 0.4;
    const dateBorrowed = new Date();
    dateBorrowed.setDate(dateBorrowed.getDate() - i);

    const dateReturned = isReturned ? new Date(dateBorrowed) : null;
    if (dateReturned) dateReturned.setHours(dateReturned.getHours() + 24);

    await prisma.assetBorrowed.create({
      data: {
        itemCode: randomItem.itemCode,
        itemName: randomItem.itemName,
        quantity: Math.floor(Math.random() * 5) + 1,
        dateBorrowed,
        dateReturned,
        timeBorrowed: `${Math.floor(Math.random() * 24)}:${Math.floor(Math.random() * 60)}`,
        timeReturned: isReturned ? `${Math.floor(Math.random() * 24)}:${Math.floor(Math.random() * 60)}` : null,
        borrowerName: ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Williams'][
          Math.floor(Math.random() * 4)
        ],
        departmentName: ['Engineering', 'Maintenance', 'Operations', 'Facilities'][
          Math.floor(Math.random() * 4)
        ],
        returnedStatus: isReturned ? 'Returned' : 'Pending',
      },
    });
  }

  console.log('Seed data created successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
