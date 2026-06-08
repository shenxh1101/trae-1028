import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { ArticleStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

class Article extends Model {
  public id!: string;
  public title!: string;
  public slug?: string;
  public content!: string;
  public summary?: string;
  public coverImage?: string;
  public categoryId!: string;
  public authorId!: string;
  public status!: ArticleStatus;
  public tags!: string;
  public viewCount!: number;
  public publishTime?: Date;
  public scheduledTime?: Date;
  public version!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Article.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: () => uuidv4(),
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(200),
      allowNull: true,
      unique: true,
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
      references: {
        model: 'categories',
        key: 'id',
      },
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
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
      defaultValue: ArticleStatus.DRAFT,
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
    viewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    publishTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    scheduledTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    version: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
  },
  {
    sequelize,
    modelName: 'Article',
    tableName: 'articles',
    indexes: [
      { fields: ['status'] },
      { fields: ['categoryId'] },
      { fields: ['authorId'] },
      { fields: ['publishTime'] },
    ],
  }
);

export default Article;
