import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { ArticleStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

class ArticleVersion extends Model {
  public id!: string;
  public articleId!: string;
  public title!: string;
  public content!: string;
  public summary?: string;
  public coverImage?: string;
  public categoryId!: string;
  public status!: ArticleStatus;
  public tags!: string;
  public version!: number;
  public operatorId!: string;
  public changeLog?: string;
  public readonly createdAt!: Date;
}

ArticleVersion.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: () => uuidv4(),
    },
    articleId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'articles',
        key: 'id',
      },
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    summary: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    coverImage: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        ArticleStatus.DRAFT,
        ArticleStatus.PENDING,
        ArticleStatus.PUBLISHED,
        ArticleStatus.REJECTED,
        ArticleStatus.WITHDRAWN
      ),
      allowNull: false,
    },
    tags: {
      type: DataTypes.STRING(500),
      allowNull: true,
      get() {
        const raw = this.getDataValue('tags');
        return raw ? raw.split(',') : [];
      },
      set(val: string[]) {
        this.setDataValue('tags', val ? val.join(',') : '');
      },
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    operatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    changeLog: {
      type: DataTypes.STRING(1000),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'ArticleVersion',
    tableName: 'article_versions',
    indexes: [
      { fields: ['articleId'] },
      { fields: ['version'] },
    ],
  }
);

export default ArticleVersion;
