import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { AuditAction } from '../types';
import { v4 as uuidv4 } from 'uuid';

class AuditLog extends Model {
  public id!: string;
  public articleId!: string;
  public action!: AuditAction;
  public operatorId!: string;
  public remark?: string;
  public readonly createdAt!: Date;
}

AuditLog.init(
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
    action: {
      type: DataTypes.ENUM(
        AuditAction.SUBMIT,
        AuditAction.APPROVE,
        AuditAction.REJECT,
        AuditAction.WITHDRAW
      ),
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
    remark: {
      type: DataTypes.STRING(1000),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'AuditLog',
    tableName: 'audit_logs',
    indexes: [{ fields: ['articleId'] }],
  }
);

export default AuditLog;
