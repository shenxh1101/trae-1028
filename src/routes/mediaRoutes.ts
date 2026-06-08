import { Router } from 'express';
import {
  uploadMedia,
  getMediaList,
  getMedia,
  deleteMedia,
} from '../controllers/mediaController';
import { authMiddleware } from '../middleware/auth';
import { operationLogMiddleware } from '../middleware/operationLog';
import { upload } from '../config/upload';

const router = Router();

router.get('/', getMediaList);
router.get('/:id', getMedia);

router.use(authMiddleware);
router.post(
  '/upload',
  upload.single('file'),
  operationLogMiddleware('upload', 'media'),
  uploadMedia
);
router.delete('/:id', operationLogMiddleware('delete', 'media'), deleteMedia);

export default router;
