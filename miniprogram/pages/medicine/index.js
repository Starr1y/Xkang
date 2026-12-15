// pages/medicine/index.js
const apiService = require('../../utils/api');

Page({

  /**
   * 页面的初始数据
   */
  data: {
    isConnected: false,
    deviceName: '',
    deviceIP: '',
    searchKey: '',
    medicines: [],
    showDetail: false,
    currentMedicine: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('药品管理页面加载');

    // 检查设备状态
    this.checkDeviceStatus();

    // 加载药品列表
    this.loadMedicines();
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    this.checkDeviceStatus();
    this.loadMedicines();
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  },

  // 检查设备状态
  checkDeviceStatus() {
    const device = wx.getStorageSync('connectedDevice');
    if (device) {
      this.setData({
        isConnected: true,
        deviceName: device.name,
        deviceIP: device.ip
      });
    } else {
      this.setData({
        isConnected: false,
        deviceName: '',
        deviceIP: ''
      });
    }
  },

  // 加载药品列表
  loadMedicines(keyword = '') {
    const that = this;
    const params = keyword ? { medicineName: keyword } : {};

    console.log('开始加载药品列表，参数:', params);
    console.log('apiService 检查:', apiService);
    console.log('apiService.medicineRecord 检查:', apiService.medicineRecord);

    // 检查 apiService 是否正确加载
    if (!apiService || !apiService.medicineRecord) {
      console.error('apiService 未正确加载');
      wx.showToast({
        title: '服务初始化失败',
        icon: 'none',
        duration: 2000
      });
      that.setData({ medicines: [] });
      return;
    }

    apiService.medicineRecord.list(params).then(res => {
      console.log('API 返回数据:', res);

      // 确保 res.data 存在且有正确的结构
      if (!res || !res.data) {
        console.warn('API 返回数据格式不正确:', res);
        that.setData({ medicines: [] });
        return;
      }

      // 字段映射，添加默认值处理
      const medicines = (res.data.list || res.data || []).map(item => {
        // 处理服用日期：将category字段解析为周几显示
        let takingDate = '';
        if (item.category) {
          try {
            const categoryStr = item.category.trim();
            if (categoryStr.startsWith('{') && categoryStr.endsWith('}')) {
              // 解析C语言格式的数组 {0,1,0,1,0,1,0}
              const numbersStr = categoryStr.slice(1, -1); // 去掉 { }
              if (numbersStr) {
                const weekdayArray = numbersStr.split(',').map(num => parseInt(num.trim())).filter(num => !isNaN(num));
                if (weekdayArray.length === 7) {
                  const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
                  const selectedWeekdays = weekdayArray.map((value, index) => value === 1 ? weekdayNames[index] : null).filter(day => day !== null);
                  takingDate = selectedWeekdays.join('、');
                } else {
                  // 兼容旧格式
                  const weekdayNumbers = weekdayArray.filter(num => num > 0 && num <= 7);
                  const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
                  takingDate = weekdayNumbers.map(num => weekdayNames[num - 1]).join('、');
                }
              }
            } else {
              // 兼容JSON格式
              const weekdayArray = JSON.parse(item.category);
              if (Array.isArray(weekdayArray) && weekdayArray.length === 7) {
                const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
                const selectedWeekdays = weekdayArray.map((value, index) => value === 1 ? weekdayNames[index] : null).filter(day => day !== null);
                takingDate = selectedWeekdays.join('、');
              } else {
                takingDate = item.category.replace(/^[\[\](){}]+|[\[\](){}]+$/g, '');
              }
            }
          } catch (e) {
            // 如果解析失败，直接去掉括号
            takingDate = item.category.replace(/^[\[\](){}]+|[\[\](){}]+$/g, '');
          }
        }

        return {
          id: item.id || item._id || item.medicineId || '',
          _id: item._id || item.id || item.medicineId || '',
          medicineId: item.medicineId || item.id || item._id || '',
          name: item.medicineName || item.name || '未知药品',
          specification: item.spec || item.specification || '', // spec
          frequency: item.notice || item.frequency || '', // notice 作为频率
          stock: item.quantity || item.stock || 0,
          expiryDate: item.expiry_date_new || item.expiryDate || '',
          description: item.medicine_description || item.storage || item.description || '', // 新的药品说明字段
          usage: item.usage_method || item.category || item.usage || '', // 新的用法用量字段
          takingDate: takingDate, // 服用日期：去掉两端括号的category字段
          deviceId: item.deviceId || '',
          box: item.box || item.deviceId || '' // 添加格口字段
        };
      });

      console.log('处理后的药品列表:', medicines);
      that.setData({ medicines });
    }).catch((error) => {
      console.error('获取药品列表失败:', error);

      // 如果是502错误，显示模拟数据
      if (error.code === 502 || (error.errMsg && error.errMsg.includes('502'))) {
        console.log('后端服务不可用，显示模拟数据');
        const mockMedicines = [
          {
            id: '1',
            name: '阿莫西林胶囊',
            specification: '0.25g*24粒',
            frequency: '一日三次',
            stock: 10,
            expiryDate: '2024-12-31',
            description: '抗生素类药物',
            usage: '饭后服用',
            takingDate: '2024-01-15',
            deviceId: '112'
          },
          {
            id: '2',
            name: '布洛芬片',
            specification: '0.1g*20片',
            frequency: '一日两次',
            stock: 15,
            expiryDate: '2024-11-30',
            description: '解热镇痛药',
            usage: '饭后服用',
            takingDate: '2024-01-20',
            deviceId: '112'
          }
        ];
        that.setData({ medicines: mockMedicines });
        wx.showToast({
          title: '显示模拟数据',
          icon: 'none',
          duration: 2000
        });
        return;
      }

      wx.showToast({
        title: '获取药品失败',
        icon: 'none',
        duration: 2000
      });
      // 设置空列表，避免页面报错
      that.setData({ medicines: [] });
    });
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchKey: e.detail.value });
  },

  // 执行搜索
  onSearch() {
    const searchKey = this.data.searchKey;
    this.loadMedicines(searchKey);
  },


  // 显示药品详情
  showMedicineDetail(e) {
    let id = e.currentTarget.dataset.id;
    if (typeof id === 'string') id = id.trim();

    console.log('点击药品，ID:', id);
    console.log('当前药品列表:', this.data.medicines);

    // 增强ID匹配逻辑，支持多种ID字段
    const medicine = this.data.medicines.find(item => {
      const itemId = item.id || item._id || item.medicineId;
      const match = String(itemId) === String(id);
      console.log('比较ID:', { itemId, id, match });
      return match;
    });

    if (medicine) {
      console.log('找到药品:', medicine);
      this.setData({ showDetail: true, currentMedicine: medicine });
    } else {
      console.error('未找到药品，ID:', id);
      console.log('所有药品ID:', this.data.medicines.map(item => ({
        id: item.id,
        _id: item._id,
        medicineId: item.medicineId,
        name: item.name
      })));
      wx.showToast({ title: '未找到药品', icon: 'none' });
    }
  },

  // 隐藏药品详情
  hideMedicineDetail() {
    this.setData({
      showDetail: false,
      currentMedicine: null
    });
  },

  // 添加药品
  addMedicine() {
    wx.navigateTo({
      url: '/pages/medicine/edit/index',
      success: () => {
        console.log('跳转到添加药品页面成功');
      },
      fail: (error) => {
        console.error('跳转失败：', error);
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        });
      }
    });
  },

  // 导航到设置页面
  navigateToSettings() {
    wx.switchTab({
      url: '/pages/settings/index',
      success: () => {
        console.log('跳转到设置页面成功');
      },
      fail: (error) => {
        console.error('跳转失败：', error);
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        });
      }
    });
  },

  // 编辑药品
  editMedicine() {
    const { currentMedicine } = this.data;
    console.log('点击编辑', currentMedicine);

    // 获取有效的ID
    const medicineId = currentMedicine.id || currentMedicine._id || currentMedicine.medicineId;

    if (currentMedicine && medicineId) {
      console.log('使用ID跳转编辑:', medicineId);
      wx.navigateTo({
        url: `/pages/medicine/edit/index?id=${medicineId}`,
        success: () => {
          console.log('跳转到编辑药品页面成功');
        },
        fail: (error) => {
          console.error('跳转失败：', error);
          wx.showToast({
            title: '跳转失败',
            icon: 'none'
          });
        }
      });
    } else {
      console.error('药品ID无效:', currentMedicine);
      wx.showToast({ title: '未选中药品或ID无效', icon: 'none' });
    }
  },

  // 删除药品
  deleteMedicine() {
    const that = this;
    const currentMedicine = this.data.currentMedicine;
    if (!currentMedicine || !currentMedicine.id) {
      wx.showToast({ title: '未选中药品', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个药品吗？',
      success: function(res) {
        if (res.confirm) {
          // 使用格口号删除药品
          const box = currentMedicine.box || currentMedicine.deviceId;
          if (box) {
            apiService.medicineRecord.deleteByBox(box).then(() => {
              wx.showToast({ title: '删除成功', icon: 'success' });
              that.setData({ showDetail: false, currentMedicine: null });
              that.loadMedicines();
            }).catch(() => {
              wx.showToast({ title: '删除失败', icon: 'none' });
            });
          } else {
            // 如果没有格口号，回退到使用ID
            apiService.medicineRecord.delete(currentMedicine.id).then(() => {
              wx.showToast({ title: '删除成功', icon: 'success' });
              that.setData({ showDetail: false, currentMedicine: null });
              that.loadMedicines();
            }).catch(() => {
              wx.showToast({ title: '删除失败', icon: 'none' });
            });
          }
        }
      }
    });
  }
});
