import { Request, Response, NextFunction } from 'express';
import { Article, ArticleVersion, AuditLog, User, Category } from '../models';
import { success, paginatedSuccess } from '../utils/response';
import { ValidationError, NotFoundError, ForbiddenError } from '../utils/errors';
import { ArticleStatus, AuditAction, UserRole } from '../types';
import { Op } from 'sequelize';

const createVersion = async (article: Article, operatorId: string, changeLog?: string) => {
  await ArticleVersion.create({
    articleId: article.id,
    title: article.title,
    content: article.content,
    summary: article.summary,
    coverImage: article.coverImage,
    categoryId: article.categoryId,
    status: article.status,
    tags: article.tags,
    version: article.version,
    operatorId,
    changeLog,
  });
};

export const getArticles = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 10, status, categoryId, authorId, keyword, tag, startDate, endDate } = req.query;
    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (authorId) {
      where.authorId = authorId;
    }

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

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt[Op.gte] = new Date(startDate as string);
      }
      if (endDate) {
        where.createdAt[Op.lte] = new Date(endDate as string);
      }
    }

    const { count, rows } = await Article.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['createdAt', 'DESC']],
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname'] },
      ],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取文章列表成功');
  } catch (err) {
    next(err);
  }
};

export const getPublishedArticles = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 10, categoryId, keyword, tag } = req.query;
    const where: any = {
      status: ArticleStatus.PUBLISHED,
      publishTime: { [Op.lte]: new Date() },
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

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

    const { count, rows } = await Article.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['publishTime', 'DESC']],
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'author', attributes: ['id', 'nickname'] },
      ],
      attributes: { exclude: ['content'] },
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取已发布文章成功');
  } catch (err) {
    next(err);
  }
};

export const getArticle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const article = await Article.findByPk(id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname'] },
      ],
    });

    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.status !== ArticleStatus.PUBLISHED && !req.user) {
      return next(new NotFoundError('文章不存在'));
    }

    return success(res, article, '获取文章详情成功');
  } catch (err) {
    next(err);
  }
};

export const getArticleBySlug = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug } = req.params;

    const article = await Article.findOne({
      where: {
        slug,
        status: ArticleStatus.PUBLISHED,
        publishTime: { [Op.lte]: new Date() },
      },
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'author', attributes: ['id', 'nickname'] },
      ],
    });

    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    await article.increment('viewCount');

    return success(res, article, '获取文章详情成功');
  } catch (err) {
    next(err);
  }
};

export const createDraft = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { title, content, summary, coverImage, categoryId, tags, slug } = req.body;

    if (!title || !content || !categoryId) {
      return next(new ValidationError('标题、内容和栏目不能为空'));
    }

    const category = await Category.findByPk(categoryId);
    if (!category) {
      return next(new ValidationError('栏目不存在'));
    }

    if (slug) {
      const existingSlug = await Article.findOne({ where: { slug } });
      if (existingSlug) {
        return next(new ValidationError('文章标识已存在'));
      }
    }

    const article = await Article.create({
      title,
      content,
      summary,
      coverImage,
      categoryId,
      authorId: req.user.id,
      status: ArticleStatus.DRAFT,
      tags: tags || [],
      slug,
      version: 1,
    });

    await createVersion(article, req.user.id, '创建草稿');

    return success(res, article, '创建草稿成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updateDraft = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;
    const { title, content, summary, coverImage, categoryId, tags, slug, changeLog } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.authorId !== req.user.id && req.user.role !== UserRole.ADMIN && req.user.role !== UserRole.EDITOR) {
      return next(new ForbiddenError('您没有权限编辑此文章'));
    }

    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return next(new ValidationError('栏目不存在'));
      }
    }

    if (slug && slug !== article.slug) {
      const existingSlug = await Article.findOne({ where: { slug } });
      if (existingSlug) {
        return next(new ValidationError('文章标识已存在'));
      }
    }

    const newVersion = article.version + 1;

    await article.update({
      title,
      content,
      summary,
      coverImage,
      categoryId,
      tags,
      slug,
      version: newVersion,
      status: article.status === ArticleStatus.PUBLISHED ? ArticleStatus.DRAFT : article.status,
    });

    await createVersion(article, req.user.id, changeLog || '更新草稿');

    return success(res, article, '更新草稿成功');
  } catch (err) {
    next(err);
  }
};

export const submitForReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;
    const { remark } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.authorId !== req.user.id && req.user.role !== UserRole.ADMIN && req.user.role !== UserRole.EDITOR) {
      return next(new ForbiddenError('您没有权限提交此文章'));
    }

    if (article.status !== ArticleStatus.DRAFT && article.status !== ArticleStatus.REJECTED) {
      return next(new ValidationError('只有草稿或已拒绝状态的文章才能提交审核'));
    }

    const newVersion = article.version + 1;

    await article.update({
      status: ArticleStatus.PENDING,
      version: newVersion,
    });

    await createVersion(article, req.user.id, '提交审核');

    await AuditLog.create({
      articleId: article.id,
      action: AuditAction.SUBMIT,
      operatorId: req.user.id,
      remark,
    });

    return success(res, article, '提交审核成功');
  } catch (err) {
    next(err);
  }
};

export const approveArticle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;
    const { remark, scheduledTime } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.status !== ArticleStatus.PENDING) {
      return next(new ValidationError('只有待审核状态的文章才能审核'));
    }

    const publishTime = scheduledTime ? new Date(scheduledTime) : new Date();

    await article.update({
      status: ArticleStatus.PUBLISHED,
      publishTime,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : null,
    });

    await AuditLog.create({
      articleId: article.id,
      action: AuditAction.APPROVE,
      operatorId: req.user.id,
      remark,
    });

    return success(res, article, scheduledTime ? '定时发布设置成功' : '文章发布成功');
  } catch (err) {
    next(err);
  }
};

export const rejectArticle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;
    const { remark } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.status !== ArticleStatus.PENDING) {
      return next(new ValidationError('只有待审核状态的文章才能拒绝'));
    }

    await article.update({
      status: ArticleStatus.REJECTED,
    });

    await AuditLog.create({
      articleId: article.id,
      action: AuditAction.REJECT,
      operatorId: req.user.id,
      remark: remark || '未通过审核',
    });

    return success(res, article, '文章已拒绝');
  } catch (err) {
    next(err);
  }
};

export const withdrawArticle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;
    const { remark } = req.body;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.status !== ArticleStatus.PUBLISHED && article.status !== ArticleStatus.PENDING) {
      return next(new ValidationError('只能撤回已发布或待审核的文章'));
    }

    await article.update({
      status: ArticleStatus.WITHDRAWN,
    });

    await AuditLog.create({
      articleId: article.id,
      action: AuditAction.WITHDRAW,
      operatorId: req.user.id,
      remark,
    });

    return success(res, article, '文章已撤回');
  } catch (err) {
    next(err);
  }
};

export const deleteArticle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.authorId !== req.user.id && req.user.role !== UserRole.ADMIN) {
      return next(new ForbiddenError('您没有权限删除此文章'));
    }

    await ArticleVersion.destroy({ where: { articleId: id } });
    await AuditLog.destroy({ where: { articleId: id } });
    await article.destroy();

    return success(res, null, '删除文章成功');
  } catch (err) {
    next(err);
  }
};

export const getVersionHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    const versions = await ArticleVersion.findAll({
      where: { articleId: id },
      order: [['version', 'DESC']],
      include: [
        { model: User, as: 'operator', attributes: ['id', 'username', 'nickname'] },
      ],
    });

    return success(res, versions, '获取版本历史成功');
  } catch (err) {
    next(err);
  }
};

export const getVersionDiff = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, version1, version2 } = req.params;

    const v1 = await ArticleVersion.findOne({
      where: { articleId: id, version: Number(version1) },
    });

    const v2 = await ArticleVersion.findOne({
      where: { articleId: id, version: Number(version2) },
    });

    if (!v1 || !v2) {
      return next(new NotFoundError('指定的版本不存在'));
    }

    const diff = {
      version1: {
        version: v1.version,
        title: v1.title,
        summary: v1.summary,
        content: v1.content,
        coverImage: v1.coverImage,
        categoryId: v1.categoryId,
        status: v1.status,
        tags: v1.tags,
        createdAt: v1.createdAt,
      },
      version2: {
        version: v2.version,
        title: v2.title,
        summary: v2.summary,
        content: v2.content,
        coverImage: v2.coverImage,
        categoryId: v2.categoryId,
        status: v2.status,
        tags: v2.tags,
        createdAt: v2.createdAt,
      },
      changes: {
        title: v1.title !== v2.title,
        summary: v1.summary !== v2.summary,
        content: v1.content !== v2.content,
        coverImage: v1.coverImage !== v2.coverImage,
        categoryId: v1.categoryId !== v2.categoryId,
        status: v1.status !== v2.status,
        tags: JSON.stringify(v1.tags) !== JSON.stringify(v2.tags),
      },
    };

    return success(res, diff, '获取版本差异成功');
  } catch (err) {
    next(err);
  }
};

export const restoreVersion = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id, version } = req.params;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    if (article.authorId !== req.user.id && req.user.role !== UserRole.ADMIN && req.user.role !== UserRole.EDITOR) {
      return next(new ForbiddenError('您没有权限恢复此文章的版本'));
    }

    const targetVersion = await ArticleVersion.findOne({
      where: { articleId: id, version: Number(version) },
    });

    if (!targetVersion) {
      return next(new NotFoundError('指定的版本不存在'));
    }

    const newVersion = article.version + 1;

    await article.update({
      title: targetVersion.title,
      content: targetVersion.content,
      summary: targetVersion.summary,
      coverImage: targetVersion.coverImage,
      categoryId: targetVersion.categoryId,
      tags: targetVersion.tags,
      status: ArticleStatus.DRAFT,
      version: newVersion,
    });

    await createVersion(article, req.user.id, `恢复到版本 ${version}`);

    return success(res, article, '版本恢复成功');
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const article = await Article.findByPk(id);
    if (!article) {
      return next(new NotFoundError('文章不存在'));
    }

    const logs = await AuditLog.findAll({
      where: { articleId: id },
      order: [['createdAt', 'DESC']],
      include: [
        { model: User, as: 'operator', attributes: ['id', 'username', 'nickname'] },
      ],
    });

    return success(res, logs, '获取审核记录成功');
  } catch (err) {
    next(err);
  }
};
