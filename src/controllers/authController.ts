import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models';
import { config } from '../config/env';
import { success, error } from '../utils/response';
import { ValidationError, UnauthorizedError } from '../utils/errors';
import { JwtPayload } from '../types';

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return next(new ValidationError('用户名和密码不能为空'));
    }

    const user = await User.findOne({ where: { username } });
    if (!user) {
      return next(new UnauthorizedError('用户名或密码错误'));
    }

    if (!user.status) {
      return next(new UnauthorizedError('账户已被禁用，请联系管理员'));
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return next(new UnauthorizedError('用户名或密码错误'));
    }

    const payload: JwtPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
    };

    const token = jwt.sign(
      payload,
      config.jwtSecret as jwt.Secret,
      {
        expiresIn: config.jwtExpiresIn as any,
      }
    );

    return success(res, {
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
        avatar: user.avatar,
      },
    }, '登录成功');
  } catch (err) {
    next(err);
  }
};

export const getCurrentUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    return success(res, {
      id: req.user.id,
      username: req.user.username,
      nickname: req.user.nickname,
      role: req.user.role,
      avatar: req.user.avatar,
      createdAt: req.user.createdAt,
    }, '获取用户信息成功');
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return next(new ValidationError('旧密码和新密码不能为空'));
    }

    if (newPassword.length < 6) {
      return next(new ValidationError('新密码长度不能少于6位'));
    }

    const isPasswordValid = await req.user.comparePassword(oldPassword);
    if (!isPasswordValid) {
      return next(new ValidationError('旧密码错误'));
    }

    req.user.password = newPassword;
    await req.user.save();

    return success(res, null, '密码修改成功');
  } catch (err) {
    next(err);
  }
};
