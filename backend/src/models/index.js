const User = require('./User');
const Device = require('./Device');
const Medicine = require('./Medicine');
const MedicineRecord = require('./MedicineRecord');
const MedicationReminder = require('./MedicationReminder');

// 定义模型之间的关联关系
User.hasMany(MedicationReminder, { foreignKey: 'userId' });
MedicationReminder.belongsTo(User, { foreignKey: 'userId' });

// 添加Device和MedicationReminder的关联关系
Device.hasMany(MedicationReminder, { foreignKey: 'deviceId' });
MedicationReminder.belongsTo(Device, { foreignKey: 'deviceId' });

Device.hasMany(Medicine, { foreignKey: 'deviceId' });
Medicine.belongsTo(Device, { foreignKey: 'deviceId' });

Device.hasMany(MedicineRecord, { foreignKey: 'deviceId' });
MedicineRecord.belongsTo(Device, { foreignKey: 'deviceId' });

Medicine.hasMany(MedicineRecord, { foreignKey: 'medicineId' });
MedicineRecord.belongsTo(Medicine, { foreignKey: 'medicineId' });

Medicine.hasMany(MedicationReminder, { foreignKey: 'medicineId' });
MedicationReminder.belongsTo(Medicine, { foreignKey: 'medicineId' });

module.exports = {
  User,
  Device,
  Medicine,
  MedicineRecord,
  MedicationReminder
};
