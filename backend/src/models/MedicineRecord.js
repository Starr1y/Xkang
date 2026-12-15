const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MedicineRecord = sequelize.define('MedicineRecord', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '记录ID'
  },
  medicineId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '药品ID'
  },
  medicineName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '药品名称'
  },
  spec: {
    type: DataTypes.STRING(100),
    comment: '规格'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '数量'
  },
  notice: {
    type: DataTypes.TEXT,
    comment: '注意事项'
  },
  expiryDate: {
    type: DataTypes.DATE,
    comment: '有效期'
  },
  storage: {
    type: DataTypes.STRING(255),
    comment: '存储条件'
  },
  category: {
    type: DataTypes.STRING(50),
    comment: '分类'
  },
  type: {
    type: DataTypes.ENUM('add', 'use', 'take'),
    allowNull: false,
    comment: '记录类型：加药/用药/取药'
  },
  deviceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '设备ID'
  },
  deviceName: {
    type: DataTypes.STRING(100),
    comment: '设备名称'
  },
  operator: {
    type: DataTypes.STRING(50),
    comment: '操作人'
  }
}, {
  tableName: 'medicine_records',
  timestamps: true,
  underscored: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = MedicineRecord;
