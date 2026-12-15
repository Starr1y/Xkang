const { MedicationReminder, Medicine, Device, User } = require('../models');
const { Op, Sequelize } = require('sequelize');
const reminderScheduler = require('../services/reminderScheduler');

// 获取用药提醒列表
exports.getMedicationReminders = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status, userId } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (status) {
      where.status = status;
    }
    if (userId) {
      where.userId = userId;
    }

    // 简化查询，不使用关联查询
    const { count, rows } = await MedicationReminder.findAndCountAll({
      where,
      offset,
      limit: parseInt(pageSize),
      order: [['remindTime', 'ASC']]
    });

    res.json({
      code: 0,
      message: 'success',
      data: {
        total: count,
        list: rows,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取用药提醒列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用药提醒列表失败',
      error: error.message
    });
  }
};

// 获取用药提醒详情
exports.getMedicationReminderById = async (req, res) => {
  try {
    const { id } = req.params;
    const reminder = await MedicationReminder.findByPk(id);

    if (!reminder) {
      return res.status(404).json({
        code: 404,
        message: '用药提醒不存在'
      });
    }

    res.json({
      code: 0,
      message: 'success',
      data: reminder
    });
  } catch (error) {
    console.error('获取用药提醒详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用药提醒详情失败',
      error: error.message
    });
  }
};

// 创建用药提醒
exports.createMedicationReminder = async (req, res) => {
  try {
    console.log('接收到的请求数据:', req.body); // 调试日志

    const {
      medicineId,
      medicineName,
      remindTime,
      reminderTime, // 兼容两种字段名
      frequency,
      deviceId,
      userId,
      // 兼容前端传递的字段名
      medicine_id,
      medicine_name,
      remind_time,
      device_id,
      user_id
    } = req.body;

    // 数据验证和字段映射
    const reminderData = {
      medicineId: medicineId || medicine_id,
      medicineName: medicineName || medicine_name,
      remindTime: remindTime || reminderTime || remind_time,
      repeat: frequency || 'daily', // 使用repeat字段而不是frequency
      method: 'sound',
      priority: 'medium',
      status: 'active',
      deviceId: deviceId || device_id,
      userId: userId || user_id
    };

    console.log('处理后的数据:', reminderData); // 调试日志

    // 验证必填字段
    const requiredFields = ['medicineName', 'remindTime', 'deviceId', 'userId'];
    const missingFields = requiredFields.filter(field => !reminderData[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '缺少必填字段',
        missingFields: missingFields,
        receivedData: req.body // 返回接收到的数据，便于调试
      });
    }

    // 验证设备是否存在
    if (reminderData.deviceId) {
      const device = await Device.findByPk(reminderData.deviceId);
      if (!device) {
        return res.status(400).json({
          code: 400,
          message: '指定的设备不存在',
          deviceId: reminderData.deviceId
        });
      }
    }

    // 验证用户是否存在
    if (reminderData.userId) {
      const user = await User.findByPk(reminderData.userId);
      if (!user) {
        return res.status(400).json({
          code: 400,
          message: '指定的用户不存在',
          userId: reminderData.userId
        });
      }
    }

    console.log('创建用药提醒数据:', reminderData); // 添加调试日志

    const reminder = await MedicationReminder.create(reminderData);

    // 添加到定时调度器
    await reminderScheduler.addReminder(reminder);

    res.json({
      code: 0,
      message: 'success',
      data: reminder
    });
  } catch (error) {
    console.error('创建用药提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '创建用药提醒失败',
      error: error.message
    });
  }
};

// 更新用药提醒
exports.updateMedicationReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      remindTime,
      reminderTime, // 兼容两种字段名
      frequency,
      status,
      // 兼容前端传递的字段名
      remind_time
    } = req.body;

    const reminder = await MedicationReminder.findByPk(id);
    if (!reminder) {
      return res.status(404).json({
        code: 404,
        message: '用药提醒不存在'
      });
    }

    const updateData = {};
    if (remindTime || reminderTime || remind_time) {
      updateData.remindTime = remindTime || reminderTime || remind_time;
    }
    if (frequency) {
      updateData.repeat = frequency;
    }
    if (status) {
      updateData.status = status;
    }

    await reminder.update(updateData);

    // 更新定时调度器
    await reminderScheduler.updateReminder(reminder);

    res.json({
      code: 0,
      message: 'success',
      data: reminder
    });
  } catch (error) {
    console.error('更新用药提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新用药提醒失败',
      error: error.message
    });
  }
};

// 删除用药提醒
exports.deleteMedicationReminder = async (req, res) => {
  try {
    const { id } = req.params;

    const reminder = await MedicationReminder.findByPk(id);
    if (!reminder) {
      return res.status(404).json({
        code: 404,
        message: '用药提醒不存在'
      });
    }

    // 从定时调度器中移除
    await reminderScheduler.removeReminder(id);

    await reminder.destroy();

    res.json({
      code: 0,
      message: 'success'
    });
  } catch (error) {
    console.error('删除用药提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除用药提醒失败',
      error: error.message
    });
  }
};

// 获取待处理的用药提醒
exports.getPendingReminders = async (req, res) => {
  try {
    const now = new Date();
    const reminders = await MedicationReminder.findAll({
      where: {
        status: 'active',
        remindTime: {
          [Op.lte]: now
        }
      },
      include: [
        {
          model: Medicine,
          attributes: ['name', 'description', 'usage', 'dosage'],
          required: false
        },
        {
          model: Device,
          attributes: ['name', 'type'],
          required: false
        },
        {
          model: User,
          attributes: ['name', 'phone'],
          required: false
        }
      ],
      order: [['remindTime', 'ASC']]
    });

    res.json({
      code: 0,
      message: 'success',
      data: reminders
    });
  } catch (error) {
    console.error('获取待处理用药提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取待处理用药提醒失败',
      error: error.message
    });
  }
};

// 获取调度器状态
exports.getSchedulerStatus = async (req, res) => {
  try {
    const status = reminderScheduler.getStatus();
    res.json({
      code: 0,
      message: 'success',
      data: status
    });
  } catch (error) {
    console.error('获取调度器状态失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取调度器状态失败',
      error: error.message
    });
  }
};

// 手动触发提醒（用于测试）
exports.triggerReminder = async (req, res) => {
  try {
    const { id } = req.params;

    const reminder = await MedicationReminder.findByPk(id, {
      include: [
        { model: User, attributes: ['name', 'phone'] },
        { model: Device, attributes: ['name', 'deviceId'] }
      ]
    });

    if (!reminder) {
      return res.status(404).json({
        code: 404,
        message: '用药提醒不存在'
      });
    }

    // 手动执行提醒
    await reminderScheduler.executeReminder(reminder);

    res.json({
      code: 0,
      message: '提醒已触发',
      data: { reminderId: id }
    });
  } catch (error) {
    console.error('触发提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '触发提醒失败',
      error: error.message
    });
  }
};

// 批量删除用药提醒
exports.batchDeleteReminders = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '请提供要删除的提醒ID列表'
      });
    }

    // 从定时调度器中移除所有提醒
    for (const id of ids) {
      await reminderScheduler.removeReminder(id);
    }

    const deletedCount = await MedicationReminder.destroy({
      where: {
        id: {
          [Op.in]: ids
        }
      }
    });

    res.json({
      code: 0,
      message: 'success',
      data: { deletedCount }
    });
  } catch (error) {
    console.error('批量删除用药提醒失败:', error);
    res.status(500).json({
      code: 500,
      message: '批量删除用药提醒失败',
      error: error.message
    });
  }
};

// 批量更新用药提醒状态
exports.batchUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '请提供要更新的提醒ID列表'
      });
    }

    if (!status || !['active', 'inactive', 'completed'].includes(status)) {
      return res.status(400).json({
        code: 400,
        message: '请提供有效的状态值'
      });
    }

    const updatedCount = await MedicationReminder.update(
      { status },
      {
        where: {
          id: {
            [Op.in]: ids
          }
        }
      }
    );

    // 更新定时调度器
    if (status === 'active') {
      const reminders = await MedicationReminder.findAll({
        where: { id: { [Op.in]: ids } }
      });
      for (const reminder of reminders) {
        await reminderScheduler.addReminder(reminder);
      }
    } else {
      for (const id of ids) {
        await reminderScheduler.removeReminder(id);
      }
    }

    res.json({
      code: 0,
      message: 'success',
      data: { updatedCount: updatedCount[0] }
    });
  } catch (error) {
    console.error('批量更新用药提醒状态失败:', error);
    res.status(500).json({
      code: 500,
      message: '批量更新用药提醒状态失败',
      error: error.message
    });
  }
};

// 获取用药提醒统计信息
exports.getReminderStats = async (req, res) => {
  try {
    const { userId, deviceId, startDate, endDate } = req.query;

    const where = {};
    if (userId) where.userId = userId;
    if (deviceId) where.deviceId = deviceId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(endDate);
    }

    // 统计总数
    const totalCount = await MedicationReminder.count({ where });

    // 按状态统计
    const statusStats = await MedicationReminder.findAll({
      attributes: [
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where,
      group: ['status']
    });

    // 按重复频率统计
    const frequencyStats = await MedicationReminder.findAll({
      attributes: [
        'repeat',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where,
      group: ['repeat']
    });

    // 按优先级统计
    const priorityStats = await MedicationReminder.findAll({
      attributes: [
        'priority',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where,
      group: ['priority']
    });

    // 今日提醒数量
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayCount = await MedicationReminder.count({
      where: {
        ...where,
        remindTime: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });

    res.json({
      code: 0,
      message: 'success',
      data: {
        total: totalCount,
        today: todayCount,
        statusStats,
        frequencyStats,
        priorityStats
      }
    });
  } catch (error) {
    console.error('获取用药提醒统计失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用药提醒统计失败',
      error: error.message
    });
  }
};

// 获取用户的用药提醒日历
exports.getUserReminderCalendar = async (req, res) => {
  try {
    const { userId, year, month } = req.query;

    if (!userId) {
      return res.status(400).json({
        code: 400,
        message: '请提供用户ID'
      });
    }

    const currentYear = year || new Date().getFullYear();
    const currentMonth = month || new Date().getMonth() + 1;

    // 获取指定月份的提醒
    const startDate = new Date(currentYear, currentMonth - 1, 1);
    const endDate = new Date(currentYear, currentMonth, 0);

    const reminders = await MedicationReminder.findAll({
      where: {
        userId,
        status: 'active',
        remindTime: {
          [Op.gte]: startDate,
          [Op.lte]: endDate
        }
      },
      attributes: ['id', 'medicineName', 'remindTime', 'repeat', 'priority'],
      order: [['remindTime', 'ASC']]
    });

    // 按日期分组
    const calendarData = {};
    reminders.forEach(reminder => {
      const date = reminder.remindTime.toISOString().split('T')[0];
      if (!calendarData[date]) {
        calendarData[date] = [];
      }
      calendarData[date].push(reminder);
    });

    res.json({
      code: 0,
      message: 'success',
      data: {
        year: currentYear,
        month: currentMonth,
        calendar: calendarData
      }
    });
  } catch (error) {
    console.error('获取用户用药提醒日历失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用户用药提醒日历失败',
      error: error.message
    });
  }
};
