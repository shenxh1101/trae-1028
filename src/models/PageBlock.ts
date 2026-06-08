import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { v4 as uuidv4 } from 'uuid';

class PageBlock extends Model {
  public id!: string;
  public name!: string;
  public key!: string;
  public type!: string;
  public content!: any;
  public page!: string;
  public sort!: number;
  public status!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

PageBlock.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: () => uuidv4(),
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: 'key_page_unique',
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    content: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    page: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'default',
      unique: 'key_page_unique',
    },
    sort: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: 'PageBlock',
    tableName: 'page_blocks',
    indexes: [{ fields: ['page'] }, { fields: ['status'] }],
  }
);

export default PageBlock;
