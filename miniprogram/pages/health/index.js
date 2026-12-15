const apiService = require('../../utils/api');

let syncTimer = null; // 定时器句柄
let lastMedicineQuantities = {}; // 上一次的药品数量快照

Page({
  data: {
    medicineRecords: [],
    medicines: []
  },

  onLoad() {
    this.loadMedicines();
    this.loadMedicineRecords();
  },

  onShow() {
    this.loadMedicines();
    this.loadMedicineRecords();
    this.startMedicineSync();
  },

  onHide() {
    this.stopMedicineSync();
  },

  onUnload() {
    this.stopMedicineSync();
  },

  // 从API加载药品列表
  async loadMedicines() {
    try {
      console.log('开始加载药品信息...');

      // 使用和药箱页面相同的API服务方法
      const apiService = require('../../utils/api');

      if (!apiService || !apiService.medicineRecord) {
        console.error('apiService 未正确加载');
        wx.showToast({
          title: '服务初始化失败',
          icon: 'none',
          duration: 2000
        });
        this.setData({ medicines: [] });
        return;
      }

      const response = await apiService.medicineRecord.list();
      console.log('API返回的药品数据:', response);

      if (response && response.data) {
        console.log('API返回的药品数据:', response.data);

        // 处理药品数据 - 支持多种数据格式
        let medicinesData = response.data;
        if (response.data.list) {
          medicinesData = response.data.list;
        }

        const medicines = medicinesData.map(item => {
          console.log('处理药品项:', item);
          return {
            id: item.id || item._id || item.medicineId || '',
            medicineName: item.medicineName || item.name || '未知药品',
            quantity: item.quantity || item.stock || 0,
            box: item.box || item.deviceId || 1,
            spec: item.spec || item.specification || '',
            expiryDate: item.expiry_date_new || item.expiryDate || '',
            unit: item.unit || '片',
            deviceId: item.deviceId || 0
          };
        });

        console.log('处理后的药品列表:', medicines);
        console.log('药品数量:', medicines.length);

        // 显示所有药品，包括数量为0的
        this.setData({ medicines });
      } else {
        console.warn('API返回数据格式不正确:', response);
        this.setData({ medicines: [] });
      }
    } catch (error) {
      console.error('加载药品信息失败:', error);

      // 如果是502错误，显示模拟数据
      if (error.code === 502 || (error.errMsg && error.errMsg.includes('502'))) {
        console.log('后端服务不可用，显示模拟数据');
        const mockMedicines = [
          {
            id: '1',
            medicineName: '阿莫西林胶囊',
            quantity: 10,
            box: 1,
            spec: '0.25g*24粒',
            expiryDate: '2024-12-31',
            unit: '粒'
          },
          {
            id: '2',
            medicineName: '布洛芬片',
            quantity: 15,
            box: 2,
            spec: '0.1g*20片',
            expiryDate: '2024-11-30',
            unit: '片'
          }
        ];
        this.setData({ medicines: mockMedicines });
        wx.showToast({
          title: '显示模拟数据',
          icon: 'none',
          duration: 2000
        });
        return;
      }

      wx.showToast({
        title: '加载药品信息失败',
        icon: 'none'
      });
      this.setData({ medicines: [] });
    }
  },

  // 加载用药记录
  loadMedicineRecords() {
    const records = wx.getStorageSync('medicineRecords') || [];
    this.setData({ medicineRecords: records });
  },

  // 清除最近记录
  clearMedicineRecords() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有最近记录吗？此操作不可恢复。',
      confirmText: '确定清除',
      confirmColor: '#ff4444',
      success: (res) => {
        if (res.confirm) {
          // 清除本地存储的记录
          wx.removeStorageSync('medicineRecords');

          // 更新页面数据
          this.setData({ medicineRecords: [] });

          // 显示成功提示
          wx.showToast({
            title: '记录已清除',
            icon: 'success',
            duration: 2000
          });

          console.log('最近记录已清除');
        }
      }
    });
  },

  // 删除单条记录
  deleteRecord(e) {
    const { index } = e.currentTarget.dataset;
    const records = this.data.medicineRecords;

    if (index >= 0 && index < records.length) {
      wx.showModal({
        title: '确认删除',
        content: `确定要删除这条记录吗？\n${records[index].medicineName} - ${records[index].time}`,
        confirmText: '确定删除',
        confirmColor: '#ff4444',
        success: (res) => {
          if (res.confirm) {
            // 删除指定索引的记录
            records.splice(index, 1);

            // 更新本地存储
            wx.setStorageSync('medicineRecords', records);

            // 更新页面数据
            this.setData({ medicineRecords: records });

            // 显示成功提示
            wx.showToast({
              title: '记录已删除',
              icon: 'success',
              duration: 1500
            });

            console.log('单条记录已删除，索引:', index);
          }
        }
      });
    }
  },

  // 加药功能
  async addMedicine(e) {
    const { box } = e.currentTarget.dataset;
    if (!box) {
      wx.showToast({ title: '格口信息错误', icon: 'none' });
      return;
    }

    try {
      console.log('开始加药，格口:', box);

      // 找到当前药品的当前数量
      const currentMedicine = this.data.medicines.find(item => item.box == box);
      if (!currentMedicine) {
        wx.showToast({ title: '未找到该格口的药品', icon: 'none' });
        return;
      }

      const currentQuantity = currentMedicine.quantity || 0;
      const newQuantity = currentQuantity + 1;

      console.log('加药计算:', { currentQuantity, newQuantity });

      // 使用API服务更新数量
      const apiService = require('../../utils/api');
      const response = await apiService.medicineRecord.updateByBox(box, {
        quantity: newQuantity
      });

      console.log('API响应:', response);

      // 支持多种响应格式
      let finalQuantity = newQuantity; // 默认使用计算出的新数量

      if (response && response.data) {
        // 如果后端返回了新的数量，使用后端返回的
        if (response.data.quantity !== undefined) {
          finalQuantity = response.data.quantity;
        } else if (response.data.success && response.data.data && response.data.data.quantity !== undefined) {
          finalQuantity = response.data.data.quantity;
        }
      }

      console.log('加药成功，新数量:', finalQuantity);

      // 更新本地药品列表
      const medicines = this.data.medicines.map(item => {
        if (item.box == box) {
          return { ...item, quantity: finalQuantity };
        }
        return item;
      });

      // 记录操作
      const record = {
        id: Date.now(),
        medicineName: medicines.find(item => item.box == box)?.medicineName || '未知药品',
        time: new Date().toLocaleString(),
        type: 'add',
        quantity: 1
      };

      const records = [record, ...this.data.medicineRecords];
      wx.setStorageSync('medicineRecords', records);

      this.setData({
        medicines,
        medicineRecords: records
      });

      wx.showToast({
        title: '加药成功',
        icon: 'success'
      });
    } catch (error) {
      console.error('加药失败:', error);
      wx.showToast({
        title: '加药失败',
        icon: 'none'
      });
    }
  },

  // 用药功能
  async useMedicine(e) {
    const { box } = e.currentTarget.dataset;
    if (!box) {
      wx.showToast({ title: '格口信息错误', icon: 'none' });
      return;
    }

    try {
      console.log('开始用药，格口:', box);

      // 找到当前药品的当前数量
      const currentMedicine = this.data.medicines.find(item => item.box == box);
      if (!currentMedicine) {
        wx.showToast({ title: '未找到该格口的药品', icon: 'none' });
        return;
      }

      const currentQuantity = currentMedicine.quantity || 0;
      if (currentQuantity <= 0) {
        wx.showToast({ title: '药品数量不足', icon: 'none' });
        return;
      }

      const newQuantity = currentQuantity - 1;

      console.log('用药计算:', { currentQuantity, newQuantity });

      // 使用API服务更新数量
      const apiService = require('../../utils/api');
      const response = await apiService.medicineRecord.updateByBox(box, {
        quantity: newQuantity
      });

      console.log('API响应:', response);

      // 支持多种响应格式
      let finalQuantity = newQuantity; // 默认使用计算出的新数量

      if (response && response.data) {
        // 如果后端返回了新的数量，使用后端返回的
        if (response.data.quantity !== undefined) {
          finalQuantity = response.data.quantity;
        } else if (response.data.success && response.data.data && response.data.data.quantity !== undefined) {
          finalQuantity = response.data.data.quantity;
        }
      }

      console.log('用药成功，新数量:', finalQuantity);

      // 更新本地药品列表
      const medicines = this.data.medicines.map(item => {
        if (item.box == box) {
          return { ...item, quantity: finalQuantity };
        }
        return item;
      });

      // 记录操作
      const record = {
        id: Date.now(),
        medicineName: medicines.find(item => item.box == box)?.medicineName || '未知药品',
        time: new Date().toLocaleString(),
        type: 'use',
        quantity: 1
      };

      const records = [record, ...this.data.medicineRecords];
      wx.setStorageSync('medicineRecords', records);

      this.setData({
        medicines,
        medicineRecords: records
      });

      wx.showToast({
        title: '用药成功',
        icon: 'success'
      });
    } catch (error) {
      console.error('用药失败:', error);
      wx.showToast({
        title: '用药失败',
        icon: 'none'
      });
    }
  },

  // 定时同步药品数量
  startMedicineSync() {
    if (syncTimer) clearInterval(syncTimer);
    // 立即保存一次快照
    lastMedicineQuantities = {};
    (this.data.medicines || []).forEach(item => {
      lastMedicineQuantities[item.box] = item.quantity || 0;
    });
    // 每5秒同步一次
    syncTimer = setInterval(() => {
      this.syncMedicineRecords();
    }, 5000);
  },

  stopMedicineSync() {
    if (syncTimer) {
      clearInterval(syncTimer);
      syncTimer = null;
    }
  },

  // 拉取药品数据并对比数量变化
  async syncMedicineRecords() {
    const apiService = require('../../utils/api');
    try {
      const res = await apiService.medicineRecord.list();
      let medicinesData = res.data;
      if (res.data && res.data.list) medicinesData = res.data.list;
      const newMedicines = (medicinesData || []).map(item => ({
        id: item.id || item._id || item.medicineId || '',
        medicineName: item.medicineName || item.name || '未知药品',
        quantity: item.quantity || item.stock || 0,
        box: item.box || item.deviceId || 1,
        spec: item.spec || item.specification || '',
        expiryDate: item.expiry_date_new || item.expiryDate || '',
        unit: item.unit || '片',
        deviceId: item.deviceId || 0
      }));
      let hasChange = false;
      let newRecords = this.data.medicineRecords || [];
      newMedicines.forEach(item => {
        const oldQty = lastMedicineQuantities[item.box] ?? item.quantity;
        const newQty = item.quantity;
        if (newQty > oldQty) {
          // 自动加药记录
          newRecords = [{
            id: Date.now() + Math.random(),
            medicineName: item.medicineName || '未知药品',
            time: new Date().toLocaleString(),
            type: 'add',
            quantity: newQty - oldQty
          }, ...newRecords];
          hasChange = true;
        } else if (newQty < oldQty) {
          // 自动取药记录
          newRecords = [{
            id: Date.now() + Math.random(),
            medicineName: item.medicineName || '未知药品',
            time: new Date().toLocaleString(),
            type: 'use',
            quantity: oldQty - newQty
          }, ...newRecords];
          hasChange = true;
        }
        // 更新快照
        lastMedicineQuantities[item.box] = newQty;
      });
      if (hasChange) {
        wx.setStorageSync('medicineRecords', newRecords);
        this.setData({ medicineRecords: newRecords });
      }
      // 同步药品列表
      this.setData({ medicines: newMedicines });
    } catch (e) {
      // 可选：错误处理
    }
  },

  // 通用API请求方法（本地存储实现）
  requestAPI(url, method = 'GET', data = {}) {
    return new Promise((resolve) => {
      console.log('本地存储API请求:', {
        url,
        method,
        data
      });

      // 模拟API响应
      setTimeout(() => {
        resolve({ code: 0, data: {}, success: true });
      }, 300);
    });
  },

  // 右下角加药按钮快速加药
  addMedicineQuick() {
    // 示例：弹出药品选择列表
    const medicines = this.data.medicines || [];
    if (medicines.length === 0) {
      wx.showToast({ title: '暂无药品', icon: 'none' });
      return;
    }
    wx.showActionSheet({
      itemList: medicines.map(item => `${item.medicineName}（格口${item.box}）`),
      success: (res) => {
        const index = res.tapIndex;
        const box = medicines[index].box;
        // 复用原有加药逻辑
        this.addMedicine({ currentTarget: { dataset: { box } } });
      }
    });
  }
});
