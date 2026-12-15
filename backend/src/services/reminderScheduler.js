const { MedicationReminder, User, Device } = require('../models');
const { Op } = require('sequelize');
const schedule = require('node-schedule');

class ReminderScheduler {
  constructor() {
    this.jobs = new Map(); // 存储定时任务
    this.isRunning = false;
  }

  // 启动调度器
  async start() {
    if (this.isRunning) {
      console.log('⏰ 提醒调度器已在运行');
      return;
    }

    console.log('🚀 启动用药提醒调度器...');
    this.isRunning = true;

    // 加载所有活跃的提醒
    await this.loadActiveReminders();

    // 每分钟检查一次新的提醒
    schedule.scheduleJob('*/1 * * * *', async () => {
      await this.checkNewReminders();
    });

    console.log('✅ 用药提醒调度器启动成功');
  }

  // 停止调度器
  stop() {
    console.log('🛑 停止用药提醒调度器...');
    this.isRunning = false;

    // 清除所有定时任务
    this.jobs.forEach(job => job.cancel());
    this.jobs.clear();

    console.log('✅ 用药提醒调度器已停止');
  }

  // 加载所有活跃的提醒
  async loadActiveReminders() {
    try {
      const reminders = await MedicationReminder.findAll({
        where: {
          status: 'active',
          remindTime: {
            [Op.gte]: new Date() // 只加载未来的提醒
          }
        },
        include: [
          { model: User, attributes: ['name', 'phone'] },
          { model: Device, attributes: ['name', 'deviceId'] }
        ]
      });

      console.log(`📋 加载了 ${reminders.length} 个活跃提醒`);

      reminders.forEach(reminder => {
        this.scheduleReminder(reminder);
      });
    } catch (error) {
      console.error('❌ 加载活跃提醒失败:', error);
    }
  }

  // 检查新的提醒
  async checkNewReminders() {
    try {
      const newReminders = await MedicationReminder.findAll({
        where: {
          status: 'active',
          remindTime: {
            [Op.gte]: new Date(),
            [Op.lte]: new Date(Date.now() + 24 * 60 * 60 * 1000) // 未来24小时内
          }
        },
        include: [
          { model: User, attributes: ['name', 'phone'] },
          { model: Device, attributes: ['name', 'deviceId'] }
        ]
      });

      newReminders.forEach(reminder => {
        if (!this.jobs.has(reminder.id)) {
          this.scheduleReminder(reminder);
        }
      });
    } catch (error) {
      console.error('❌ 检查新提醒失败:', error);
    }
  }

  // 为单个提醒设置定时任务
  scheduleReminder(reminder) {
    const reminderTime = new Date(reminder.remindTime);
    const now = new Date();

    // 如果提醒时间已过，跳过
    if (reminderTime <= now) {
      console.log(`⏰ 提醒 ${reminder.id} 时间已过，跳过`);
      return;
    }

    // 取消已存在的任务
    if (this.jobs.has(reminder.id)) {
      this.jobs.get(reminder.id).cancel();
    }

    // 创建新的定时任务
    const job = schedule.scheduleJob(reminderTime, async () => {
      await this.executeReminder(reminder);
    });

    this.jobs.set(reminder.id, job);

    console.log(`⏰ 设置提醒 ${reminder.id}: ${reminder.medicineName} - ${reminderTime.toLocaleString()}`);
  }

  // 执行提醒
  async executeReminder(reminder) {
    try {
      console.log(`🔔 执行用药提醒: ${reminder.medicineName}`);
      console.log(`👤 用户: ${reminder.User?.name || '未知'}`);
      console.log(`📱 设备: ${reminder.Device?.name || '未知'}`);

      // 发送提醒通知
      await this.sendNotification(reminder);

      // 根据重复类型设置下次提醒
      await this.scheduleNextReminder(reminder);

      // 记录提醒执行日志
      await this.logReminderExecution(reminder);

    } catch (error) {
      console.error('❌ 执行提醒失败:', error);
    }
  }

  // 发送通知
  async sendNotification(reminder) {
    try {
      // 这里可以集成各种通知方式
      // 1. 推送通知
      await this.sendPushNotification(reminder);

      // 2. 短信通知
      if (reminder.User?.phone) {
        await this.sendSMSNotification(reminder);
      }

      // 3. 设备通知
      await this.sendDeviceNotification(reminder);

      console.log(`📢 通知发送成功: ${reminder.medicineName}`);
    } catch (error) {
      console.error('❌ 发送通知失败:', error);
    }
  }

  // 发送推送通知
  async sendPushNotification(reminder) {
    // 这里可以集成推送服务（如极光推送、个推等）
    console.log(`📱 推送通知: ${reminder.medicineName} - 该吃药了！`);
  }

  // 发送短信通知
  async sendSMSNotification(reminder) {
    // 这里可以集成短信服务
    console.log(`📞 短信通知: ${reminder.User.phone} - ${reminder.medicineName} - 该吃药了！`);
  }

  // 发送设备通知
  async sendDeviceNotification(reminder) {
    // 这里可以发送指令到智能药盒设备
    console.log(`📦 设备通知: ${reminder.Device?.deviceId} - 提醒用户吃药`);
  }

  // 设置下次提醒
  async scheduleNextReminder(reminder) {
    try {
      let nextReminderTime = new Date(reminder.remindTime);

      switch (reminder.repeat) {
        case 'daily':
          nextReminderTime.setDate(nextReminderTime.getDate() + 1);
          break;
        case 'weekly':
          nextReminderTime.setDate(nextReminderTime.getDate() + 7);
          break;
        case 'monthly':
          nextReminderTime.setMonth(nextReminderTime.getMonth() + 1);
          break;
        case 'once':
        default:
          // 一次性提醒，标记为完成
          await reminder.update({ status: 'completed' });
          this.jobs.delete(reminder.id);
          console.log(`✅ 一次性提醒完成: ${reminder.medicineName}`);
          return;
      }

      // 更新提醒时间
      await reminder.update({ remindTime: nextReminderTime });

      // 重新设置定时任务
      this.scheduleReminder(reminder);

      console.log(`⏰ 下次提醒时间: ${nextReminderTime.toLocaleString()}`);

    } catch (error) {
      console.error('❌ 设置下次提醒失败:', error);
    }
  }

  // 记录提醒执行日志
  async logReminderExecution(reminder) {
    try {
      // 这里可以记录到日志表或文件
      console.log(`📝 记录提醒执行: ${reminder.id} - ${reminder.medicineName} - ${new Date().toISOString()}`);
    } catch (error) {
      console.error('❌ 记录提醒执行失败:', error);
    }
  }

  // 添加新提醒
  async addReminder(reminder) {
    if (reminder.status === 'active') {
      this.scheduleReminder(reminder);
    }
  }

  // 更新提醒
  async updateReminder(reminder) {
    // 取消旧的任务
    if (this.jobs.has(reminder.id)) {
      this.jobs.get(reminder.id).cancel();
      this.jobs.delete(reminder.id);
    }

    // 如果状态是活跃的，重新设置任务
    if (reminder.status === 'active') {
      this.scheduleReminder(reminder);
    }
  }

  // 删除提醒
  async removeReminder(reminderId) {
    if (this.jobs.has(reminderId)) {
      this.jobs.get(reminderId).cancel();
      this.jobs.delete(reminderId);
      console.log(`🗑️ 删除提醒任务: ${reminderId}`);
    }
  }

  // 获取当前任务状态
  getStatus() {
    return {
      isRunning: this.isRunning,
      activeJobs: this.jobs.size,
      jobIds: Array.from(this.jobs.keys())
    };
  }
}

// 创建全局实例
const reminderScheduler = new ReminderScheduler();

module.exports = reminderScheduler;
