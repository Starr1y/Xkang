const Device = require('../models/Device');
const axios = require('axios');
const dgram = require('dgram');
const { Op } = require('sequelize');

// 设备通信配置
const DEVICE_CONFIG = {
  host: process.env.DEVICE_HOST || '127.0.0.1',
  tcpPort: 8080,
  udpPort: 8888,
  timeout: 10000
};

// 创建设备通信实例
const deviceClient = axios.create({
  baseURL: `http://${DEVICE_CONFIG.host}:${DEVICE_CONFIG.tcpPort}`,
  timeout: DEVICE_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 创建UDP客户端
const udpClient = dgram.createSocket('udp4');

// 发送UDP消息
function sendUdpMessage(message) {
  return new Promise((resolve, reject) => {
    const buffer = Buffer.from(JSON.stringify(message));
    udpClient.send(buffer, DEVICE_CONFIG.udpPort, DEVICE_CONFIG.host, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

// 设备命令处理
const DEVICE_COMMANDS = {
  // 获取设备信息
  GET_INFO: {
    type: 'command',
    command: 'get_info',
    data: {}
  },
  // 获取设备状态
  GET_STATUS: {
    type: 'command',
    command: 'get_status',
    data: {}
  },
  // 控制设备
  CONTROL: {
    type: 'command',
    command: 'control',
    data: {
      action: '', // open/close/reset
      params: {}
    }
  },
  // 获取药品信息
  GET_MEDICINE: {
    type: 'command',
    command: 'get_medicine',
    data: {
      box_id: '' // 药盒ID
    }
  }
};

// 获取设备列表
exports.getDevices = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { serial_number: { [Op.like]: `%${keyword}%` } },
        { name: { [Op.like]: `%${keyword}%` } },
        { location: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await Device.findAndCountAll({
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
    console.error('获取设备列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取设备列表失败',
      error: error.message
    });
  }
};

// 获取设备详情
exports.getDeviceById = async (req, res) => {
  try {
    const { id } = req.params;
    const device = await Device.findByPk(id);

    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    res.json({
      code: 0,
      message: 'success',
      data: device
    });
  } catch (error) {
    console.error('获取设备详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取设备详情失败',
      error: error.message
    });
  }
};

// 创建设备
exports.createDevice = async (req, res) => {
  try {
    const { serial_number, name, type, status, location, description } = req.body;

    const device = await Device.create({
      serial_number,
      name,
      type,
      status: status || 'offline',
      location,
      description
    });

    res.json({
      code: 0,
      message: 'success',
      data: device
    });
  } catch (error) {
    console.error('创建设备失败:', error);
    res.status(500).json({
      code: 500,
      message: '创建设备失败',
      error: error.message
    });
  }
};

// 更新设备
exports.updateDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, status, location, description } = req.body;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    await device.update({
      name,
      type,
      status,
      location,
      description
    });

    res.json({
      code: 0,
      message: 'success',
      data: device
    });
  } catch (error) {
    console.error('更新设备失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新设备失败',
      error: error.message
    });
  }
};

// 删除设备
exports.deleteDevice = async (req, res) => {
  try {
    const { id } = req.params;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    await device.destroy();

    res.json({
      code: 0,
      message: 'success'
    });
  } catch (error) {
    console.error('删除设备失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除设备失败',
      error: error.message
    });
  }
};

// 获取设备状态
exports.getDeviceStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    res.json({
      code: 0,
      message: 'success',
      data: {
        id: device.id,
        serial_number: device.serial_number,
        status: device.status,
        lastHeartbeat: device.lastHeartbeat
      }
    });
  } catch (error) {
    console.error('获取设备状态失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取设备状态失败',
      error: error.message
    });
  }
};

// 更新设备状态
exports.updateDeviceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    await device.update({
      status,
      lastHeartbeat: new Date()
    });

    res.json({
      code: 0,
      message: 'success',
      data: {
        id: device.id,
        serial_number: device.serial_number,
        status: device.status,
        lastHeartbeat: device.lastHeartbeat
      }
    });
  } catch (error) {
    console.error('更新设备状态失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新设备状态失败',
      error: error.message
    });
  }
};

// 更新设备配置
exports.updateDeviceConfig = async (req, res) => {
  try {
    const { id } = req.params;
    const { ipAddress, tcpPort, udpPort } = req.body;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    // 更新设备配置
    const config = {
      ...device.config,
      ipAddress,
      tcpPort,
      udpPort
    };

    await device.update({ config });

    // 更新设备通信配置
    if (ipAddress) {
      DEVICE_CONFIG.host = ipAddress;
    }
    if (tcpPort) {
      DEVICE_CONFIG.tcpPort = tcpPort;
    }
    if (udpPort) {
      DEVICE_CONFIG.udpPort = udpPort;
    }

    res.json({
      code: 0,
      message: 'success',
      data: device
    });
  } catch (error) {
    console.error('更新设备配置失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新设备配置失败',
      error: error.message
    });
  }
};

// 发送设备命令
exports.sendCommand = async (req, res) => {
  try {
    const { id } = req.params;
    const { command, data } = req.body;

    const device = await Device.findByPk(id);
    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    // 发送命令到设备
    try {
      console.log('发送命令到设备...');

      // 构建命令消息
      const commandMessage = {
        type: 'command',
        serial_number: device.serial_number,
        command: command,
        data: data || {},
        timestamp: Date.now()
      };

      // 发送UDP命令
      await sendUdpMessage(commandMessage);

      // 设置UDP响应监听
      udpClient.once('message', (msg) => {
        console.log('收到命令响应:', msg.toString());
      });

      res.json({
        code: 0,
        message: 'success',
        data: {
          deviceId: device.id,
          serial_number: device.serial_number,
          command: command,
          protocol: 'UDP',
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.error('设备通信错误:', error.message);
      res.status(500).json({
        code: 1005,
        message: '设备通信失败: ' + error.message
      });
    }
  } catch (error) {
    console.error('系统错误:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
};

// 获取设备信息
exports.getDeviceInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const device = await Device.findByPk(id);

    if (!device) {
      return res.status(404).json({
        code: 404,
        message: '设备不存在'
      });
    }

    // 发送获取设备信息命令
    try {
      await sendUdpMessage({
        ...DEVICE_COMMANDS.GET_INFO,
        serial_number: device.serial_number,
        timestamp: Date.now()
      });

      // 设置UDP响应监听
      udpClient.once('message', (msg) => {
        console.log('收到设备信息:', msg.toString());
      });

      res.json({
        code: 0,
        message: 'success',
        data: {
          id: device.id,
          serial_number: device.serial_number,
          name: device.name,
          type: device.type,
          status: device.status,
          location: device.location,
          description: device.description,
          lastHeartbeat: device.lastHeartbeat,
          config: device.config,
          command: 'get_info',
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.error('获取设备信息失败:', error.message);
      res.status(500).json({
        code: 1005,
        message: '获取设备信息失败: ' + error.message
      });
    }
  } catch (error) {
    console.error('系统错误:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
};

// 检查设备连接状态 (用于 /device/:deviceIP/ping)
exports.checkStatus = async (req, res) => {
  try {
    const { deviceIP } = req.params;

    // 查找对应IP的设备
    const device = await Device.findOne({
      where: {
        config: {
          ipAddress: deviceIP
        }
      }
    });

    if (!device) {
      return res.status(404).json({
        code: 1002,
        message: '设备未找到'
      });
    }

    // 检查设备连接状态
    try {
      console.log('正在检查设备状态...');

      // 发送状态查询命令
      await sendUdpMessage({
        ...DEVICE_COMMANDS.GET_STATUS,
        serial_number: device.serial_number,
        timestamp: Date.now()
      });

      // 设置UDP响应监听
      udpClient.once('message', (msg) => {
        console.log('收到设备状态响应:', msg.toString());
      });

      device.status = 'online';
      device.lastHeartbeat = new Date();
      await device.save();

      res.json({
        code: 0,
        message: 'success',
        data: {
          deviceIP: deviceIP,
          serial_number: device.serial_number,
          status: device.status,
          lastHeartbeat: device.lastHeartbeat,
          protocol: 'UDP'
        }
      });
    } catch (error) {
      console.error('设备连接错误:', error.message);
      device.status = 'offline';
      await device.save();

      res.status(400).json({
        code: 1003,
        message: '设备未连接: ' + error.message,
        error: {
          message: error.message,
          code: error.code,
          response: error.response ? error.response.data : null
        }
      });
    }
  } catch (error) {
    console.error('系统错误:', error);
    res.status(500).json({
      code: 1005,
      message: error.message
    });
  }
};
