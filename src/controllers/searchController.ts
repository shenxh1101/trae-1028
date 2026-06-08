import { Request, Response, NextFunction } from 'express';
import { Article, Category } from '../models';
import { success, paginatedSuccess } from '../utils/response';
import { ValidationError } from '../utils/errors';
import { ArticleStatus } from '../types';
import { Op, Sequelize } from 'sequelize';

export const searchArticles = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 10, keyword, tag, categoryId, status, startDate, endDate, sortBy = 'relevance' } = req.query;

    if (!keyword && !tag) {
      return next(new ValidationError('请提供搜索关键词或标签'));
    }

    const where: any = {
      status: status || ArticleStatus.PUBLISHED,
    };

    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } },
        { summary: { [Op.like]: `%${keyword}%` } },
      ];
    }

    if (tag) {
      where.tags = { [Op.like]: `%${tag}%` };
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (startDate || endDate) {
      where.publishTime = {};
      if (startDate) {
        where.publishTime[Op.gte] = new Date(startDate as string);
      }
      if (endDate) {
        where.publishTime[Op.lte] = new Date(endDate as string);
      }
    }

    let order: any = [['publishTime', 'DESC']];
    if (sortBy === 'viewCount') {
      order = [['viewCount', 'DESC']];
    } else if (sortBy === 'newest') {
      order = [['publishTime', 'DESC']];
    } else if (sortBy === 'oldest') {
      order = [['publishTime', 'ASC']];
    }

    const { count, rows } = await Article.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      attributes: { exclude: ['content'] },
    });

    const items = rows.map(article => {
      const articleJson = article.toJSON();
      let relevanceScore = 0;
      if (keyword) {
        const keywordStr = keyword as string;
        if (article.title.includes(keywordStr)) relevanceScore += 10;
        if (article.summary?.includes(keywordStr)) relevanceScore += 5;
      }
      return {
        ...articleJson,
        relevanceScore,
      };
    });

    if (sortBy === 'relevance' && keyword) {
      items.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }

    return paginatedSuccess(res, items, count, Number(page), Number(pageSize), '搜索成功');
  } catch (err) {
    next(err);
  }
};

export const searchByTag = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tag } = req.params;
    const { page = 1, pageSize = 10 } = req.query;

    if (!tag) {
      return next(new ValidationError('请提供标签'));
    }

    const where: any = {
      status: ArticleStatus.PUBLISHED,
      tags: { [Op.like]: `%${tag}%` },
    };

    const { count, rows } = await Article.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['publishTime', 'DESC']],
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      attributes: { exclude: ['content'] },
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), `获取标签"${tag}"的文章成功`);
  } catch (err) {
    next(err);
  }
};

export const getHotTags = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit = 20 } = req.query;

    const articles = await Article.findAll({
      where: { status: ArticleStatus.PUBLISHED },
      attributes: ['tags'],
      raw: true,
    });

    const tagCount: Record<string, number> = {};
    articles.forEach(article => {
      if (article.tags && article.tags.length > 0) {
        const tags = article.tags.split(',');
        tags.forEach(tag => {
          const trimmedTag = tag.trim();
          if (trimmedTag) {
            tagCount[trimmedTag] = (tagCount[trimmedTag] || 0) + 1;
          }
        });
      }
    });

    const sortedTags = Object.entries(tagCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, Number(limit));

    return success(res, sortedTags, '获取热门标签成功');
  } catch (err) {
    next(err);
  }
};

export const getSuggestions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { keyword, limit = 10 } = req.query;

    if (!keyword) {
      return next(new ValidationError('请提供搜索关键词'));
    }

    const articles = await Article.findAll({
      where: {
        status: ArticleStatus.PUBLISHED,
        title: { [Op.like]: `%${keyword}%` },
      },
      limit: Number(limit),
      attributes: ['id', 'title', 'slug', 'publishTime'],
      order: [['publishTime', 'DESC']],
    });

    const categories = await Category.findAll({
      where: {
        status: true,
        name: { [Op.like]: `%${keyword}%` },
      },
      limit: 5,
      attributes: ['id', 'name', 'slug'],
    });

    return success(
      res,
      {
        articles,
        categories,
      },
      '获取搜索建议成功'
    );
  } catch (err) {
    next(err);
  }
};
