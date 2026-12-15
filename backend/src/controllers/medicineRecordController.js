const { MedicineRecord, Medicine, Device } = require('../models');
const { Op } = require('sequelize');

// 获取用药记录列表
exports.getMedicineRecords = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, type, startDate, endDate } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (type) {
      where.type = type;
    }
    if (startDate && endDate) {
      where[Op.or] = [
        { takeTime: { [Op.between]: [startDate, endDate] } },
        { useTime: { [Op.between]: [startDate, endDate] } }
      ];
    }

    const { count, rows } = await MedicineRecord.findAndCountAll({
      where,
      offset,
      limit: parseInt(pageSize),
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Medicine,
          attributes: ['name', 'description', 'usage', 'dosage']
        },
        {
          model: Device,
          attributes: ['name', 'type']
        }
      ]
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
    console.error('获取用药记录列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用药记录列表失败',
      error: error.message
    });
  }
};

// 获取用药记录详情
exports.getMedicineRecordById = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await MedicineRecord.findByPk(id, {
      include: [
        {
          model: Medicine,
          attributes: ['name', 'description', 'usage', 'dosage']
        },
        {
          model: Device,
          attributes: ['name', 'type']
        }
      ]
    });

    if (!record) {
      return res.status(404).json({
        code: 404,
        message: '用药记录不存在'
      });
    }

    res.json({
      code: 0,
      message: 'success',
      data: record
    });
  } catch (error) {
    console.error('获取用药记录详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取用药记录详情失败',
      error: error.message
    });
  }
};

// 创建用药记录
exports.createMedicineRecord = async (req, res) => {
  try {
    const { medicineId, medicineName, takeTime, useTime, quantity, type, deviceId, deviceName } = req.body;

    const record = await MedicineRecord.create({
      medicineId,
      medicineName,
      takeTime,
      useTime,
      quantity,
      type,
      deviceId,
      deviceName
    });

    // 如果是取药记录，更新药品数量
    if (type === 'take') {
      const medicine = await Medicine.findByPk(medicineId);
      if (medicine) {
        await medicine.update({
          quantity: medicine.quantity - quantity
        });
      }
    }

    res.json({
      code: 0,
      message: 'success',
      data: record
    });
  } catch (error) {
    console.error('创建用药记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '创建用药记录失败',
      error: error.message
    });
  }
};

// 更新用药记录
exports.updateMedicineRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const { takeTime, useTime, quantity, type } = req.body;

    const record = await MedicineRecord.findByPk(id);
    if (!record) {
      return res.status(404).json({
        code: 404,
        message: '用药记录不存在'
      });
    }

    // 如果修改了数量，需要更新药品库存
    if (quantity !== record.quantity) {
      const medicine = await Medicine.findByPk(record.medicineId);
      if (medicine) {
        const quantityDiff = record.quantity - quantity;
        await medicine.update({
          quantity: medicine.quantity + quantityDiff
        });
      }
    }

    await record.update({
      takeTime,
      useTime,
      quantity,
      type
    });

    res.json({
      code: 0,
      message: 'success',
      data: record
    });
  } catch (error) {
    console.error('更新用药记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新用药记录失败',
      error: error.message
    });
  }
};

// 删除用药记录
exports.deleteMedicineRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await MedicineRecord.findByPk(id);
    if (!record) {
      return res.status(404).json({
        code: 404,
        message: '用药记录不存在'
      });
    }

    // 如果是取药记录，需要恢复药品库存
    if (record.type === 'take') {
      const medicine = await Medicine.findByPk(record.medicineId);
      if (medicine) {
        await medicine.update({
          quantity: medicine.quantity + record.quantity
        });
      }
    }

    await record.destroy();

    res.json({
      code: 0,
      message: 'success'
    });
  } catch (error) {
    console.error('删除用药记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除用药记录失败',
      error: error.message
    });
  }
};
