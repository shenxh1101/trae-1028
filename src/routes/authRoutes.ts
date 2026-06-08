import { Router } from 'express';
import { login, getCurrentUser, changePassword } from '../controllers/authController';
import { authMiddleware } from '../middleware/auth';
import { operationLogMiddleware } from '../middleware/operationLog';

const router = Router();

router.post('/login', operationLogMiddleware('login', 'auth'), login);
router.get('/me', authMiddleware, getCurrentUser);
router.put('/password', authMiddleware, operationLogMiddleware('changePassword', 'auth'), changePassword);

export default router;
