// 本地存储实现的API服务

// 存储键名
const STORAGE_KEYS = {
  MEDICINES: 'medicine_records',
  DEVICES: 'connected_device',
  REMINDERS: 'medication_reminders'
};

// 初始化模拟数据
function initializeMockData() {
  const existingMedicines = wx.getStorageSync(STORAGE_KEYS.MEDICINES);
  if (!existingMedicines || existingMedicines.length === 0) {
    const mockMedicines = [
      {
        id: '1',
        medicineId: '1',
        medicineName: '阿莫西林胶囊',
        spec: '0.25g*24粒',
        notice: '一日三次',
        quantity: 10,
        expiry_date_new: '2024-12-31',
        medicine_description: '抗生素类药物',
        usage_method: '饭后服用',
        category: '{1,1,1,1,1,0,0}', // 周一到周五服用
        deviceId: '112',
        box: 'A1'
      },
      {
        id: '2',
        medicineId: '2',
        medicineName: '布洛芬片',
        spec: '0.1g*20片',
        notice: '一日两次',
        quantity: 15,
        expiry_date_new: '2024-11-30',
        medicine_description: '解热镇痛药',
        usage_method: '饭后服用',
        category: '{1,0,1,0,1,0,0}', // 周一、周三、周五服用
        deviceId: '112',
        box: 'A2'
      },
      {
        id: '3',
        medicineId: '3',
        medicineName: '维生素C片',
        spec: '0.1g*100片',
        notice: '一日一次',
        quantity: 50,
        expiry_date_new: '2025-06-30',
        medicine_description: '补充维生素C',
        usage_method: '饭后服用',
        category: '{1,1,1,1,1,1,1}', // 每天服用
        deviceId: '112',
        box: 'B1'
      },
      {
        id: '4',
        medicineId: '4',
        medicineName: '感冒灵颗粒',
        spec: '10g*9袋',
        notice: '一日三次',
        quantity: 5,
        expiry_date_new: '2024-09-30',
        medicine_description: '缓解感冒症状',
        usage_method: '开水冲服',
        category: '{0,0,0,0,0,1,1}', // 周末服用
        deviceId: '112',
        box: 'B2'
      }
    ];
    wx.setStorageSync(STORAGE_KEYS.MEDICINES, mockMedicines);
    console.log('初始化模拟药品数据成功');
  }
}

// 本地存储操作函数
function getMedicines() {
  return wx.getStorageSync(STORAGE_KEYS.MEDICINES) || [];
}

function saveMedicines(medicines) {
  wx.setStorageSync(STORAGE_KEYS.MEDICINES, medicines);
}

function generateId() {
  return Date.now().toString() + Math.floor(Math.random() * 1000).toString();
}

// 本地存储实现的API服务
const apiService = {
  // 初始化模拟数据
  initialize: () => {
    initializeMockData();
  },

  // 1. 药品记录相关
  medicineRecord: {
    // 添加药品记录
    add: (data) => {
      return new Promise((resolve) => {
        const medicines = getMedicines();
        const newMedicine = {
          id: generateId(),
          medicineId: generateId(),
          ...data,
          box: data.box || `A${medicines.length + 1}`
        };
        medicines.push(newMedicine);
        saveMedicines(medicines);
        console.log('添加药品成功:', newMedicine);
        resolve({ code: 0, data: newMedicine, success: true });
      });
    },

    // 查询药品记录
    list: (params) => {
      return new Promise((resolve) => {
        let medicines = getMedicines();

        // 搜索功能
        if (params && params.medicineName) {
          const keyword = params.medicineName.toLowerCase();
          medicines = medicines.filter(medicine =>
            medicine.medicineName.toLowerCase().includes(keyword)
          );
        }

        console.log('获取药品列表成功:', medicines);
        resolve({ code: 0, data: medicines, success: true });
      });
    },

    // 按ID更新药品记录
    update: (id, data) => {
      return new Promise((resolve) => {
        const medicines = getMedicines();
        const index = medicines.findIndex(m => m.id === id || m.medicineId === id);
        if (index !== -1) {
          medicines[index] = { ...medicines[index], ...data };
          saveMedicines(medicines);
          console.log('更新药品成功:', medicines[index]);
          resolve({ code: 0, data: medicines[index], success: true });
        } else {
          resolve({ code: 404, message: '药品不存在', success: false });
        }
      });
    },

    // 按格口更新药品记录
    updateByBox: (box, data) => {
      return new Promise((resolve) => {
        const medicines = getMedicines();
        const index = medicines.findIndex(m => m.box === box);
        if (index !== -1) {
          medicines[index] = { ...medicines[index], ...data };
          saveMedicines(medicines);
          console.log('按格口更新药品成功:', medicines[index]);
          resolve({ code: 0, data: medicines[index], success: true });
        } else {
          resolve({ code: 404, message: '药品不存在', success: false });
        }
      });
    },

    // 按ID删除药品记录
    delete: (id) => {
      return new Promise((resolve) => {
        let medicines = getMedicines();
        const initialLength = medicines.length;
        medicines = medicines.filter(m => m.id !== id && m.medicineId !== id);
        if (medicines.length < initialLength) {
          saveMedicines(medicines);
          console.log('删除药品成功:', id);
          resolve({ code: 0, success: true });
        } else {
          resolve({ code: 404, message: '药品不存在', success: false });
        }
      });
    },

    // 按格口删除药品记录
    deleteByBox: (box) => {
      return new Promise((resolve) => {
        let medicines = getMedicines();
        const initialLength = medicines.length;
        medicines = medicines.filter(m => m.box !== box);
        if (medicines.length < initialLength) {
          saveMedicines(medicines);
          console.log('按格口删除药品成功:', box);
          resolve({ code: 0, success: true });
        } else {
          resolve({ code: 404, message: '药品不存在', success: false });
        }
      });
    }
  }
};

initializeMockData();

module.exports = apiService;
