const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MedicationReminder = sequelize.define('MedicationReminder', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '提醒ID'
  },
  medicineId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'medicine_id',
    comment: '药品ID'
  },
  medicineName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'medicine_name',
    comment: '药品名称'
  },
  remindTime: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'remind_time',
    comment: '提醒时间'
  },
  repeat: {
    type: DataTypes.ENUM('once', 'daily', 'weekly', 'monthly'),
    defaultValue: 'once',
    comment: '重复类型'
  },
  method: {
    type: DataTypes.STRING(50),
    defaultValue: 'sound',
    comment: '提醒方式'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    defaultValue: 'medium',
    comment: '优先级'
  },
  status: {
    type: DataTypes.ENUM('active', 'paused', 'completed'),
    defaultValue: 'active',
    comment: '状态'
  },
  deviceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'device_id',
    comment: '设备ID'
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id',
    comment: '用户ID'
  }
}, {
  tableName: 'medication_reminders',
  timestamps: true,
  underscored: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = MedicationReminder;
