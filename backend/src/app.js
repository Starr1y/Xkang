require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { sequelize } = require('./config/database');
const routes = require('./routes/index');
const reminderScheduler = require('./services/reminderScheduler');

const app = express();

// 中间件
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:8080').split(',').map(origin => origin.trim()),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    scheduler: reminderScheduler.getStatus()
  });
});

// API路由
app.use('/api', routes);

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  });
});

// 启动服务器
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.BIND_HOST || '127.0.0.1';

async function startServer() {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 同步数据库模型（生产环境建议关闭force选项）
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ force: false });
      console.log('数据库模型同步完成');
    }

    // 启动定时提醒调度器
    await reminderScheduler.start();

    // 启动HTTP服务器
    app.listen(PORT, HOST, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`环境: ${process.env.NODE_ENV || 'development'}`);
      console.log(`健康检查: http://${HOST}:${PORT}/health`);
      console.log(`API 前缀: /api`);
    });

    // 优雅关闭处理
    process.on('SIGTERM', async () => {
      console.log('收到SIGTERM信号，正在关闭服务器...');
      reminderScheduler.stop();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      console.log('收到SIGINT信号，正在关闭服务器...');
      reminderScheduler.stop();
      process.exit(0);
    });

  } catch (error) {
    console.error('启动失败:', error);
    process.exit(1);
  }
}

startServer();
