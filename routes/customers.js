const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSONFile, writeJSONFile } = require('../utils/fileStorage');

const router = express.Router();

router.post('/register', (req, res) => {
  try {
    const { name, password, phone } = req.body;
    
    if (!name || !password || !phone) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整信息：名称、密码、手机号' 
      });
    }

    const customers = readJSONFile('customers.json');
    
    const existingCustomer = customers.find(c => c.phone === phone);
    if (existingCustomer) {
      return res.status(400).json({ 
        success: false, 
        message: '该手机号已被注册' 
      });
    }

    const newCustomer = {
      id: uuidv4(),
      name,
      password,
      phone,
      createdAt: new Date().toISOString()
    };

    customers.push(newCustomer);
    writeJSONFile('customers.json', customers);

    const { password: _, ...customerWithoutPassword } = newCustomer;
    res.json({ 
      success: true, 
      message: '注册成功', 
      data: customerWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.post('/login', (req, res) => {
  try {
    const { phone, password } = req.body;
    
    if (!phone || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '请输入手机号和密码' 
      });
    }

    const customers = readJSONFile('customers.json');
    const customer = customers.find(c => c.phone === phone && c.password === password);
    
    if (!customer) {
      return res.status(401).json({ 
        success: false, 
        message: '手机号或密码错误' 
      });
    }

    const { password: _, ...customerWithoutPassword } = customer;
    res.json({ 
      success: true, 
      message: '登录成功', 
      data: customerWithoutPassword 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/', (req, res) => {
  try {
    const customers = readJSONFile('customers.json');
    const customersWithoutPassword = customers.map(c => {
      const { password: _, ...customerWithoutPassword } = c;
      return customerWithoutPassword;
    });
    res.json({ success: true, data: customersWithoutPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const customers = readJSONFile('customers.json');
    const customer = customers.find(c => c.id === id);
    
    if (!customer) {
      return res.status(404).json({ 
        success: false, 
        message: '客户不存在' 
      });
    }

    const { password: _, ...customerWithoutPassword } = customer;
    res.json({ success: true, data: customerWithoutPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
