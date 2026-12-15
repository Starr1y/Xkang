const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Medicine = sequelize.define('Medicine', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '药品ID'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '药品名称'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '药品描述'
  },
  usage: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '使用方法'
  },
  dosage: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '剂量'
  },
  frequency: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '服用频率'
  },
  deviceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '所属设备ID'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '剩余数量'
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '过期时间'
  }
}, {
  tableName: 'medicines',
  timestamps: true,
  underscored: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Medicine;
