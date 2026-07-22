import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Mini ERP + CRM Portal database...');

  // Clear existing records
  await prisma.stockLog.deleteMany();
  await prisma.salesChallan.deleteMany();
  await prisma.customerNote.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Create Users for all 4 required roles
  const admin = await prisma.user.create({
    data: {
      name: 'Alex Rivera (Admin)',
      email: 'admin@erp.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  });

  const sales = await prisma.user.create({
    data: {
      name: 'Sarah Connor (Sales Executive)',
      email: 'sales@erp.com',
      password: hashedPassword,
      role: 'SALES'
    }
  });

  const warehouse = await prisma.user.create({
    data: {
      name: 'Marcus Vance (Warehouse Manager)',
      email: 'warehouse@erp.com',
      password: hashedPassword,
      role: 'WAREHOUSE'
    }
  });

  const accounts = await prisma.user.create({
    data: {
      name: 'Diana Prince (Accounts Specialist)',
      email: 'accounts@erp.com',
      password: hashedPassword,
      role: 'ACCOUNTS'
    }
  });

  console.log('✅ Created Users for 4 roles: Admin, Sales, Warehouse, Accounts.');

  // 2. Create Sample Customers
  const customer1 = await prisma.customer.create({
    data: {
      name: 'Rajesh Sharma',
      mobile: '+91 98765 43210',
      email: 'rajesh@apexdistributors.com',
      businessName: 'Apex Wholesale & Distributors',
      gstNumber: '27AABCU9603R1ZM',
      customerType: 'DISTRIBUTOR',
      address: 'Plot 45, Industrial Zone Phase 2, Mumbai, MH',
      status: 'ACTIVE',
      followUpDate: '2026-08-01',
      notes: 'Key distributor for Western region. Monthly bulk requirement.'
    }
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: 'Anita Desai',
      mobile: '+91 98123 45678',
      email: 'anita@metroretail.com',
      businessName: 'Metro Supermart Chain',
      gstNumber: '07AAACM4821K1ZN',
      customerType: 'WHOLESALE',
      address: '12 Commercial Complex, Connaught Place, New Delhi, DL',
      status: 'ACTIVE',
      followUpDate: '2026-07-28',
      notes: 'Requested product catalog and revised payment terms.'
    }
  });

  const customer3 = await prisma.customer.create({
    data: {
      name: 'Vikram Patel',
      mobile: '+91 97234 56789',
      email: 'vikram@pateltraders.in',
      businessName: 'Patel Electronics & Hardware',
      gstNumber: '24AABCP1120Q1ZS',
      customerType: 'RETAIL',
      address: 'Shop 8, Station Road, Ahmedabad, GJ',
      status: 'LEAD',
      followUpDate: '2026-07-25',
      notes: 'New lead from Trade Expo. Interested in bulk LED monitors.'
    }
  });

  const customer4 = await prisma.customer.create({
    data: {
      name: 'Sunil Verma',
      mobile: '+91 96345 67890',
      email: 'sunil@vermasupply.com',
      businessName: 'Verma Logistics & Supplies',
      gstNumber: null,
      customerType: 'RETAIL',
      address: '44 MG Road, Bengaluru, KA',
      status: 'INACTIVE',
      followUpDate: null,
      notes: 'Account suspended pending clear clearance of past dues.'
    }
  });

  console.log('✅ Created Sample Customers across Lead, Active, Inactive states.');

  // Add Customer Follow-up Notes
  await prisma.customerNote.createMany({
    data: [
      {
        customerId: customer1.id,
        note: 'Held quarterly business review call. Agreed to extend credit limit to 45 days.',
        createdByUserId: sales.id
      },
      {
        customerId: customer2.id,
        note: 'Sent quotation for 500 units of Wireless Scanners.',
        createdByUserId: sales.id
      },
      {
        customerId: customer3.id,
        note: 'Followed up via phone. Scheduled product demo for coming Friday.',
        createdByUserId: sales.id
      }
    ]
  });

  // 3. Create Sample Products & Stock Levels
  const prod1 = await prisma.product.create({
    data: {
      name: 'Industrial Barcode Scanner 2D',
      sku: 'PRD-SCN-001',
      category: 'Electronics',
      unitPrice: 4500.0,
      currentStock: 120,
      minStockAlert: 20,
      location: 'Rack A-12, Main Warehouse'
    }
  });

  const prod2 = await prisma.product.create({
    data: {
      name: 'Thermal Receipt Printer 80mm',
      sku: 'PRD-PRN-002',
      category: 'Electronics',
      unitPrice: 6200.0,
      currentStock: 15, // LOW STOCK ALERT (min 25)
      minStockAlert: 25,
      location: 'Rack B-04, Main Warehouse'
    }
  });

  const prod3 = await prisma.product.create({
    data: {
      name: 'Heavy Duty Packaging Tape (Box of 36)',
      sku: 'PRD-TAP-003',
      category: 'Packaging',
      unitPrice: 1200.0,
      currentStock: 250,
      minStockAlert: 50,
      location: 'Pallet Zone C-1'
    }
  });

  const prod4 = await prisma.product.create({
    data: {
      name: 'Ergonomic Warehouse Dispatch Desk',
      sku: 'PRD-FUR-004',
      category: 'Furniture',
      unitPrice: 14500.0,
      currentStock: 4, // CRITICAL LOW STOCK (min 10)
      minStockAlert: 10,
      location: 'Furniture Depot West'
    }
  });

  const prod5 = await prisma.product.create({
    data: {
      name: 'Digital Weighing Scale 150kg',
      sku: 'PRD-SCL-005',
      category: 'Equipment',
      unitPrice: 8900.0,
      currentStock: 45,
      minStockAlert: 10,
      location: 'Rack D-08'
    }
  });

  console.log('✅ Created Sample Products & Inventory Stock levels.');

  // Create Stock Movement Logs for initial intake
  await prisma.stockLog.createMany({
    data: [
      {
        productId: prod1.id,
        quantityChanged: 150,
        movementType: 'IN',
        reason: 'Initial purchase order stock intake PO-9012',
        createdByUserId: warehouse.id
      },
      {
        productId: prod1.id,
        quantityChanged: 30,
        movementType: 'OUT',
        reason: 'Dispatch for Order #8812',
        createdByUserId: warehouse.id
      },
      {
        productId: prod2.id,
        quantityChanged: 15,
        movementType: 'IN',
        reason: 'Supplier delivery batch #44',
        createdByUserId: warehouse.id
      },
      {
        productId: prod4.id,
        quantityChanged: 4,
        movementType: 'IN',
        reason: 'Assembly complete',
        createdByUserId: warehouse.id
      }
    ]
  });

  // 4. Create Sample Sales Challans
  const itemSnapshot1 = [
    {
      productId: prod1.id,
      name: prod1.name,
      sku: prod1.sku,
      category: prod1.category,
      unitPrice: prod1.unitPrice,
      quantity: 10,
      total: prod1.unitPrice * 10
    },
    {
      productId: prod3.id,
      name: prod3.name,
      sku: prod3.sku,
      category: prod3.category,
      unitPrice: prod3.unitPrice,
      quantity: 5,
      total: prod3.unitPrice * 5
    }
  ];

  await prisma.salesChallan.create({
    data: {
      challanNumber: 'SCH-2026-0001',
      customerId: customer1.id,
      customerSnapshot: JSON.stringify({
        id: customer1.id,
        name: customer1.name,
        mobile: customer1.mobile,
        email: customer1.email,
        businessName: customer1.businessName,
        gstNumber: customer1.gstNumber,
        customerType: customer1.customerType,
        address: customer1.address
      }),
      itemsSnapshot: JSON.stringify(itemSnapshot1),
      totalQuantity: 15,
      totalAmount: prod1.unitPrice * 10 + prod3.unitPrice * 5,
      status: 'CONFIRMED',
      createdByUserId: sales.id
    }
  });

  const itemSnapshot2 = [
    {
      productId: prod2.id,
      name: prod2.name,
      sku: prod2.sku,
      category: prod2.category,
      unitPrice: prod2.unitPrice,
      quantity: 2,
      total: prod2.unitPrice * 2
    }
  ];

  await prisma.salesChallan.create({
    data: {
      challanNumber: 'SCH-2026-0002',
      customerId: customer2.id,
      customerSnapshot: JSON.stringify({
        id: customer2.id,
        name: customer2.name,
        mobile: customer2.mobile,
        email: customer2.email,
        businessName: customer2.businessName,
        gstNumber: customer2.gstNumber,
        customerType: customer2.customerType,
        address: customer2.address
      }),
      itemsSnapshot: JSON.stringify(itemSnapshot2),
      totalQuantity: 2,
      totalAmount: prod2.unitPrice * 2,
      status: 'DRAFT',
      createdByUserId: sales.id
    }
  });

  console.log('✅ Created Sample Sales Challans.');
  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
