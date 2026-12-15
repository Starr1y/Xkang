const apiService = require('../../../utils/api');

Page({
  data: {
    name: '',
    stock: '',
    expiryDate: '',
    usageMethod: '',
    medicineDescription: '',
    isEdit: false,
    id: null,
    medicineId: null,
    timeOptions: ['早', '中', '晚'],
    timeIndex: 0,
    weekdayOptions: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    selectedWeekdays: [false, false, false, false, false, false, false], // 选中的周几
    slotOptions: ['1', '2', '3', '4', '5', '6', '7', '8'], // 所有格口选项
    slotIndex: 0,
    occupiedSlots: [], // 已占用的格口
    availableSlots: [], // 可用的格口
    availableSlotOptions: [], // 可用的格口选项（用于选择器显示）
    currentMedicineBox: null // 当前编辑的药品格口
  },

  onLoad(options) {
    console.log('编辑页面加载，参数:', options);

    if (options.id) {
      console.log('编辑模式，药品ID:', options.id);
      this.setData({ isEdit: true });
      // 先加载药品数据，再加载格口信息
      this.loadMedicineData(options.id);
    } else {
      console.log('新增模式');
      // 新增模式：直接加载格口信息
      this.loadOccupiedSlots();
    }
  },

  onShow() {
    // 每次显示页面时重新加载已占用格口
    this.loadOccupiedSlots();
  },

  // 加载已占用的格口信息
  async loadOccupiedSlots() {
    try {
      console.log('开始加载已占用格口信息...');

      // 使用正确的API接口获取所有药品信息
      const response = await apiService.medicineRecord.list();

      if (response && response.data) {
        // 提取已占用的格口
        const medicineList = response.data.list || response.data || [];
        const occupiedSlots = medicineList.map(item => item.box).filter(box => box != null);

        console.log('已占用的格口:', occupiedSlots);

        // 计算可用的格口
        let availableSlots = [];
        let availableSlotOptions = [];

        if (this.data.isEdit && this.data.currentMedicineBox) {
          // 编辑模式：包含当前药品的格口，排除其他已占用格口
          availableSlots = this.data.slotOptions.filter(slot => {
            const slotNum = Number(slot);
            const currentBox = Number(this.data.currentMedicineBox);
            // 如果是当前药品的格口，或者没有被其他药品占用，则可用
            return slotNum === currentBox || !occupiedSlots.includes(slotNum);
          });
        } else {
          // 新增模式：排除所有已占用格口
          availableSlots = this.data.slotOptions.filter(slot =>
            !occupiedSlots.includes(Number(slot))
          );
        }

        // 生成可用格口的选项数组（用于选择器显示）
        availableSlotOptions = availableSlots;

        console.log('可用的格口:', availableSlots);
        console.log('可用格口选项:', availableSlotOptions);

        this.setData({
          occupiedSlots,
          availableSlots,
          availableSlotOptions
        });

        // 在编辑模式下，确保当前药品的格口被正确选中
        if (this.data.isEdit && this.data.currentMedicineBox) {
          const currentBoxStr = String(this.data.currentMedicineBox);
          const currentSlotIndex = availableSlotOptions.indexOf(currentBoxStr);
          if (currentSlotIndex >= 0) {
            this.setData({ slotIndex: currentSlotIndex });
            console.log('编辑模式：设置当前格口索引为', currentSlotIndex);
          }
        } else if (availableSlots.length > 0) {
          // 新增模式：如果当前选择的格口不可用，重置为第一个可用格口
          const currentSlot = this.data.slotOptions[this.data.slotIndex];
          if (!availableSlots.includes(currentSlot)) {
            const newSlotIndex = 0; // 重置为第一个可用格口
            this.setData({ slotIndex: newSlotIndex });
            console.log('新增模式：重置格口索引为', newSlotIndex);
          }
        }
      } else {
        // 如果没有数据，显示所有格口
        console.log('没有药品数据，显示所有格口');
        this.setData({
          occupiedSlots: [],
          availableSlots: this.data.slotOptions,
          availableSlotOptions: this.data.slotOptions
        });
      }
    } catch (error) {
      console.error('加载已占用格口失败:', error);
      wx.showToast({
        title: '加载格口信息失败',
        icon: 'none'
      });
      // 如果加载失败，显示所有格口
      this.setData({
        occupiedSlots: [],
        availableSlots: this.data.slotOptions,
        availableSlotOptions: this.data.slotOptions
      });
    }
  },

  loadMedicineData(id) {
    const that = this;
    console.log('开始加载药品数据，ID:', id);

    apiService.medicineRecord.list().then(res => {
      console.log('API返回的药品列表:', res);

      // 确保 res.data 存在且有正确的结构
      if (!res || !res.data) {
        console.warn('API 返回数据格式不正确:', res);
        wx.showToast({ title: '数据格式错误', icon: 'none' });
        return;
      }

      // 支持多种数据结构
      const medicineList = res.data.list || res.data || [];
      console.log('药品列表:', medicineList);

      // 尝试多种ID字段匹配
      const medicine = medicineList.find(item => {
        const itemId = item.id || item._id || item.medicineId;
        return String(itemId) === String(id);
      });

      if (medicine) {
        console.log('找到药品数据:', medicine);

        // 处理周几服药数据
        let selectedWeekdays = [false, false, false, false, false, false, false];
        if (medicine.category) {
          try {
            // 解析C语言格式的数组 {0,1,0,1,0,1,0}
            const categoryStr = medicine.category.trim();
            if (categoryStr.startsWith('{') && categoryStr.endsWith('}')) {
              const numbersStr = categoryStr.slice(1, -1); // 去掉 { }
              if (numbersStr) {
                const weekdayArray = numbersStr.split(',').map(num => parseInt(num.trim())).filter(num => !isNaN(num));
                if (weekdayArray.length === 7) {
                  // 新格式：固定长度为7的数组，1表示需要服药
                  selectedWeekdays = weekdayArray.map(value => value === 1);
                } else {
                  // 兼容旧格式：{1,2,3} 表示周几服药
                  selectedWeekdays = selectedWeekdays.map((_, index) =>
                    weekdayArray.includes(index + 1)
                  );
                }
              }
            } else {
              // 兼容JSON格式
              const weekdayArray = JSON.parse(medicine.category);
              if (Array.isArray(weekdayArray) && weekdayArray.length === 7) {
                // 新格式：固定长度为7的数组
                selectedWeekdays = weekdayArray.map(value => value === 1);
              } else if (Array.isArray(weekdayArray)) {
                // 兼容旧格式
                selectedWeekdays = selectedWeekdays.map((_, index) =>
                  weekdayArray.includes(index + 1)
                );
              }
            }
          } catch (e) {
            console.warn('解析周几服药数据失败:', e);
          }
        }

        // 处理服药时间
        let timeIndex = 0; // 默认早
        if (medicine.time_type) {
          timeIndex = Math.max(0, Math.min(Number(medicine.time_type) - 1, 2)); // 确保在0-2范围内
        }

        console.log('处理后的数据:', {
          name: medicine.medicineName,
          stock: medicine.quantity,
          expiryDate: medicine.expiry_date_new || medicine.expiryDate,
          usageMethod: medicine.usage_method || '',
          medicineDescription: medicine.medicine_description || medicine.storage,
          selectedWeekdays,
          timeIndex,
          currentMedicineBox: medicine.box
        });

        that.setData({
          id: medicine.id || medicine._id || medicine.medicineId,
          medicineId: medicine.medicineId || medicine.id || medicine._id,
          name: medicine.medicineName,
          stock: medicine.quantity,
          expiryDate: medicine.expiry_date_new || medicine.expiryDate,
          usageMethod: medicine.usage_method || '',
          medicineDescription: medicine.medicine_description || medicine.storage,
          selectedWeekdays: selectedWeekdays,
          timeIndex: timeIndex,
          currentMedicineBox: medicine.box
        });

        // 加载完药品数据后，重新加载格口信息以正确设置格口索引
        that.loadOccupiedSlots().then(() => {
          console.log('格口信息加载完成，当前药品格口:', medicine.box);
          console.log('可用格口选项:', that.data.availableSlotOptions);

          // 在可用格口中找到当前药品的格口索引
          const availableSlotIndex = that.data.availableSlotOptions.indexOf(String(medicine.box));
          console.log('格口索引查找:', {
            medicineBox: medicine.box,
            availableSlotOptions: that.data.availableSlotOptions,
            foundIndex: availableSlotIndex
          });

          if (availableSlotIndex >= 0) {
            that.setData({
              slotIndex: availableSlotIndex
            });
            console.log('设置格口索引成功:', availableSlotIndex);
          } else {
            console.warn('未找到对应的格口索引，使用默认值0');
            that.setData({
              slotIndex: 0
            });
          }
        }).catch((error) => {
          console.error('加载格口信息失败:', error);
        });
      } else {
        console.error('未找到ID为', id, '的药品');
        console.log('所有药品ID:', medicineList.map(item => ({
          id: item.id,
          _id: item._id,
          medicineId: item.medicineId,
          name: item.medicineName || item.name
        })));
        wx.showToast({ title: '未找到药品数据', icon: 'none' });
      }
    }).catch((error) => {
      console.error('加载药品数据失败:', error);
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  // 输入框值变化处理
  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    if (field !== 'deviceId') {
    this.setData({
      [field]: e.detail.value
    });
    }
  },

  // 选择单位
  bindUnitChange(e) {
    this.setData({
      unitIndex: e.detail.value,
      unit: this.data.units[e.detail.value]
    });
  },

  // 选择有效期
  bindExpiryDateChange(e) {
    this.setData({
      expiryDate: e.detail.value
    });
  },

  // 选择图片
  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          image: res.tempFilePaths[0]
        });
      }
    });
  },

  onTimeChange(e) {
    this.setData({
      timeIndex: e.detail.value
    });
  },

  onSlotChange(e) {
    const selectedIndex = e.detail.value;
    const selectedSlot = this.data.availableSlotOptions[selectedIndex];

    console.log('选择的格口:', selectedSlot, '索引:', selectedIndex);

    this.setData({
      slotIndex: selectedIndex
    });
  },

  // 切换周几选择
  toggleWeekday(e) {
    const index = e.currentTarget.dataset.index;
    const selectedWeekdays = [...this.data.selectedWeekdays];
    selectedWeekdays[index] = !selectedWeekdays[index];

    console.log('切换周几选择:', index, selectedWeekdays);

    this.setData({
      selectedWeekdays
    });
  },

  saveMedicine() {
    const { name, stock, expiryDate, usageMethod, medicineDescription, timeIndex, slotIndex, isEdit, availableSlotOptions, selectedWeekdays, id, medicineId, currentMedicineBox } = this.data;

    console.log('=== 保存药品数据 ===');
    console.log('表单数据:', {
      name,
      stock,
      expiryDate,
      usageMethod,
      medicineDescription,
      timeIndex,
      slotIndex,
      availableSlotOptions
    });

    // 验证必填字段
    if (!name || !stock) {
      wx.showToast({
        title: '请填写药品名称和数量',
        icon: 'none'
      });
      return;
    }

    if (availableSlotOptions.length === 0) {
      wx.showToast({
        title: '没有可用的格口',
        icon: 'none'
      });
      return;
    }

    // 确保slotIndex有效
    const validSlotIndex = Math.max(0, Math.min(slotIndex, availableSlotOptions.length - 1));
    const slot = Number(availableSlotOptions[validSlotIndex]);

    // 处理周几服药数据 - 生成固定长度为7的数组
    const weekdayArray = selectedWeekdays.map(selected => selected ? 1 : 0);

    console.log('格口信息:', {
      slotIndex,
      validSlotIndex,
      availableSlotOptions,
      selectedSlot: slot
    });

    console.log('周几服药信息:', {
      selectedWeekdays,
      weekdayArray
    });

    const medicineData = {
      medicineId: isEdit ? medicineId : Math.floor(Math.random() * 1000000),
      medicineName: name,
      quantity: Number(stock),
      expiry_date_new: expiryDate || null,
      usage_method: usageMethod || '',
      medicine_description: medicineDescription || '',
      category: `{${weekdayArray.join(',')}}`,
      time_type: Number(timeIndex) + 1,
      box: slot,
      deviceId: 0,
      type: 'add'
    };

    console.log('发送到后端的数据:', medicineData);
    console.log('==================');

    if (isEdit) {
      // 修正：用原格口号作为路径参数，body中box为新格口号
      const oldBox = currentMedicineBox;
      const newBox = slot;
      apiService.medicineRecord.updateByBox(oldBox, { ...medicineData, box: newBox }).then((res) => {
        console.log('修改药品成功，准备跳转:', res);
        wx.showToast({
          title: '修改成功',
          icon: 'success',
          duration: 1500
        });

        // 延迟跳转，确保Toast显示完成
        setTimeout(() => {
          console.log('执行页面跳转...');
          wx.navigateBack({
            success: () => {
              console.log('页面跳转成功');
            },
            fail: (err) => {
              console.error('页面跳转失败:', err);
              // 如果navigateBack失败，尝试使用switchTab
              wx.switchTab({
                url: '/pages/medicine/index',
                success: () => {
                  console.log('使用switchTab跳转成功');
                },
                fail: (switchErr) => {
                  console.error('switchTab也失败:', switchErr);
                }
              });
            }
          });
        }, 1500);
      }).catch((err) => {
        console.error('修改药品失败:', err);
        wx.showToast({
          title: err.message || '保存失败',
          icon: 'none',
          duration: 2000
        });
      });
    } else {
      // 新增
      apiService.medicineRecord.add(medicineData).then((res) => {
        console.log('添加药品成功，准备跳转:', res);
        wx.showToast({
          title: '添加成功',
          icon: 'success',
          duration: 1500
        });

        // 延迟跳转，确保Toast显示完成
        setTimeout(() => {
          console.log('执行页面跳转...');
          wx.navigateBack({
            success: () => {
              console.log('页面跳转成功');
            },
            fail: (err) => {
              console.error('页面跳转失败:', err);
              // 如果navigateBack失败，尝试使用switchTab
              wx.switchTab({
                url: '/pages/medicine/index',
                success: () => {
                  console.log('使用switchTab跳转成功');
                },
                fail: (switchErr) => {
                  console.error('switchTab也失败:', switchErr);
                }
              });
            }
          });
        }, 1500);
      }).catch((err) => {
        console.error('添加药品失败:', err);
        wx.showToast({
          title: err.message || '保存失败',
          icon: 'none',
          duration: 2000
        });
      });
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
  }
});
