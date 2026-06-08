import express from 'express';
import cors from 'cors';
import path from 'path';
import routes from './routes';
import { errorHandler } from './utils/errors';
import { config } from './config/env';
import { notFound } from './utils/response';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(config.uploadPath));

app.use('/api', routes);

app.use((req, res) => {
  notFound(res, '接口不存在');
});

app.use(errorHandler);

export default app;
