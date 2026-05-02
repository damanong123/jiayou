const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSONFile, writeJSONFile } = require('../utils/fileStorage');

const router = express.Router();

router.post('/add', (req, res) => {
  try {
    const { customerId, merchantId, amount, points, description } = req.body;
    
    if (!customerId || !merchantId || amount === undefined || points === undefined) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整信息：客户ID、商家ID、消费金额、积分' 
      });
    }

    const pointsData = readJSONFile('points.json');
    
    const newRecord = {
      id: uuidv4(),
      customerId,
      merchantId,
      amount: parseFloat(amount),
      points: parseFloat(points),
      description: description || '',
      createdAt: new Date().toISOString()
    };

    pointsData.push(newRecord);
    writeJSONFile('points.json', pointsData);

    res.json({ 
      success: true, 
      message: '积分添加成功', 
      data: newRecord 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/customer/:customerId', (req, res) => {
  try {
    const { customerId } = req.params;
    const pointsData = readJSONFile('points.json');
    
    const customerRecords = pointsData.filter(r => r.customerId === customerId);
    
    const pointsByMerchant = {};
    customerRecords.forEach(record => {
      if (!pointsByMerchant[record.merchantId]) {
        pointsByMerchant[record.merchantId] = {
          merchantId: record.merchantId,
          totalPoints: 0,
          totalAmount: 0,
          recordCount: 0
        };
      }
      pointsByMerchant[record.merchantId].totalPoints += record.points;
      pointsByMerchant[record.merchantId].totalAmount += record.amount;
      pointsByMerchant[record.merchantId].recordCount += 1;
    });

    const merchants = readJSONFile('merchants.json');
    const result = Object.values(pointsByMerchant).map(item => {
      const merchant = merchants.find(m => m.id === item.merchantId);
      return {
        ...item,
        merchantName: merchant ? merchant.name : '未知商家',
        merchantAddress: merchant ? merchant.address : ''
      };
    });

    res.json({ 
      success: true, 
      data: {
        summary: result,
        records: customerRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/merchant/:merchantId', (req, res) => {
  try {
    const { merchantId } = req.params;
    const pointsData = readJSONFile('points.json');
    
    const merchantRecords = pointsData.filter(r => r.merchantId === merchantId);
    
    const pointsByCustomer = {};
    merchantRecords.forEach(record => {
      if (!pointsByCustomer[record.customerId]) {
        pointsByCustomer[record.customerId] = {
          customerId: record.customerId,
          totalPoints: 0,
          totalAmount: 0,
          recordCount: 0
        };
      }
      pointsByCustomer[record.customerId].totalPoints += record.points;
      pointsByCustomer[record.customerId].totalAmount += record.amount;
      pointsByCustomer[record.customerId].recordCount += 1;
    });

    const customers = readJSONFile('customers.json');
    const result = Object.values(pointsByCustomer).map(item => {
      const customer = customers.find(c => c.id === item.customerId);
      return {
        ...item,
        customerName: customer ? customer.name : '未知客户',
        customerPhone: customer ? customer.phone : ''
      };
    });

    res.json({ 
      success: true, 
      data: {
        summary: result,
        records: merchantRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/customer/:customerId/merchant/:merchantId', (req, res) => {
  try {
    const { customerId, merchantId } = req.params;
    const pointsData = readJSONFile('points.json');
    
    const records = pointsData.filter(
      r => r.customerId === customerId && r.merchantId === merchantId
    );
    
    const totalPoints = records.reduce((sum, r) => sum + r.points, 0);
    const totalAmount = records.reduce((sum, r) => sum + r.amount, 0);

    res.json({ 
      success: true, 
      data: {
        totalPoints,
        totalAmount,
        records: records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
