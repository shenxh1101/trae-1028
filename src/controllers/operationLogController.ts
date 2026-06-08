import { Request, Response, NextFunction } from 'express';
import { OperationLog } from '../models';
import { success, paginatedSuccess } from '../utils/response';
import { Op } from 'sequelize';

export const getOperationLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      page = 1,
      pageSize = 20,
      userId,
      username,
      action,
      resource,
      resourceId,
      startDate,
      endDate,
    } = req.query;

    const where: any = {};

    if (userId) {
      where.userId = userId;
    }

    if (username) {
      where.username = { [Op.like]: `%${username}%` };
    }

    if (action) {
      where.action = action;
    }

    if (resource) {
      where.resource = resource;
    }

    if (resourceId) {
      where.resourceId = resourceId;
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

    const { count, rows } = await OperationLog.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['createdAt', 'DESC']],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取操作日志成功');
  } catch (err) {
    next(err);
  }
};

export const getMyOperationLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new Error('未授权'));
    }

    const { page = 1, pageSize = 20, action, resource, startDate, endDate } = req.query;

    const where: any = {
      userId: req.user.id,
    };

    if (action) {
      where.action = action;
    }

    if (resource) {
      where.resource = resource;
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

    const { count, rows } = await OperationLog.findAndCountAll({
      where,
      offset: (Number(page) - 1) * Number(pageSize),
      limit: Number(pageSize),
      order: [['createdAt', 'DESC']],
    });

    return paginatedSuccess(res, rows, count, Number(page), Number(pageSize), '获取我的操作日志成功');
  } catch (err) {
    next(err);
  }
};

export const getOperationLog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const log = await OperationLog.findByPk(id);
    if (!log) {
      return res.status(404).json({
        code: 404,
        message: '日志不存在',
        data: null,
      });
    }

    return success(res, log, '获取日志详情成功');
  } catch (err) {
    next(err);
  }
};
