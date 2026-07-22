import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/authMiddleware';

// GET /api/products - List products with search, low-stock filter, category filter, pagination
export const getProducts = async (req: AuthRequest, res: Response) => {
  try {
    const { search, category, lowStockOnly, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    if (category) {
      where.category = category as string;
    }

    if (search) {
      const q = (search as string).trim();
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { location: { contains: q } }
      ];
    }

    // Prisma filter for low stock is easier after fetch or raw, or we can fetch all and calculate or use Prisma query if applicable.
    let products = await prisma.product.findMany({
      where,
      orderBy: { name: 'asc' }
    });

    if (lowStockOnly === 'true') {
      products = products.filter(p => p.currentStock <= p.minStockAlert);
    }

    const total = products.length;
    const paginated = products.slice(skip, skip + limitNum);

    return res.json({
      products: paginated,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return res.status(500).json({ message: 'Internal server error fetching products.' });
  }
};

// GET /api/products/:id - Single product details
export const getProductById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        stockLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { createdBy: { select: { name: true, email: true } } }
        }
      }
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({ product });
  } catch (error) {
    console.error('Error fetching product detail:', error);
    return res.status(500).json({ message: 'Failed to fetch product details.' });
  }
};

// POST /api/products - Create product
export const createProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { name, sku, category, unitPrice, currentStock, minStockAlert, location } = req.body;

    if (!name || !sku || !category || unitPrice === undefined || currentStock === undefined || minStockAlert === undefined || !location) {
      return res.status(400).json({ message: 'All product fields (name, sku, category, unitPrice, currentStock, minStockAlert, location) are required.' });
    }

    const existingSku = await prisma.product.findUnique({
      where: { sku: sku.trim().toUpperCase() }
    });

    if (existingSku) {
      return res.status(400).json({ message: `Product with SKU '${sku}' already exists.` });
    }

    const initialStock = parseInt(currentStock, 10);
    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        category: category.trim(),
        unitPrice: parseFloat(unitPrice),
        currentStock: initialStock,
        minStockAlert: parseInt(minStockAlert, 10),
        location: location.trim()
      }
    });

    // Create initial stock movement log if initialStock > 0
    if (initialStock > 0 && req.user) {
      await prisma.stockLog.create({
        data: {
          productId: product.id,
          quantityChanged: initialStock,
          movementType: 'IN',
          reason: 'Initial stock intake upon product creation',
          createdByUserId: req.user.id
        }
      });
    }

    return res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    console.error('Error creating product:', error);
    return res.status(500).json({ message: 'Failed to create product.' });
  }
};

// PUT /api/products/:id - Edit product
export const updateProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, category, unitPrice, minStockAlert, location } = req.body;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : existing.name,
        category: category !== undefined ? category.trim() : existing.category,
        unitPrice: unitPrice !== undefined ? parseFloat(unitPrice) : existing.unitPrice,
        minStockAlert: minStockAlert !== undefined ? parseInt(minStockAlert, 10) : existing.minStockAlert,
        location: location !== undefined ? location.trim() : existing.location
      }
    });

    return res.json({ message: 'Product updated successfully', product: updated });
  } catch (error) {
    console.error('Error updating product:', error);
    return res.status(500).json({ message: 'Failed to update product.' });
  }
};

// POST /api/products/:id/stock - Manual Stock Movement (IN or OUT)
export const adjustStock = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { quantity, movementType, reason } = req.body; // movementType: 'IN' | 'OUT'

    if (!quantity || !movementType || !reason) {
      return res.status(400).json({ message: 'Please provide quantity, movementType (IN or OUT), and reason.' });
    }

    const qtyNum = parseInt(quantity, 10);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive integer.' });
    }

    const moveType = movementType.toUpperCase();
    if (moveType !== 'IN' && moveType !== 'OUT') {
      return res.status(400).json({ message: 'movementType must be either IN or OUT.' });
    }

    if (!req.user) {
      return res.status(401).json({ message: 'User context required.' });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (moveType === 'OUT' && product.currentStock < qtyNum) {
      return res.status(400).json({
        message: `Insufficient stock! Requested OUT: ${qtyNum}, but current available stock for '${product.name}' is ${product.currentStock}.`
      });
    }

    const newStock = moveType === 'IN' ? product.currentStock + qtyNum : product.currentStock - qtyNum;

    // Use Prisma transaction to update stock & add log atomically
    const [updatedProduct, newLog] = await prisma.$transaction([
      prisma.product.update({
        where: { id },
        data: { currentStock: newStock }
      }),
      prisma.stockLog.create({
        data: {
          productId: id,
          quantityChanged: qtyNum,
          movementType: moveType,
          reason: reason.trim(),
          createdByUserId: req.user.id
        },
        include: { createdBy: { select: { name: true, email: true } } }
      })
    ]);

    return res.json({
      message: `Stock successfully adjusted (${moveType} ${qtyNum}). New stock: ${newStock}`,
      product: updatedProduct,
      log: newLog
    });
  } catch (error) {
    console.error('Error adjusting stock:', error);
    return res.status(500).json({ message: 'Failed to adjust stock.' });
  }
};

// GET /api/products/stock-logs/all - Get all stock movement logs
export const getStockLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { productId, movementType, limit = '50' } = req.query;
    const limitNum = parseInt(limit as string, 10) || 50;

    const where: any = {};
    if (productId) where.productId = productId as string;
    if (movementType) where.movementType = (movementType as string).toUpperCase();

    const logs = await prisma.stockLog.findMany({
      where,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, sku: true } },
        createdBy: { select: { name: true, email: true, role: true } }
      }
    });

    return res.json({ logs });
  } catch (error) {
    console.error('Error fetching stock logs:', error);
    return res.status(500).json({ message: 'Failed to fetch stock movement logs.' });
  }
};
