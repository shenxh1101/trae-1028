import { Router } from 'express';
import {
  searchArticles,
  searchByTag,
  getHotTags,
  getSuggestions,
} from '../controllers/searchController';

const router = Router();

router.get('/articles', searchArticles);
router.get('/tag/:tag', searchByTag);
router.get('/hot-tags', getHotTags);
router.get('/suggestions', getSuggestions);

export default router;
