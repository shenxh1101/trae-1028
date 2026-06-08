export class AppError extends Error {
  public code: number;
  public message: string;

  constructor(message: string, code: number = 400) {
    super(message);
    this.code = code;
    this.message = message;
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = '未授权访问') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = '权限不足') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = '资源不存在') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export const errorHandler = (err: any, req: any, res: any, next: any) => {
  if (err instanceof AppError) {
    return res.status(err.code).json({
      code: err.code,
      message: err.message,
      data: null,
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({
      code: 400,
      message: '数据已存在',
      data: null,
    });
  }

  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors.map((e: any) => e.message).join(', ');
    return res.status(400).json({
      code: 400,
      message: messages,
      data: null,
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    data: null,
  });
};
