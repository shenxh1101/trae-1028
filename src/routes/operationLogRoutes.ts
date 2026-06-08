import { Router } from 'express';
import {
  getOperationLogs,
  getMyOperationLogs,
  getOperationLog,
} from '../controllers/operationLogController';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authMiddleware);
router.get('/mine', getMyOperationLogs);
router.get('/:id', roleMiddleware(UserRole.ADMIN), getOperationLog);
router.get('/', roleMiddleware(UserRole.ADMIN), getOperationLogs);

export default router;
