import { Router } from 'express';
import authRoutes from './authRoutes';
import categoryRoutes from './categoryRoutes';
import articleRoutes from './articleRoutes';
import mediaRoutes from './mediaRoutes';
import pageBlockRoutes from './pageBlockRoutes';
import searchRoutes from './searchRoutes';
import operationLogRoutes from './operationLogRoutes';
import { success } from '../utils/response';

const router = Router();

router.get('/health', (req, res) => {
  success(res, { status: 'ok', timestamp: new Date().toISOString() }, '服务运行正常');
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/articles', articleRoutes);
router.use('/media', mediaRoutes);
router.use('/page-blocks', pageBlockRoutes);
router.use('/search', searchRoutes);
router.use('/operation-logs', operationLogRoutes);

export default router;
