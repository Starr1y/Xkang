const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Device = sequelize.define('Device', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '设备ID'
  },
  deviceId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'device_id',
    comment: '设备标识'
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '设备名称'
  },
  type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '设备类型'
  },
  status: {
    type: DataTypes.ENUM('online', 'offline', 'maintenance'),
    allowNull: true,
    defaultValue: 'offline',
    comment: '设备状态'
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '设备位置'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '设备描述'
  },
  lastHeartbeat: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_heartbeat',
    comment: '最后心跳时间'
  }
}, {
  tableName: 'devices',
  timestamps: true,
  underscored: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Device;
