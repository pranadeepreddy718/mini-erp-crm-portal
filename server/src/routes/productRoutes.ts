import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  adjustStock,
  getStockLogs
} from '../controllers/productController';
import { authenticateJWT, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateJWT);

router.get('/stock-logs/all', getStockLogs);
router.get('/', getProducts);
router.get('/:id', getProductById);

// Admin and Warehouse roles can manage inventory and adjust stock
router.post('/', requireRole(['ADMIN', 'WAREHOUSE']), createProduct);
router.put('/:id', requireRole(['ADMIN', 'WAREHOUSE']), updateProduct);
router.post('/:id/stock', requireRole(['ADMIN', 'WAREHOUSE']), adjustStock);

export default router;
