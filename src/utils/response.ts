import { Response } from 'express';
import { ApiResponse, PaginatedResponse } from '../types';

export const success = <T>(res: Response, data: T, message: string = 'success', code: number = 200): Response => {
  const response: ApiResponse<T> = {
    code,
    message,
    data,
  };
  return res.status(code).json(response);
};

export const paginatedSuccess = <T>(
  res: Response,
  items: T[],
  total: number,
  page: number,
  pageSize: number,
  message: string = 'success'
): Response => {
  const data: PaginatedResponse<T> = {
    items,
    total,
    page,
    pageSize,
  };
  return success(res, data, message);
};

export const error = (res: Response, message: string, code: number = 400): Response => {
  const response: ApiResponse = {
    code,
    message,
    data: null,
  };
  return res.status(code).json(response);
};

export const unauthorized = (res: Response, message: string = '未授权访问'): Response => {
  return error(res, message, 401);
};

export const forbidden = (res: Response, message: string = '权限不足'): Response => {
  return error(res, message, 403);
};

export const notFound = (res: Response, message: string = '资源不存在'): Response => {
  return error(res, message, 404);
};

export const serverError = (res: Response, message: string = '服务器内部错误'): Response => {
  return error(res, message, 500);
};
