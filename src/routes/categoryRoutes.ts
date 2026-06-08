import { Router } from 'express';
import {
  getCategories,
  getAllCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { operationLogMiddleware } from '../middleware/operationLog';
import { UserRole } from '../types';

const router = Router();

router.get('/tree', getAllCategories);
router.get('/', getCategories);
router.get('/:id', getCategory);

router.use(authMiddleware);
router.post(
  '/',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('create', 'category'),
  createCategory
);
router.put(
  '/:id',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('update', 'category'),
  updateCategory
);
router.delete(
  '/:id',
  roleMiddleware(UserRole.ADMIN),
  operationLogMiddleware('delete', 'category'),
  deleteCategory
);

export default router;
