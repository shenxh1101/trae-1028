import { Request, Response, NextFunction } from 'express';
import { PageBlock } from '../models';
import { success, paginatedSuccess } from '../utils/response';
import { ValidationError, NotFoundError } from '../utils/errors';
import { Op } from 'sequelize';

export const getPageBlocks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 20, page: pageName, type, status } = req.query;
    const where: any = {};

    if (pageName && pageName !== '1') {
      where.page = pageName;
    }

    if (type) {
      where.type = type;
    }

    if (status !== undefined) {
      where.status = status === 'true';
    }

    const { count, rows } = await PageBlock.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['sort', 'ASC'], ['createdAt', 'DESC']],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取页面块列表成功');
  } catch (err) {
    next(err);
  }
};

export const getPageBlocksByPage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page } = req.params;

    const blocks = await PageBlock.findAll({
      where: {
        page,
        status: true,
      },
      order: [['sort', 'ASC']],
    });

    const result: Record<string, any> = {};
    blocks.forEach(block => {
      result[block.key] = {
        id: block.id,
        name: block.name,
        type: block.type,
        content: block.content,
        sort: block.sort,
      };
    });

    return success(res, result, '获取页面块数据成功');
  } catch (err) {
    next(err);
  }
};

export const getPageBlock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const block = await PageBlock.findByPk(id);
    if (!block) {
      return next(new NotFoundError('页面块不存在'));
    }

    return success(res, block, '获取页面块详情成功');
  } catch (err) {
    next(err);
  }
};

export const createPageBlock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, key, type, content, page = 'default', sort = 0, status = true } = req.body;

    if (!name || !key || !type || !content) {
      return next(new ValidationError('名称、标识、类型和内容不能为空'));
    }

    const existing = await PageBlock.findOne({
      where: { key, page },
    });
    if (existing) {
      return next(new ValidationError('该页面下已存在相同标识的页面块'));
    }

    const block = await PageBlock.create({
      name,
      key,
      type,
      content,
      page,
      sort,
      status,
    });

    return success(res, block, '创建页面块成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updatePageBlock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, key, type, content, page, sort, status } = req.body;

    const block = await PageBlock.findByPk(id);
    if (!block) {
      return next(new NotFoundError('页面块不存在'));
    }

    if (key && page && (key !== block.key || page !== block.page)) {
      const existing = await PageBlock.findOne({
        where: { key, page },
      });
      if (existing && existing.id !== id) {
        return next(new ValidationError('该页面下已存在相同标识的页面块'));
      }
    }

    await block.update({
      name,
      key,
      type,
      content,
      page,
      sort,
      status,
    });

    return success(res, block, '更新页面块成功');
  } catch (err) {
    next(err);
  }
};

export const deletePageBlock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const block = await PageBlock.findByPk(id);
    if (!block) {
      return next(new NotFoundError('页面块不存在'));
    }

    await block.destroy();

    return success(res, null, '删除页面块成功');
  } catch (err) {
    next(err);
  }
};

export const batchUpdatePageBlocks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blocks } = req.body;

    if (!Array.isArray(blocks) || blocks.length === 0) {
      return next(new ValidationError('请提供要更新的页面块数据'));
    }

    const results = [];
    for (const blockData of blocks) {
      const { id, ...updateData } = blockData;
      if (id) {
        const block = await PageBlock.findByPk(id);
        if (block) {
          await block.update(updateData);
          results.push(block);
        }
      } else {
        const newBlock = await PageBlock.create(updateData);
        results.push(newBlock);
      }
    }

    return success(res, results, '批量更新页面块成功');
  } catch (err) {
    next(err);
  }
};
