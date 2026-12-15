# Xkang 智能药箱

`miniprogram/` 是微信原生小程序，包含药箱、药品编辑、健康记录和设置页面。`backend/` 是 Express + Sequelize + MySQL API，包含用户、设备、药品、用药记录和提醒调度。

## 打开微信小程序

用微信开发者工具导入 `miniprogram/`。仓库使用测试 AppID，真机调试时请在开发者工具里选择自己的小程序 AppID。

当前页面通过微信本地存储读取和保存数据，首次运行会载入演示条目。后端可独立运行，当前小程序页面还没有接入后端 API。

## 启动本地后端

安装 Node.js、npm 和 MySQL。在本地 MySQL 中创建数据库，再为连接账号授予该库的开发权限。

```sql
CREATE DATABASE IF NOT EXISTS smart_medicine_box CHARACTER SET utf8mb4;
```

在 PowerShell 中进入后端目录并复制配置模板。

```powershell
cd backend
Copy-Item .env.example .env
npm ci
```

在 `.env` 中填入本地数据库账号和密码，并为 `JWT_SECRET` 生成随机值。保留 `NODE_ENV=development` 时，启动会按 Sequelize 模型创建缺少的表。

```powershell
npm start
```

访问 `http://127.0.0.1:3000/health` 检查服务。药品、用药记录和用药提醒的 API 分别从 `/api/medicines`、`/api/medicine-records` 和 `/api/medication-reminders` 进入。

当前 API 用于本地开发，默认只监听回环地址。业务路由尚未启用完整的访问控制。提醒调度器当前通过日志记录通知，硬件联调时可在 `.env` 中配置 `DEVICE_HOST`。
