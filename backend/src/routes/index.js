const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const deviceController = require('../controllers/deviceController');
const medicineController = require('../controllers/medicineController');
const medicineRecordController = require('../controllers/medicineRecordController');
const medicationReminderController = require('../controllers/medicationReminderController');

// 验证控制器方法是否存在
const validateController = (controller, methodName) => {
  if (!controller || typeof controller[methodName] !== 'function') {
    throw new Error(`Controller method ${methodName} is not defined`);
  }
  return controller[methodName];
};

// 用户认证路由
router.post('/auth/register', validateController(userController, 'register'));
router.post('/auth/login', validateController(userController, 'login'));

// 用户管理路由
router.get('/users', validateController(userController, 'getUsers'));
router.get('/users/:id', validateController(userController, 'getUserById'));
router.put('/users/:id', validateController(userController, 'updateUser'));
router.put('/users/:id/password', validateController(userController, 'changePassword'));
router.delete('/users/:id', validateController(userController, 'deleteUser'));

// 设备管理路由
router.get('/devices', validateController(deviceController, 'getDevices'));
router.get('/devices/:id', validateController(deviceController, 'getDeviceById'));
router.post('/devices', validateController(deviceController, 'createDevice'));
router.put('/devices/:id', validateController(deviceController, 'updateDevice'));
router.delete('/devices/:id', validateController(deviceController, 'deleteDevice'));
router.get('/devices/:id/status', validateController(deviceController, 'getDeviceStatus'));
router.put('/devices/:id/status', validateController(deviceController, 'updateDeviceStatus'));
router.put('/devices/:id/config', validateController(deviceController, 'updateDeviceConfig'));
router.post('/devices/:id/command', validateController(deviceController, 'sendCommand'));
router.get('/devices/:id/info', validateController(deviceController, 'getDeviceInfo'));

// 设备直连控制路由
router.get('/device/:deviceIP/ping', validateController(deviceController, 'checkStatus'));
router.post('/device/:deviceIP/control', validateController(deviceController, 'sendCommand'));

// 药品管理路由
router.get('/medicines', validateController(medicineController, 'getMedicines'));
router.get('/medicines/:id', validateController(medicineController, 'getMedicineById'));
router.post('/medicines', validateController(medicineController, 'createMedicine'));
router.put('/medicines/:id', validateController(medicineController, 'updateMedicine'));
router.delete('/medicines/:id', validateController(medicineController, 'deleteMedicine'));
router.put('/medicines/:id/quantity', validateController(medicineController, 'updateMedicineQuantity'));

// 用药记录路由
router.get('/medicine-records', validateController(medicineRecordController, 'getMedicineRecords'));
router.get('/medicine-records/:id', validateController(medicineRecordController, 'getMedicineRecordById'));
router.post('/medicine-records', validateController(medicineRecordController, 'createMedicineRecord'));
router.put('/medicine-records/:id', validateController(medicineRecordController, 'updateMedicineRecord'));
router.delete('/medicine-records/:id', validateController(medicineRecordController, 'deleteMedicineRecord'));

// 用药提醒路由
router.get('/medication-reminders', validateController(medicationReminderController, 'getMedicationReminders'));
router.get('/medication-reminders/pending', validateController(medicationReminderController, 'getPendingReminders'));
router.get('/medication-reminders/:id', validateController(medicationReminderController, 'getMedicationReminderById'));
router.post('/medication-reminders', validateController(medicationReminderController, 'createMedicationReminder'));
router.put('/medication-reminders/:id', validateController(medicationReminderController, 'updateMedicationReminder'));
router.delete('/medication-reminders/:id', validateController(medicationReminderController, 'deleteMedicationReminder'));

// 错误处理中间件
router.use((err, req, res, next) => {
  console.error('路由错误:', err);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    error: err.message
  });
});

module.exports = router;
