import { Request, Response, NextFunction } from 'express';
import { Category } from '../models';
import { success, paginatedSuccess, notFound, error as resError } from '../utils/response';
import { ValidationError, NotFoundError } from '../utils/errors';
import { Op } from 'sequelize';

export const getCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 10, status, parentId, keyword } = req.query;
    const where: any = {};

    if (status !== undefined) {
      where.status = status === 'true';
    }

    if (parentId) {
      where.parentId = parentId;
    }

    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { slug: { [Op.like]: `%${keyword}%` } },
      ];
    }

    const { count, rows } = await Category.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['sort', 'ASC'], ['createdAt', 'DESC']],
      include: [
        { model: Category, as: 'parent', attributes: ['id', 'name'] },
      ],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取栏目列表成功');
  } catch (err) {
    next(err);
  }
};

export const getAllCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await Category.findAll({
      where: { status: true },
      order: [['sort', 'ASC'], ['createdAt', 'DESC']],
    });

    const buildTree = (items: Category[], parentId: string | null = null): any[] => {
      return items
        .filter(item => item.parentId === parentId)
        .map(item => ({
          ...item.toJSON(),
          children: buildTree(items, item.id),
        }));
    };

    const tree = buildTree(categories);

    return success(res, tree, '获取所有栏目成功');
  } catch (err) {
    next(err);
  }
};

export const getCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id, {
      include: [
        { model: Category, as: 'parent', attributes: ['id', 'name'] },
        { model: Category, as: 'children' },
      ],
    });

    if (!category) {
      return next(new NotFoundError('栏目不存在'));
    }

    return success(res, category, '获取栏目详情成功');
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, slug, parentId, description, sort = 0, status = true } = req.body;

    if (!name || !slug) {
      return next(new ValidationError('栏目名称和标识不能为空'));
    }

    const existingSlug = await Category.findOne({ where: { slug } });
    if (existingSlug) {
      return next(new ValidationError('栏目标识已存在'));
    }

    if (parentId) {
      const parent = await Category.findByPk(parentId);
      if (!parent) {
        return next(new ValidationError('父级栏目不存在'));
      }
    }

    const category = await Category.create({
      name,
      slug,
      parentId,
      description,
      sort,
      status,
    });

    return success(res, category, '创建栏目成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updateCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, slug, parentId, description, sort, status } = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return next(new NotFoundError('栏目不存在'));
    }

    if (parentId && parentId === id) {
      return next(new ValidationError('不能将自己设为父级栏目'));
    }

    if (slug && slug !== category.slug) {
      const existingSlug = await Category.findOne({ where: { slug } });
      if (existingSlug) {
        return next(new ValidationError('栏目标识已存在'));
      }
    }

    if (parentId) {
      const parent = await Category.findByPk(parentId);
      if (!parent) {
        return next(new ValidationError('父级栏目不存在'));
      }
    }

    await category.update({
      name,
      slug,
      parentId,
      description,
      sort,
      status,
    });

    return success(res, category, '更新栏目成功');
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id);
    if (!category) {
      return next(new NotFoundError('栏目不存在'));
    }

    const children = await Category.count({ where: { parentId: id } });
    if (children > 0) {
      return next(new ValidationError('该栏目下存在子栏目，无法删除'));
    }

    await category.destroy();

    return success(res, null, '删除栏目成功');
  } catch (err) {
    next(err);
  }
};
