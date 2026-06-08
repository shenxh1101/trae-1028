import { Request, Response, NextFunction } from 'express';
import { Media } from '../models';
import { success, paginatedSuccess } from '../utils/response';
import { ValidationError, NotFoundError, ForbiddenError } from '../utils/errors';
import { config } from '../config/env';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { Op } from 'sequelize';

const getFileType = (mimeType: string): 'image' | 'video' | 'file' => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  return 'file';
};

export const uploadMedia = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    if (!req.file) {
      return next(new ValidationError('请选择要上传的文件'));
    }

    const file = req.file;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    
    if (!config.allowedImageTypes.includes(ext)) {
      fs.unlinkSync(file.path);
      return next(new ValidationError(`不支持的文件类型，仅支持: ${config.allowedImageTypes.join(', ')}`));
    }

    if (file.size > config.maxFileSize) {
      fs.unlinkSync(file.path);
      return next(new ValidationError(`文件大小不能超过 ${config.maxFileSize / 1024 / 1024}MB`));
    }

    const fileName = `${uuidv4()}${path.extname(file.originalname)}`;
    const newPath = path.join(config.uploadPath, fileName);
    
    fs.renameSync(file.path, newPath);

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const media = await Media.create({
      name: fileName,
      originalName: file.originalname,
      path: newPath,
      url: `${baseUrl}/uploads/${fileName}`,
      mimeType: file.mimetype,
      size: file.size,
      type: getFileType(file.mimetype),
      uploaderId: req.user.id,
    });

    return success(res, media, '上传成功', 201);
  } catch (err) {
    next(err);
  }
};

export const getMediaList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, pageSize = 20, type, keyword } = req.query;
    const where: any = {};

    if (type) {
      where.type = type;
    }

    if (keyword) {
      where.originalName = { [Op.like]: `%${keyword}%` };
    }

    const { count, rows } = await Media.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['createdAt', 'DESC']],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取素材列表成功');
  } catch (err) {
    next(err);
  }
};

export const getMedia = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const media = await Media.findByPk(id);
    if (!media) {
      return next(new NotFoundError('素材不存在'));
    }

    return success(res, media, '获取素材详情成功');
  } catch (err) {
    next(err);
  }
};

export const deleteMedia = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new ForbiddenError());
    }

    const { id } = req.params;

    const media = await Media.findByPk(id);
    if (!media) {
      return next(new NotFoundError('素材不存在'));
    }

    if (media.uploaderId !== req.user.id && req.user.role !== 'admin') {
      return next(new ForbiddenError('您没有权限删除此素材'));
    }

    if (fs.existsSync(media.path)) {
      fs.unlinkSync(media.path);
    }

    await media.destroy();

    return success(res, null, '删除素材成功');
  } catch (err) {
    next(err);
  }
};
