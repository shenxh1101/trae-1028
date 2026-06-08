import { Router } from 'express';
import {
  getPageBlocks,
  getPageBlocksByPage,
  getPageBlock,
  createPageBlock,
  updatePageBlock,
  deletePageBlock,
  batchUpdatePageBlocks,
} from '../controllers/pageBlockController';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { operationLogMiddleware } from '../middleware/operationLog';
import { UserRole } from '../types';

const router = Router();

router.get('/page/:page', getPageBlocksByPage);
router.get('/:id', getPageBlock);
router.get('/', getPageBlocks);

router.use(authMiddleware);
router.post(
  '/',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('create', 'pageBlock'),
  createPageBlock
);
router.put(
  '/batch',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('batchUpdate', 'pageBlock'),
  batchUpdatePageBlocks
);
router.put(
  '/:id',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('update', 'pageBlock'),
  updatePageBlock
);
router.delete(
  '/:id',
  roleMiddleware(UserRole.ADMIN),
  operationLogMiddleware('delete', 'pageBlock'),
  deletePageBlock
);

export default router;
