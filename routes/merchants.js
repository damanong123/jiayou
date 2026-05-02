const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSONFile, writeJSONFile } = require('../utils/fileStorage');

const router = express.Router();

router.post('/register', (req, res) => {
  try {
    const { name, password, address, latitude, longitude } = req.body;
    
    if (!name || !password || !address || !latitude || !longitude) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整信息：名称、密码、地址、经纬度' 
      });
    }

    const merchants = readJSONFile('merchants.json');
    
    const existingMerchant = merchants.find(m => m.name === name);
    if (existingMerchant) {
      return res.status(400).json({ 
        success: false, 
        message: '该商家名称已被注册' 
      });
    }

    const newMerchant = {
      id: uuidv4(),
      name,
      password,
      address,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      oilPrices: {
        gasoline92: 0,
        gasoline95: 0,
        gasoline98: 0,
        diesel: 0
      },
      oilStock: {
        gasoline92: 0,
        gasoline95: 0,
        gasoline98: 0,
        diesel: 0
      },
      gasPumps: 0,
      availablePumps: 0,
      promotions: [],
      createdAt: new Date().toISOString()
    };

    merchants.push(newMerchant);
    writeJSONFile('merchants.json', merchants);

    const { password: _, ...merchantWithoutPassword } = newMerchant;
    res.json({ 
      success: true, 
      message: '注册成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.post('/login', (req, res) => {
  try {
    const { name, password } = req.body;
    
    if (!name || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '请输入名称和密码' 
      });
    }

    const merchants = readJSONFile('merchants.json');
    const merchant = merchants.find(m => m.name === name && m.password === password);
    
    if (!merchant) {
      return res.status(401).json({ 
        success: false, 
        message: '名称或密码错误' 
      });
    }

    const { password: _, ...merchantWithoutPassword } = merchant;
    res.json({ 
      success: true, 
      message: '登录成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const merchants = readJSONFile('merchants.json');
    const merchant = merchants.find(m => m.id === id);
    
    if (!merchant) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    const { password: _, ...merchantWithoutPassword } = merchant;
    res.json({ success: true, data: merchantWithoutPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/oil-prices', (req, res) => {
  try {
    const { id } = req.params;
    const { gasoline92, gasoline95, gasoline98, diesel } = req.body;
    
    const merchants = readJSONFile('merchants.json');
    const merchantIndex = merchants.findIndex(m => m.id === id);
    
    if (merchantIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    merchants[merchantIndex].oilPrices = {
      gasoline92: parseFloat(gasoline92) || 0,
      gasoline95: parseFloat(gasoline95) || 0,
      gasoline98: parseFloat(gasoline98) || 0,
      diesel: parseFloat(diesel) || 0
    };

    writeJSONFile('merchants.json', merchants);
    
    const { password: _, ...merchantWithoutPassword } = merchants[merchantIndex];
    res.json({ 
      success: true, 
      message: '油价更新成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/location', (req, res) => {
  try {
    const { id } = req.params;
    const { address, latitude, longitude } = req.body;
    
    if (!address || !latitude || !longitude) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整的位置信息' 
      });
    }

    const merchants = readJSONFile('merchants.json');
    const merchantIndex = merchants.findIndex(m => m.id === id);
    
    if (merchantIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    merchants[merchantIndex].address = address;
    merchants[merchantIndex].latitude = parseFloat(latitude);
    merchants[merchantIndex].longitude = parseFloat(longitude);

    writeJSONFile('merchants.json', merchants);
    
    const { password: _, ...merchantWithoutPassword } = merchants[merchantIndex];
    res.json({ 
      success: true, 
      message: '位置信息更新成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/oil-stock', (req, res) => {
  try {
    const { id } = req.params;
    const { gasoline92, gasoline95, gasoline98, diesel } = req.body;
    
    const merchants = readJSONFile('merchants.json');
    const merchantIndex = merchants.findIndex(m => m.id === id);
    
    if (merchantIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    merchants[merchantIndex].oilStock = {
      gasoline92: parseFloat(gasoline92) || 0,
      gasoline95: parseFloat(gasoline95) || 0,
      gasoline98: parseFloat(gasoline98) || 0,
      diesel: parseFloat(diesel) || 0
    };

    writeJSONFile('merchants.json', merchants);
    
    const { password: _, ...merchantWithoutPassword } = merchants[merchantIndex];
    res.json({ 
      success: true, 
      message: '油量更新成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/promotions', (req, res) => {
  try {
    const { id } = req.params;
    const { promotions } = req.body;
    
    const merchants = readJSONFile('merchants.json');
    const merchantIndex = merchants.findIndex(m => m.id === id);
    
    if (merchantIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    merchants[merchantIndex].promotions = promotions || [];

    writeJSONFile('merchants.json', merchants);
    
    const { password: _, ...merchantWithoutPassword } = merchants[merchantIndex];
    res.json({ 
      success: true, 
      message: '促销活动更新成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/gas-pumps', (req, res) => {
  try {
    const { id } = req.params;
    const { totalPumps, availablePumps } = req.body;
    
    const merchants = readJSONFile('merchants.json');
    const merchantIndex = merchants.findIndex(m => m.id === id);
    
    if (merchantIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    if (totalPumps !== undefined) {
      merchants[merchantIndex].gasPumps = parseInt(totalPumps) || 0;
    }
    
    if (availablePumps !== undefined) {
      merchants[merchantIndex].availablePumps = parseInt(availablePumps) || 0;
    }

    writeJSONFile('merchants.json', merchants);
    
    const { password: _, ...merchantWithoutPassword } = merchants[merchantIndex];
    res.json({ 
      success: true, 
      message: '加油位信息更新成功', 
      data: merchantWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/', (req, res) => {
  try {
    const merchants = readJSONFile('merchants.json');
    const merchantsWithoutPassword = merchants.map(m => {
      const { password: _, ...merchantWithoutPassword } = m;
      return merchantWithoutPassword;
    });
    res.json({ success: true, data: merchantsWithoutPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
