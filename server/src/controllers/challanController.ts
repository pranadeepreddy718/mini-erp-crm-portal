import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/authMiddleware';

interface LineItemInput {
  productId: string;
  quantity: number;
}

// Generate unique sequential Challan number (SCH-2026-0001)
const generateChallanNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const count = await prisma.salesChallan.count();
  const nextNum = (count + 1).toString().padStart(4, '0');
  return `SCH-${year}-${nextNum}`;
};

// GET /api/challans - List sales challans
export const getChallans = async (req: AuthRequest, res: Response) => {
  try {
    const { status, customerId, search, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status) where.status = (status as string).toUpperCase();
    if (customerId) where.customerId = customerId as string;
    if (search) {
      const q = (search as string).trim();
      where.OR = [
        { challanNumber: { contains: q } },
        { customerSnapshot: { contains: q } }
      ];
    }

    const [total, challans] = await Promise.all([
      prisma.salesChallan.count({ where }),
      prisma.salesChallan.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true, businessName: true, email: true, mobile: true } },
          createdBy: { select: { name: true, email: true, role: true } }
        }
      })
    ]);

    return res.json({
      challans: challans.map(c => ({
        ...c,
        customerSnapshot: JSON.parse(c.customerSnapshot),
        itemsSnapshot: JSON.parse(c.itemsSnapshot)
      })),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching sales challans:', error);
    return res.status(500).json({ message: 'Failed to fetch sales challans.' });
  }
};

// GET /api/challans/:id - Single challan detail
export const getChallanById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const challan = await prisma.salesChallan.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    if (!challan) {
      return res.status(404).json({ message: 'Sales Challan not found.' });
    }

    return res.json({
      challan: {
        ...challan,
        customerSnapshot: JSON.parse(challan.customerSnapshot),
        itemsSnapshot: JSON.parse(challan.itemsSnapshot)
      }
    });
  } catch (error) {
    console.error('Error fetching challan details:', error);
    return res.status(500).json({ message: 'Failed to fetch challan details.' });
  }
};

// POST /api/challans - Create new Sales Challan (Draft or Confirmed)
export const createChallan = async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, items, status = 'DRAFT' } = req.body;
    const initialStatus = (status as string).toUpperCase();

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Customer ID and non-empty items array are required.' });
    }

    if (!req.user) {
      return res.status(401).json({ message: 'User context required.' });
    }

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      return res.status(404).json({ message: 'Selected customer does not exist.' });
    }

    // Fetch product details for snapshot and stock validation
    const productIds = items.map((i: LineItemInput) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } }
    });

    const productMap = new Map(products.map(p => [p.id, p]));

    // Build line item snapshot & compute totals
    let totalQuantity = 0;
    let totalAmount = 0;
    const itemSnapshots: any[] = [];
    const stockShortages: string[] = [];

    for (const item of items as LineItemInput[]) {
      const prod = productMap.get(item.productId);
      if (!prod) {
        return res.status(400).json({ message: `Product ID '${item.productId}' not found in database.` });
      }

      const qty = parseInt(item.quantity as any, 10);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ message: `Invalid quantity '${item.quantity}' for product '${prod.name}'.` });
      }

      // Check stock availability if confirming immediately
      if (initialStatus === 'CONFIRMED' && prod.currentStock < qty) {
        stockShortages.push(`'${prod.name}' (SKU: ${prod.sku}) - Requested: ${qty}, Available Stock: ${prod.currentStock}`);
      }

      const lineTotal = prod.unitPrice * qty;
      totalQuantity += qty;
      totalAmount += lineTotal;

      itemSnapshots.push({
        productId: prod.id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        unitPrice: prod.unitPrice,
        quantity: qty,
        total: lineTotal
      });
    }

    // Return stock error if stock insufficient
    if (stockShortages.length > 0) {
      return res.status(400).json({
        message: 'Cannot confirm Challan! Insufficient stock for the following items:',
        details: stockShortages
      });
    }

    const challanNumber = await generateChallanNumber();
    const customerSnapshotJson = JSON.stringify({
      id: customer.id,
      name: customer.name,
      mobile: customer.mobile,
      email: customer.email,
      businessName: customer.businessName,
      gstNumber: customer.gstNumber,
      customerType: customer.customerType,
      address: customer.address
    });
    const itemsSnapshotJson = JSON.stringify(itemSnapshots);

    // If DRAFT, simply create record
    if (initialStatus !== 'CONFIRMED') {
      const challan = await prisma.salesChallan.create({
        data: {
          challanNumber,
          customerId: customer.id,
          customerSnapshot: customerSnapshotJson,
          itemsSnapshot: itemsSnapshotJson,
          totalQuantity,
          totalAmount,
          status: 'DRAFT',
          createdByUserId: req.user.id
        }
      });

      return res.status(201).json({
        message: 'Sales Challan created as DRAFT successfully',
        challan: {
          ...challan,
          customerSnapshot: JSON.parse(challan.customerSnapshot),
          itemsSnapshot: JSON.parse(challan.itemsSnapshot)
        }
      });
    }

    // If CONFIRMED, perform atomic transaction: create challan, reduce product stock, add stock logs
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Confirmed Challan
      const challan = await tx.salesChallan.create({
        data: {
          challanNumber,
          customerId: customer.id,
          customerSnapshot: customerSnapshotJson,
          itemsSnapshot: itemsSnapshotJson,
          totalQuantity,
          totalAmount,
          status: 'CONFIRMED',
          createdByUserId: req.user!.id
        }
      });

      // 2. Reduce stock for each product & create stock logs
      for (const line of itemSnapshots) {
        await tx.product.update({
          where: { id: line.productId },
          data: { currentStock: { decrement: line.quantity } }
        });

        await tx.stockLog.create({
          data: {
            productId: line.productId,
            quantityChanged: line.quantity,
            movementType: 'OUT',
            reason: `Sales Challan Confirmation (${challanNumber})`,
            createdByUserId: req.user!.id
          }
        });
      }

      return challan;
    });

    return res.status(201).json({
      message: 'Sales Challan CONFIRMED & Stock updated successfully!',
      challan: {
        ...result,
        customerSnapshot: JSON.parse(result.customerSnapshot),
        itemsSnapshot: JSON.parse(result.itemsSnapshot)
      }
    });
  } catch (error) {
    console.error('Error creating sales challan:', error);
    return res.status(500).json({ message: 'Failed to create sales challan.' });
  }
};

// PUT /api/challans/:id/status - Update Challan status (Draft -> Confirmed / Cancelled)
export const updateChallanStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const targetStatus = (status as string).toUpperCase();

    if (!['CONFIRMED', 'CANCELLED'].includes(targetStatus)) {
      return res.status(400).json({ message: 'Target status must be CONFIRMED or CANCELLED.' });
    }

    if (!req.user) {
      return res.status(401).json({ message: 'User context required.' });
    }

    const challan = await prisma.salesChallan.findUnique({ where: { id } });
    if (!challan) {
      return res.status(404).json({ message: 'Sales Challan not found.' });
    }

    if (challan.status === targetStatus) {
      return res.status(400).json({ message: `Challan is already in '${targetStatus}' status.` });
    }

    if (challan.status === 'CONFIRMED' && targetStatus === 'CANCELLED') {
      // Revert stock if cancelling a confirmed challan
      const items = JSON.parse(challan.itemsSnapshot);
      await prisma.$transaction(async (tx) => {
        await tx.salesChallan.update({
          where: { id },
          data: { status: 'CANCELLED' }
        });

        for (const line of items) {
          await tx.product.update({
            where: { id: line.productId },
            data: { currentStock: { increment: line.quantity } }
          });

          await tx.stockLog.create({
            data: {
              productId: line.productId,
              quantityChanged: line.quantity,
              movementType: 'IN',
              reason: `Sales Challan Cancellation (${challan.challanNumber})`,
              createdByUserId: req.user!.id
            }
          });
        }
      });

      return res.json({ message: `Challan ${challan.challanNumber} CANCELLED and stock restored successfully.` });
    }

    if (challan.status === 'DRAFT' && targetStatus === 'CONFIRMED') {
      const items = JSON.parse(challan.itemsSnapshot);
      const productIds = items.map((i: any) => i.productId);
      const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
      const productMap = new Map(products.map(p => [p.id, p]));

      const stockShortages: string[] = [];
      for (const line of items) {
        const prod = productMap.get(line.productId);
        if (!prod || prod.currentStock < line.quantity) {
          stockShortages.push(`'${line.name}' - Required: ${line.quantity}, Available: ${prod ? prod.currentStock : 0}`);
        }
      }

      if (stockShortages.length > 0) {
        return res.status(400).json({
          message: 'Cannot confirm Challan due to insufficient inventory:',
          details: stockShortages
        });
      }

      await prisma.$transaction(async (tx) => {
        await tx.salesChallan.update({
          where: { id },
          data: { status: 'CONFIRMED' }
        });

        for (const line of items) {
          await tx.product.update({
            where: { id: line.productId },
            data: { currentStock: { decrement: line.quantity } }
          });

          await tx.stockLog.create({
            data: {
              productId: line.productId,
              quantityChanged: line.quantity,
              movementType: 'OUT',
              reason: `Sales Challan Confirmation (${challan.challanNumber})`,
              createdByUserId: req.user!.id
            }
          });
        }
      });

      return res.json({ message: `Challan ${challan.challanNumber} CONFIRMED and stock updated successfully!` });
    }

    const updated = await prisma.salesChallan.update({
      where: { id },
      data: { status: targetStatus }
    });

    return res.json({ message: `Challan status updated to ${targetStatus}`, challan: updated });
  } catch (error) {
    console.error('Error updating challan status:', error);
    return res.status(500).json({ message: 'Failed to update challan status.' });
  }
};
