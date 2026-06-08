import { Request, Response, NextFunction } from 'express';
import { OperationLog } from '../models';

export const operationLogMiddleware = (action: string, resource: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    let responseData: any;

    res.send = function (data: any) {
      responseData = data;
      return originalSend.call(this, data);
    };

    res.on('finish', async () => {
      if (req.user) {
        try {
          const resourceId = req.params.id || req.body?.id;
          const parsedData = typeof responseData === 'string' ? JSON.parse(responseData) : responseData;
          
          await OperationLog.create({
            userId: req.user.id,
            username: req.user.username,
            action,
            resource,
            resourceId,
            ip: req.ip || req.headers['x-forwarded-for'] as string,
            userAgent: req.headers['user-agent'],
            requestData: {
              body: req.body,
              query: req.query,
              params: req.params,
            },
            responseData: parsedData,
          });
        } catch (err) {
          console.error('Failed to create operation log:', err);
        }
      }
    });

    next();
  };
};
