import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/authMiddleware';

// GET /api/customers - List, search, filter, paginate customers
export const getCustomers = async (req: AuthRequest, res: Response) => {
  try {
    const { search, status, customerType, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    if (status) {
      where.status = (status as string).toUpperCase();
    }

    if (customerType) {
      where.customerType = (customerType as string).toUpperCase();
    }

    if (search) {
      const q = (search as string).trim();
      where.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
        { mobile: { contains: q } },
        { businessName: { contains: q } }
      ];
    }

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { updatedAt: 'desc' },
        include: {
          customerNotes: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: { createdBy: { select: { name: true } } }
          }
        }
      })
    ]);

    return res.json({
      customers,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return res.status(500).json({ message: 'Internal server error while fetching customers.' });
  }
};

// GET /api/customers/:id - Get detail of a specific customer
export const getCustomerById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        customerNotes: {
          orderBy: { createdAt: 'desc' },
          include: { createdBy: { select: { id: true, name: true, email: true } } }
        },
        salesChallans: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    return res.json({ customer });
  } catch (error) {
    console.error('Error fetching customer detail:', error);
    return res.status(500).json({ message: 'Failed to fetch customer detail.' });
  }
};

// POST /api/customers - Add customer
export const createCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } = req.body;

    if (!name || !mobile || !email || !businessName || !customerType || !address) {
      return res.status(400).json({ message: 'Please provide all required fields: name, mobile, email, businessName, customerType, address.' });
    }

    const customer = await prisma.customer.create({
      data: {
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        businessName: businessName.trim(),
        gstNumber: gstNumber ? gstNumber.trim() : null,
        customerType: customerType.toUpperCase().trim(),
        address: address.trim(),
        status: status ? status.toUpperCase().trim() : 'LEAD',
        followUpDate: followUpDate || null,
        notes: notes || null
      }
    });

    // If initial notes provided, create first customer note
    if (notes && req.user) {
      await prisma.customerNote.create({
        data: {
          customerId: customer.id,
          note: notes,
          createdByUserId: req.user.id
        }
      });
    }

    return res.status(201).json({ message: 'Customer created successfully', customer });
  } catch (error) {
    console.error('Error creating customer:', error);
    return res.status(500).json({ message: 'Failed to create customer.' });
  }
};

// PUT /api/customers/:id - Edit customer
export const updateCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } = req.body;

    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : existing.name,
        mobile: mobile !== undefined ? mobile.trim() : existing.mobile,
        email: email !== undefined ? email.trim() : existing.email,
        businessName: businessName !== undefined ? businessName.trim() : existing.businessName,
        gstNumber: gstNumber !== undefined ? (gstNumber ? gstNumber.trim() : null) : existing.gstNumber,
        customerType: customerType !== undefined ? customerType.toUpperCase().trim() : existing.customerType,
        address: address !== undefined ? address.trim() : existing.address,
        status: status !== undefined ? status.toUpperCase().trim() : existing.status,
        followUpDate: followUpDate !== undefined ? followUpDate : existing.followUpDate,
        notes: notes !== undefined ? notes : existing.notes
      }
    });

    return res.json({ message: 'Customer updated successfully', customer: updated });
  } catch (error) {
    console.error('Error updating customer:', error);
    return res.status(500).json({ message: 'Failed to update customer.' });
  }
};

// POST /api/customers/:id/notes - Add follow-up note
export const addCustomerNote = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { note, followUpDate } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({ message: 'Note text cannot be empty.' });
    }

    if (!req.user) {
      return res.status(401).json({ message: 'User context required.' });
    }

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const newNote = await prisma.customerNote.create({
      data: {
        customerId: id,
        note: note.trim(),
        createdByUserId: req.user.id
      },
      include: { createdBy: { select: { id: true, name: true, email: true } } }
    });

    // Optionally update followUpDate on customer
    if (followUpDate) {
      await prisma.customer.update({
        where: { id },
        data: { followUpDate }
      });
    }

    return res.status(201).json({ message: 'Note added successfully', note: newNote });
  } catch (error) {
    console.error('Error adding customer note:', error);
    return res.status(500).json({ message: 'Failed to add follow-up note.' });
  }
};
