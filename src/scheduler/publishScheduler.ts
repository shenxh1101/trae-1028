import { Article, ArticleVersion } from '../models';
import { ArticleStatus } from '../types';
import { Op } from 'sequelize';

export const startPublishScheduler = () => {
  const checkInterval = 60 * 1000;

  const checkScheduledArticles = async () => {
    try {
      const now = new Date();
      
      const articlesToPublish = await Article.findAll({
        where: {
          status: ArticleStatus.PUBLISHED,
          scheduledTime: {
            [Op.lte]: now,
            [Op.not]: null,
          },
          publishTime: {
            [Op.gt]: now,
          },
        },
      });

      for (const article of articlesToPublish) {
        await article.update({
          publishTime: now,
          scheduledTime: null,
        });
        console.log(`[Scheduler] 文章已自动发布: ${article.id} - ${article.title}`);
      }
    } catch (err) {
      console.error('[Scheduler] 定时发布任务执行失败:', err);
    }
  };

  checkScheduledArticles();
  
  const intervalId = setInterval(checkScheduledArticles, checkInterval);
  
  console.log('[Scheduler] 定时发布任务已启动，检查间隔: 1分钟');

  return () => {
    clearInterval(intervalId);
    console.log('[Scheduler] 定时发布任务已停止');
  };
};
