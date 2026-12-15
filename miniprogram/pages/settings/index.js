const apiService = require('../../utils/api');

Page({
  data: {
    serverStatus: 'checking', // checking, connected, disconnected
    serverInfo: {
      url: '',
      responseTime: 0,
      lastCheck: ''
    },
    settings: {
      autoConnect: true,
      notificationEnabled: true,
      soundEnabled: true,
      vibrationEnabled: true
    }
  },

  onLoad() {
    this.checkServerStatus();
    this.loadSettings();
  },

  onShow() {
    this.checkServerStatus();
  },

  // 检查本地数据读取状态
  async checkServerStatus() {
    this.setData({ serverStatus: 'checking' });
    try {
      const startTime = Date.now();
      await apiService.medicineRecord.list();
      const responseTime = Date.now() - startTime;
      this.setData({
        serverStatus: 'connected',
        serverInfo: {
          url: '本地存储',
          responseTime: responseTime,
          lastCheck: new Date().toLocaleString()
        }
      });
    } catch (error) {
    this.setData({
        serverStatus: 'disconnected',
        serverInfo: {
          url: '本地存储',
          responseTime: 0,
          lastCheck: new Date().toLocaleString()
        }
      });
    }
  },

  // 仅保留设置相关方法
  loadSettings() {
    try {
      const settings = wx.getStorageSync('settings') || this.data.settings;
      this.setData({ settings });
    } catch (e) {}
  },
  saveSettings() {
    wx.setStorageSync('settings', this.data.settings);
  },
  toggleSetting(e) {
    const key = e.currentTarget.dataset.key;
    const value = e.detail.value;
    this.setData({
      [`settings.${key}`]: value
    });
    this.saveSettings();
  }
});
