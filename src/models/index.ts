import sequelize from '../config/database';
import User from './User';
import Category from './Category';
import Article from './Article';
import ArticleVersion from './ArticleVersion';
import AuditLog from './AuditLog';
import Media from './Media';
import PageBlock from './PageBlock';
import OperationLog from './OperationLog';

Category.hasMany(Article, { as: 'articles', foreignKey: 'categoryId' });
Article.belongsTo(Category, { as: 'category', foreignKey: 'categoryId' });

User.hasMany(Article, { as: 'articles', foreignKey: 'authorId' });
Article.belongsTo(User, { as: 'author', foreignKey: 'authorId' });

Article.hasMany(ArticleVersion, { as: 'versions', foreignKey: 'articleId' });
ArticleVersion.belongsTo(Article, { as: 'article', foreignKey: 'articleId' });

Article.hasMany(AuditLog, { as: 'auditLogs', foreignKey: 'articleId' });
AuditLog.belongsTo(Article, { as: 'article', foreignKey: 'articleId' });

User.hasMany(AuditLog, { as: 'auditLogs', foreignKey: 'operatorId' });
AuditLog.belongsTo(User, { as: 'operator', foreignKey: 'operatorId' });

User.hasMany(Media, { as: 'media', foreignKey: 'uploaderId' });
Media.belongsTo(User, { as: 'uploader', foreignKey: 'uploaderId' });

const syncDatabase = async () => {
  await sequelize.sync({ force: false });
  
  const adminExists = await User.findOne({ where: { username: 'admin' } });
  if (!adminExists) {
    await User.create({
      username: 'admin',
      password: 'admin123',
      nickname: '超级管理员',
      role: 'admin',
      status: true,
    });
  }
};

export {
  sequelize,
  User,
  Category,
  Article,
  ArticleVersion,
  AuditLog,
  Media,
  PageBlock,
  OperationLog,
  syncDatabase,
};
