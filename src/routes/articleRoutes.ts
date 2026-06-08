import { Router } from 'express';
import {
  getArticles,
  getPublishedArticles,
  getArticle,
  getArticleBySlug,
  createDraft,
  updateDraft,
  submitForReview,
  approveArticle,
  rejectArticle,
  withdrawArticle,
  deleteArticle,
  getVersionHistory,
  getVersionDiff,
  restoreVersion,
  getAuditLogs,
} from '../controllers/articleController';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { operationLogMiddleware } from '../middleware/operationLog';
import { UserRole } from '../types';

const router = Router();

router.get('/published', getPublishedArticles);
router.get('/slug/:slug', getArticleBySlug);
router.get('/:id', getArticle);
router.get('/', getArticles);

router.use(authMiddleware);

router.post('/draft', operationLogMiddleware('createDraft', 'article'), createDraft);
router.put('/draft/:id', operationLogMiddleware('updateDraft', 'article'), updateDraft);
router.post('/:id/submit', operationLogMiddleware('submit', 'article'), submitForReview);

router.post(
  '/:id/approve',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('approve', 'article'),
  approveArticle
);
router.post(
  '/:id/reject',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('reject', 'article'),
  rejectArticle
);
router.post(
  '/:id/withdraw',
  roleMiddleware(UserRole.ADMIN, UserRole.EDITOR),
  operationLogMiddleware('withdraw', 'article'),
  withdrawArticle
);

router.get('/:id/versions', getVersionHistory);
router.get('/:id/versions/diff/:version1/:version2', getVersionDiff);
router.post('/:id/versions/restore/:version', operationLogMiddleware('restoreVersion', 'article'), restoreVersion);

router.get('/:id/audit-logs', getAuditLogs);

router.delete('/:id', roleMiddleware(UserRole.ADMIN), operationLogMiddleware('delete', 'article'), deleteArticle);

export default router;
