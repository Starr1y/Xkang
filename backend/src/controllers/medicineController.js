const { Medicine } = require('../models');
const { Op } = require('sequelize');

// 获取药品列表
exports.getMedicines = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await Medicine.findAndCountAll({
      where,
      offset,
      limit: parseInt(pageSize),
      order: [['createdAt', 'DESC']]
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
    console.error('获取药品列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取药品列表失败',
      error: error.message
    });
  }
};

// 获取药品详情
exports.getMedicineById = async (req, res) => {
  try {
    const { id } = req.params;
    const medicine = await Medicine.findByPk(id);

    if (!medicine) {
      return res.status(404).json({
        code: 404,
        message: '药品不存在'
      });
    }

    res.json({
      code: 0,
      message: 'success',
      data: medicine
    });
  } catch (error) {
    console.error('获取药品详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取药品详情失败',
      error: error.message
    });
  }
};

// 创建药品
exports.createMedicine = async (req, res) => {
  try {
    const { name, description, usage, dosage, frequency, quantity, expiryDate, deviceId } = req.body;

    const medicine = await Medicine.create({
      name,
      description,
      usage,
      dosage,
      frequency,
      quantity,
      expiryDate,
      deviceId
    });

    res.json({
      code: 0,
      message: 'success',
      data: medicine
    });
  } catch (error) {
    console.error('创建药品失败:', error);
    res.status(500).json({
      code: 500,
      message: '创建药品失败',
      error: error.message
    });
  }
};

// 更新药品
exports.updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, usage, dosage, frequency, boxId, quantity, expiryDate, deviceId } = req.body;

    const medicine = await Medicine.findByPk(id);
    if (!medicine) {
      return res.status(404).json({
        code: 404,
        message: '药品不存在'
      });
    }

    await medicine.update({
      name,
      description,
      usage,
      dosage,
      frequency,
      boxId,
      quantity,
      expiryDate,
      deviceId
    });

    res.json({
      code: 0,
      message: 'success',
      data: medicine
    });
  } catch (error) {
    console.error('更新药品失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新药品失败',
      error: error.message
    });
  }
};

// 删除药品
exports.deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;

    const medicine = await Medicine.findByPk(id);
    if (!medicine) {
      return res.status(404).json({
        code: 404,
        message: '药品不存在'
      });
    }

    await medicine.destroy();

    res.json({
      code: 0,
      message: 'success'
    });
  } catch (error) {
    console.error('删除药品失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除药品失败',
      error: error.message
    });
  }
};

// 更新药品数量
exports.updateMedicineQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    const medicine = await Medicine.findByPk(id);
    if (!medicine) {
      return res.status(404).json({
        code: 404,
        message: '药品不存在'
      });
    }

    await medicine.update({ quantity });

    res.json({
      code: 0,
      message: 'success',
      data: medicine
    });
  } catch (error) {
    console.error('更新药品数量失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新药品数量失败',
      error: error.message
    });
  }
};
