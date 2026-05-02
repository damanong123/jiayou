const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSONFile, writeJSONFile } = require('../utils/fileStorage');

const router = express.Router();

router.post('/create', async (req, res) => {
  try {
    const { customerId, merchantId, oilType, liters, amount, appointmentTime, notes } = req.body;
    
    if (!customerId || !merchantId || !oilType || !appointmentTime) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整的预约信息' 
      });
    }

    const merchants = readJSONFile('merchants.json');
    const merchant = merchants.find(m => m.id === merchantId);
    
    if (!merchant) {
      return res.status(404).json({ 
        success: false, 
        message: '商家不存在' 
      });
    }

    if (merchant.availablePumps <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该商家暂无可用加油位' 
      });
    }

    const reservations = readJSONFile('reservations.json');
    
    const pendingReservations = reservations.filter(
      r => r.merchantId === merchantId && r.status === 'pending'
    );
    
    if (pendingReservations.length >= merchant.availablePumps) {
      return res.status(400).json({ 
        success: false, 
        message: '该商家当前预约已满，请稍后再试' 
      });
    }

    const newReservation = {
      id: uuidv4(),
      customerId,
      merchantId,
      merchantName: merchant.name,
      oilType,
      liters: parseFloat(liters) || 0,
      amount: parseFloat(amount) || 0,
      appointmentTime,
      notes: notes || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    reservations.push(newReservation);
    writeJSONFile('reservations.json', reservations);

    res.json({ 
      success: true, 
      message: '预约成功', 
      data: newReservation 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/customer/:customerId', (req, res) => {
  try {
    const { customerId } = req.params;
    const reservations = readJSONFile('reservations.json');
    
    const customerReservations = reservations.filter(r => r.customerId === customerId);
    
    customerReservations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ 
      success: true, 
      data: customerReservations 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/merchant/:merchantId', (req, res) => {
  try {
    const { merchantId } = req.params;
    const reservations = readJSONFile('reservations.json');
    const customers = readJSONFile('customers.json');
    
    let merchantReservations = reservations.filter(r => r.merchantId === merchantId);
    
    merchantReservations = merchantReservations.map(r => {
      const customer = customers.find(c => c.id === r.customerId);
      return {
        ...r,
        customerName: customer ? customer.name : '未知客户',
        customerPhone: customer ? customer.phone : ''
      };
    });
    
    merchantReservations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ 
      success: true, 
      data: merchantReservations 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/cancel', (req, res) => {
  try {
    const { id } = req.params;
    const reservations = readJSONFile('reservations.json');
    
    const reservationIndex = reservations.findIndex(r => r.id === id);
    
    if (reservationIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '预约不存在' 
      });
    }

    if (reservations[reservationIndex].status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: '只能取消待处理的预约' 
      });
    }

    reservations[reservationIndex].status = 'cancelled';
    reservations[reservationIndex].updatedAt = new Date().toISOString();

    writeJSONFile('reservations.json', reservations);

    res.json({ 
      success: true, 
      message: '预约已取消', 
      data: reservations[reservationIndex] 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/confirm', (req, res) => {
  try {
    const { id } = req.params;
    const reservations = readJSONFile('reservations.json');
    
    const reservationIndex = reservations.findIndex(r => r.id === id);
    
    if (reservationIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '预约不存在' 
      });
    }

    if (reservations[reservationIndex].status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: '只能确认待处理的预约' 
      });
    }

    reservations[reservationIndex].status = 'confirmed';
    reservations[reservationIndex].updatedAt = new Date().toISOString();

    writeJSONFile('reservations.json', reservations);

    res.json({ 
      success: true, 
      message: '预约已确认', 
      data: reservations[reservationIndex] 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.put('/:id/complete', (req, res) => {
  try {
    const { id } = req.params;
    const { earnPoints } = req.body;
    const reservations = readJSONFile('reservations.json');
    
    const reservationIndex = reservations.findIndex(r => r.id === id);
    
    if (reservationIndex === -1) {
      return res.status(404).json({ 
        success: false, 
        message: '预约不存在' 
      });
    }

    if (reservations[reservationIndex].status !== 'confirmed') {
      return res.status(400).json({ 
        success: false, 
        message: '只能完成已确认的预约' 
      });
    }

    reservations[reservationIndex].status = 'completed';
    reservations[reservationIndex].updatedAt = new Date().toISOString();
    reservations[reservationIndex].completedAt = new Date().toISOString();

    writeJSONFile('reservations.json', reservations);

    if (earnPoints && reservations[reservationIndex].amount > 0) {
      const points = Math.floor(reservations[reservationIndex].amount);
      const pointsData = readJSONFile('points.json');
      
      pointsData.push({
        id: uuidv4(),
        customerId: reservations[reservationIndex].customerId,
        merchantId: reservations[reservationIndex].merchantId,
        amount: reservations[reservationIndex].amount,
        points: points,
        description: `加油预约完成，${reservations[reservationIndex].oilType} ${reservations[reservationIndex].liters}升`,
        createdAt: new Date().toISOString()
      });
      
      writeJSONFile('points.json', pointsData);
    }

    res.json({ 
      success: true, 
      message: '预约已完成', 
      data: reservations[reservationIndex] 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const reservations = readJSONFile('reservations.json');
    
    const reservation = reservations.find(r => r.id === id);
    
    if (!reservation) {
      return res.status(404).json({ 
        success: false, 
        message: '预约不存在' 
      });
    }

    res.json({ 
      success: true, 
      data: reservation 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
