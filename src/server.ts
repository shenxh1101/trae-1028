import app from './app';
import { config } from './config/env';
import { syncDatabase } from './models';
import { startPublishScheduler } from './scheduler/publishScheduler';

const startServer = async () => {
  try {
    await syncDatabase();
    console.log('数据库同步完成');

    startPublishScheduler();

    app.listen(config.port, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║  CMS Backend Server                                         ║
║  内容管理系统后端服务                                       ║
╠══════════════════════════════════════════════════════════════╣
║  服务地址: http://localhost:${config.port}                     ║
║  API 前缀: http://localhost:${config.port}/api                 ║
║  健康检查: http://localhost:${config.port}/api/health          ║
╠══════════════════════════════════════════════════════════════╣
║  默认账号: admin / admin123                                ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error('服务启动失败:', err);
    process.exit(1);
  }
};

startServer();
