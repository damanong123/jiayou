let currentMerchant = null;
let currentMerchantData = null;
let reservationsData = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth('merchant');
    
    currentMerchant = getCurrentUser();
    if (currentMerchant) {
        document.getElementById('userName').textContent = currentMerchant.name;
        document.getElementById('userAvatar').textContent = currentMerchant.name.charAt(0);
        loadAllData();
    }
});

async function loadAllData() {
    await loadMerchantData();
    await loadReservations();
    await loadPointsData();
}

async function loadMerchantData() {
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}`, 'GET');
    
    if (result.success) {
        currentMerchantData = result.data;
        renderDashboard();
        renderPrices();
        renderLocation();
        renderStock();
        renderPromotions();
        renderGasPumps();
    }
}

async function loadReservations() {
    const result = await apiRequest(`/api/reservations/merchant/${currentMerchant.id}`, 'GET');
    
    if (result.success) {
        reservationsData = result.data;
        renderReservationsTable();
        updateDashboardReservations();
    }
}

async function loadPointsData() {
    const result = await apiRequest(`/api/points/merchant/${currentMerchant.id}`, 'GET');
    
    if (result.success) {
        renderPointsSummary(result.data);
    }
}

function renderDashboard() {
    const gasPumps = currentMerchantData.gasPumps || 0;
    const availablePumps = currentMerchantData.availablePumps || 0;
    
    document.getElementById('totalPumps').textContent = gasPumps;
    document.getElementById('availablePumps').textContent = availablePumps;
    
    const pendingCount = reservationsData.filter(r => r.status === 'pending').length;
    document.getElementById('pendingReservations').textContent = pendingCount;
    
    const today = new Date().toDateString();
    const todayReservations = reservationsData.filter(r => 
        new Date(r.createdAt).toDateString() === today
    ).length;
    document.getElementById('todayReservations').textContent = todayReservations;
    
    const prices = currentMerchantData.oilPrices || {};
    const dashboardPricesEl = document.getElementById('dashboardPrices');
    if (dashboardPricesEl) {
        dashboardPricesEl.innerHTML = `
            <div class="price-item">
                <label>92# 汽油</label>
                <div class="price-value">${prices.gasoline92 || 0}</div>
                <div class="price-unit">元/升</div>
            </div>
            <div class="price-item">
                <label>95# 汽油</label>
                <div class="price-value">${prices.gasoline95 || 0}</div>
                <div class="price-unit">元/升</div>
            </div>
            <div class="price-item">
                <label>98# 汽油</label>
                <div class="price-value">${prices.gasoline98 || 0}</div>
                <div class="price-unit">元/升</div>
            </div>
            <div class="price-item">
                <label>柴油</label>
                <div class="price-value">${prices.diesel || 0}</div>
                <div class="price-unit">元/升</div>
            </div>
        `;
    }
}

function updateDashboardReservations() {
    const tableBody = document.getElementById('latestReservationsTable');
    const latestReservations = reservationsData.slice(0, 5);
    
    if (latestReservations.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #999;">
                    暂无预约记录
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = latestReservations.map(r => `
        <tr>
            <td>${r.customerName || '未知'}</td>
            <td>${r.customerPhone || '-'}</td>
            <td>${getOilTypeLabel(r.oilType)}</td>
            <td>${formatDate(r.appointmentTime)}</td>
            <td>${getStatusBadge(r.status)}</td>
            <td>${getReservationActions(r)}</td>
        </tr>
    `).join('');
}

function renderPrices() {
    const prices = currentMerchantData.oilPrices || {};
    const container = document.getElementById('currentPrices');
    
    container.innerHTML = `
        <div class="price-item">
            <label>92# 汽油</label>
            <div class="price-value">${prices.gasoline92 || 0}</div>
            <div class="price-unit">元/升</div>
        </div>
        <div class="price-item">
            <label>95# 汽油</label>
            <div class="price-value">${prices.gasoline95 || 0}</div>
            <div class="price-unit">元/升</div>
        </div>
        <div class="price-item">
            <label>98# 汽油</label>
            <div class="price-value">${prices.gasoline98 || 0}</div>
            <div class="price-unit">元/升</div>
        </div>
        <div class="price-item">
            <label>柴油</label>
            <div class="price-value">${prices.diesel || 0}</div>
            <div class="price-unit">元/升</div>
        </div>
    `;
}

function renderLocation() {
    const container = document.getElementById('locationInfo');
    
    container.innerHTML = `
        <div class="location-item">
            <label>详细地址</label>
            <div class="value">${currentMerchantData.address || '未设置'}</div>
        </div>
        <div class="location-item">
            <label>纬度</label>
            <div class="value">${currentMerchantData.latitude || '未设置'}</div>
        </div>
        <div class="location-item">
            <label>经度</label>
            <div class="value">${currentMerchantData.longitude || '未设置'}</div>
        </div>
    `;
}

function renderStock() {
    const stock = currentMerchantData.oilStock || {};
    const container = document.getElementById('currentStock');
    
    container.innerHTML = `
        <div class="stock-item">
            <label>92# 汽油库存</label>
            <div class="stock-value">${stock.gasoline92 || 0}</div>
            <div class="stock-unit">升</div>
        </div>
        <div class="stock-item">
            <label>95# 汽油库存</label>
            <div class="stock-value">${stock.gasoline95 || 0}</div>
            <div class="stock-unit">升</div>
        </div>
        <div class="stock-item">
            <label>98# 汽油库存</label>
            <div class="stock-value">${stock.gasoline98 || 0}</div>
            <div class="stock-unit">升</div>
        </div>
        <div class="stock-item">
            <label>柴油库存</label>
            <div class="stock-value">${stock.diesel || 0}</div>
            <div class="stock-unit">升</div>
        </div>
    `;
}

function renderPromotions() {
    const promotions = currentMerchantData.promotions || [];
    const container = document.getElementById('promotionsList');
    
    if (promotions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M8 15s1.5 2 4 2 4-2 4-2"/>
                    <line x1="9" y1="9" x2="9.01" y2="9"/>
                    <line x1="15" y1="9" x2="15.01" y2="9"/>
                </svg>
                <p>暂无促销活动</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = promotions.map((p, index) => `
        <div class="promotion-item">
            <div class="promotion-title">活动 ${index + 1}: ${p.title || '加油赠送活动'}</div>
            <div class="promotion-desc">
                消费金额: ${p.minAmount || 0} 元以上<br>
                赠送内容: ${p.gift || '无'}
            </div>
        </div>
    `).join('');
}

function renderGasPumps() {
    const totalPumps = currentMerchantData.gasPumps || 0;
    const availablePumps = currentMerchantData.availablePumps || 0;
    const usedPumps = totalPumps - availablePumps;
    
    document.getElementById('gasPumpsTotal').textContent = totalPumps;
    document.getElementById('gasPumpsAvailable').textContent = availablePumps;
    document.getElementById('gasPumpsUsed').textContent = usedPumps;
    
    const tableBody = document.getElementById('gasPumpsTable');
    
    if (totalPumps <= 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 40px; color: #999;">
                    请先设置加油位数量
                </td>
            </tr>
        `;
        return;
    }
    
    const confirmedReservations = reservationsData.filter(r => r.status === 'confirmed');
    
    tableBody.innerHTML = '';
    for (let i = 1; i <= totalPumps; i++) {
        const isAvailable = i <= availablePumps;
        const reservation = confirmedReservations[i - 1];
        
        tableBody.innerHTML += `
            <tr>
                <td><strong>加油位 #${i}</strong></td>
                <td>${isAvailable ? '<span style="color: #28a745; font-weight: bold;">可用</span>' : '<span style="color: #dc3545; font-weight: bold;">已占用</span>'}</td>
                <td>${reservation ? reservation.customerName : '-'}</td>
                <td>${reservation ? formatDate(reservation.appointmentTime) : '-'}</td>
            </tr>
        `;
    }
}

function renderReservationsTable() {
    const tableBody = document.getElementById('reservationsTable');
    
    if (reservationsData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: #999;">
                    暂无预约记录
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = reservationsData.map(r => `
        <tr>
            <td>${r.customerName || '未知'}</td>
            <td>${r.customerPhone || '-'}</td>
            <td>${getOilTypeLabel(r.oilType)}</td>
            <td>${r.liters || 0}</td>
            <td><strong>${r.amount || 0}</strong></td>
            <td>${formatDate(r.appointmentTime)}</td>
            <td>${r.notes || '-'}</td>
            <td>${getStatusBadge(r.status)}</td>
            <td>${getReservationActions(r)}</td>
        </tr>
    `).join('');
}

function getOilTypeLabel(type) {
    const labels = {
        'gasoline92': '92# 汽油',
        'gasoline95': '95# 汽油',
        'gasoline98': '98# 汽油',
        'diesel': '柴油'
    };
    return labels[type] || type;
}

function getStatusBadge(status) {
    const styles = {
        'pending': { color: '#ffc107', text: '待处理' },
        'confirmed': { color: '#17a2b8', text: '已确认' },
        'completed': { color: '#28a745', text: '已完成' },
        'cancelled': { color: '#dc3545', text: '已取消' }
    };
    
    const s = styles[status] || { color: '#6c757d', text: status };
    return `<span style="color: ${s.color}; font-weight: bold;">${s.text}</span>`;
}

function getReservationActions(reservation) {
    let actions = '';
    
    if (reservation.status === 'pending') {
        actions = `
            <button class="btn-success" style="padding: 5px 12px; font-size: 0.85rem; margin-right: 5px;" onclick="confirmReservation('${reservation.id}')">
                确认
            </button>
            <button class="btn-danger" style="padding: 5px 12px; font-size: 0.85rem;" onclick="cancelReservation('${reservation.id}')">
                取消
            </button>
        `;
    } else if (reservation.status === 'confirmed') {
        actions = `
            <button class="btn-success" style="padding: 5px 12px; font-size: 0.85rem;" onclick="completeReservation('${reservation.id}')">
                完成
            </button>
        `;
    } else {
        actions = '-';
    }
    
    return actions;
}

function renderPointsSummary(data) {
    const summary = data.summary || [];
    const tableBody = document.getElementById('pointsTableBody');
    
    if (summary.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 40px; color: #999;">
                    暂无积分记录
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = summary.map(item => `
        <tr>
            <td>${item.customerName || '未知客户'}</td>
            <td>${item.customerPhone || '-'}</td>
            <td><strong>${item.totalPoints}</strong></td>
            <td>${item.recordCount}</td>
        </tr>
    `).join('');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    event.target.classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
}

function editPrices() {
    const prices = currentMerchantData.oilPrices || {};
    
    document.getElementById('modalTitle').textContent = '编辑油价';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div class="form-group">
            <label>92# 汽油 (元/升)</label>
            <input type="number" id="editGasoline92" step="0.01" value="${prices.gasoline92 || 0}">
        </div>
        <div class="form-group">
            <label>95# 汽油 (元/升)</label>
            <input type="number" id="editGasoline95" step="0.01" value="${prices.gasoline95 || 0}">
        </div>
        <div class="form-group">
            <label>98# 汽油 (元/升)</label>
            <input type="number" id="editGasoline98" step="0.01" value="${prices.gasoline98 || 0}">
        </div>
        <div class="form-group">
            <label>柴油 (元/升)</label>
            <input type="number" id="editDiesel" step="0.01" value="${prices.diesel || 0}">
        </div>
        <div class="form-actions">
            <button class="btn-primary" onclick="savePrices()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

async function savePrices() {
    const data = {
        gasoline92: parseFloat(document.getElementById('editGasoline92').value) || 0,
        gasoline95: parseFloat(document.getElementById('editGasoline95').value) || 0,
        gasoline98: parseFloat(document.getElementById('editGasoline98').value) || 0,
        diesel: parseFloat(document.getElementById('editDiesel').value) || 0
    };
    
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}/oil-prices`, 'PUT', data);
    
    if (result.success) {
        showModalMessage('保存成功', 'success');
        currentMerchantData = result.data;
        renderPrices();
        renderDashboard();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

function editGasPumps() {
    const totalPumps = currentMerchantData.gasPumps || 0;
    const availablePumps = currentMerchantData.availablePumps || 0;
    
    document.getElementById('modalTitle').textContent = '编辑加油位';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div class="form-group">
            <label>总加油位数</label>
            <input type="number" id="editTotalPumps" min="0" value="${totalPumps}">
        </div>
        <div class="form-group">
            <label>可用加油位数</label>
            <input type="number" id="editAvailablePumps" min="0" value="${availablePumps}">
        </div>
        <div class="form-actions">
            <button class="btn-primary" onclick="saveGasPumps()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

async function saveGasPumps() {
    const totalPumps = parseInt(document.getElementById('editTotalPumps').value) || 0;
    let availablePumps = parseInt(document.getElementById('editAvailablePumps').value) || 0;
    
    if (availablePumps > totalPumps) {
        showModalMessage('可用加油位不能大于总加油位数', 'error');
        return;
    }
    
    const data = {
        totalPumps: totalPumps,
        availablePumps: availablePumps
    };
    
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}/gas-pumps`, 'PUT', data);
    
    if (result.success) {
        showModalMessage('保存成功', 'success');
        currentMerchantData = result.data;
        renderGasPumps();
        renderDashboard();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

function editLocation() {
    document.getElementById('modalTitle').textContent = '编辑位置信息';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div class="form-group">
            <label>详细地址</label>
            <input type="text" id="editAddress" value="${currentMerchantData.address || ''}">
        </div>
        <div class="form-group">
            <label>纬度</label>
            <input type="number" id="editLatitude" step="any" value="${currentMerchantData.latitude || ''}">
        </div>
        <div class="form-group">
            <label>经度</label>
            <input type="number" id="editLongitude" step="any" value="${currentMerchantData.longitude || ''}">
        </div>
        <div class="form-actions">
            <button class="btn-primary" onclick="saveLocation()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

async function saveLocation() {
    const address = document.getElementById('editAddress').value.trim();
    const latitude = document.getElementById('editLatitude').value;
    const longitude = document.getElementById('editLongitude').value;
    
    if (!address || !latitude || !longitude) {
        showModalMessage('请填写完整的位置信息', 'error');
        return;
    }
    
    const data = {
        address,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude)
    };
    
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}/location`, 'PUT', data);
    
    if (result.success) {
        showModalMessage('保存成功', 'success');
        currentMerchantData = result.data;
        renderLocation();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

function editStock() {
    const stock = currentMerchantData.oilStock || {};
    
    document.getElementById('modalTitle').textContent = '编辑油量库存';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div class="form-group">
            <label>92# 汽油库存 (升)</label>
            <input type="number" id="editStockGasoline92" value="${stock.gasoline92 || 0}">
        </div>
        <div class="form-group">
            <label>95# 汽油库存 (升)</label>
            <input type="number" id="editStockGasoline95" value="${stock.gasoline95 || 0}">
        </div>
        <div class="form-group">
            <label>98# 汽油库存 (升)</label>
            <input type="number" id="editStockGasoline98" value="${stock.gasoline98 || 0}">
        </div>
        <div class="form-group">
            <label>柴油库存 (升)</label>
            <input type="number" id="editStockDiesel" value="${stock.diesel || 0}">
        </div>
        <div class="form-actions">
            <button class="btn-primary" onclick="saveStock()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

async function saveStock() {
    const data = {
        gasoline92: parseFloat(document.getElementById('editStockGasoline92').value) || 0,
        gasoline95: parseFloat(document.getElementById('editStockGasoline95').value) || 0,
        gasoline98: parseFloat(document.getElementById('editStockGasoline98').value) || 0,
        diesel: parseFloat(document.getElementById('editStockDiesel').value) || 0
    };
    
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}/oil-stock`, 'PUT', data);
    
    if (result.success) {
        showModalMessage('保存成功', 'success');
        currentMerchantData = result.data;
        renderStock();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

function editPromotions() {
    const promotions = currentMerchantData.promotions || [];
    
    document.getElementById('modalTitle').textContent = '编辑促销活动';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div id="promotionItems">
            ${promotions.map((p, index) => createPromotionItemHTML(p, index)).join('')}
        </div>
        <button class="btn-secondary" style="margin-bottom: 20px;" onclick="addPromotionItem()">
            + 添加活动
        </button>
        <div class="form-actions">
            <button class="btn-primary" onclick="savePromotions()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

function createPromotionItemHTML(promotion, index) {
    return `
        <div class="promotion-item" style="margin-bottom: 15px; padding: 15px; background: #f8f9fa; border-radius: 10px;" data-index="${index}">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong>活动 ${index + 1}</strong>
                <button type="button" class="btn-danger" style="padding: 5px 15px; font-size: 0.85rem;" onclick="removePromotionItem(${index})">
                    删除
                </button>
            </div>
            <div class="form-group">
                <label>活动标题</label>
                <input type="text" class="promotion-title" placeholder="例如：满200元送纸巾" value="${promotion.title || ''}">
            </div>
            <div class="form-group">
                <label>最低消费金额 (元)</label>
                <input type="number" class="promotion-minAmount" placeholder="例如：200" value="${promotion.minAmount || ''}">
            </div>
            <div class="form-group">
                <label>赠送内容</label>
                <input type="text" class="promotion-gift" placeholder="例如：纸巾一包或矿泉水一瓶" value="${promotion.gift || ''}">
            </div>
        </div>
    `;
}

function addPromotionItem() {
    const container = document.getElementById('promotionItems');
    const items = container.querySelectorAll('.promotion-item');
    const newIndex = items.length;
    
    const newItemHTML = createPromotionItemHTML({}, newIndex);
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = newItemHTML;
    
    container.appendChild(tempDiv.firstElementChild);
}

function removePromotionItem(index) {
    const item = document.querySelector(`.promotion-item[data-index="${index}"]`);
    if (item) {
        item.remove();
    }
}

async function savePromotions() {
    const items = document.querySelectorAll('.promotion-item');
    const promotions = [];
    
    items.forEach(item => {
        const title = item.querySelector('.promotion-title').value.trim();
        const minAmount = item.querySelector('.promotion-minAmount').value;
        const gift = item.querySelector('.promotion-gift').value.trim();
        
        if (title || minAmount || gift) {
            promotions.push({
                title: title,
                minAmount: parseFloat(minAmount) || 0,
                gift: gift
            });
        }
    });
    
    const result = await apiRequest(`/api/merchants/${currentMerchant.id}/promotions`, 'PUT', { promotions });
    
    if (result.success) {
        showModalMessage('保存成功', 'success');
        currentMerchantData = result.data;
        renderPromotions();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

function addPoints() {
    document.getElementById('modalTitle').textContent = '添加客户积分';
    document.getElementById('modalBody').innerHTML = `
        <div id="modalMessage"></div>
        <div class="form-group">
            <label>客户手机号</label>
            <input type="text" id="addPointsPhone" placeholder="请输入客户手机号">
        </div>
        <div class="form-group">
            <label>消费金额 (元)</label>
            <input type="number" id="addPointsAmount" placeholder="请输入消费金额">
        </div>
        <div class="form-group">
            <label>获得积分</label>
            <input type="number" id="addPointsValue" placeholder="请输入积分数量">
            <small style="color: #666;">建议：1元 = 1积分</small>
        </div>
        <div class="form-group">
            <label>备注 (可选)</label>
            <input type="text" id="addPointsDesc" placeholder="例如：加92#汽油50升">
        </div>
        <div class="form-actions">
            <button class="btn-primary" onclick="savePoints()">保存</button>
            <button class="btn-secondary" onclick="closeModal()">取消</button>
        </div>
    `;
    
    openModal();
}

async function savePoints() {
    const phone = document.getElementById('addPointsPhone').value.trim();
    const amount = document.getElementById('addPointsAmount').value;
    const points = document.getElementById('addPointsValue').value;
    const description = document.getElementById('addPointsDesc').value.trim();
    
    if (!phone || !amount || !points) {
        showModalMessage('请填写完整信息', 'error');
        return;
    }
    
    const customersResult = await apiRequest('/api/customers', 'GET');
    let customer = null;
    
    if (customersResult.success) {
        customer = customersResult.data.find(c => c.phone === phone);
    }
    
    if (!customer) {
        showModalMessage('未找到该客户，请先注册', 'error');
        return;
    }
    
    const result = await apiRequest('/api/points/add', 'POST', {
        customerId: customer.id,
        merchantId: currentMerchant.id,
        amount: parseFloat(amount),
        points: parseFloat(points),
        description: description
    });
    
    if (result.success) {
        showModalMessage('积分添加成功', 'success');
        loadPointsData();
        setTimeout(() => closeModal(), 1000);
    } else {
        showModalMessage(result.message, 'error');
    }
}

async function confirmReservation(reservationId) {
    const result = await apiRequest(`/api/reservations/${reservationId}/confirm`, 'PUT', {});
    
    if (result.success) {
        alert('预约已确认');
        loadReservations();
        renderGasPumps();
    } else {
        alert(result.message);
    }
}

async function cancelReservation(reservationId) {
    const result = await apiRequest(`/api/reservations/${reservationId}/cancel`, 'PUT', {});
    
    if (result.success) {
        alert('预约已取消');
        loadReservations();
    } else {
        alert(result.message);
    }
}

async function completeReservation(reservationId) {
    const earnPoints = confirm('是否自动为客户添加积分？（1元=1积分）');
    
    const result = await apiRequest(`/api/reservations/${reservationId}/complete`, 'PUT', {
        earnPoints: earnPoints
    });
    
    if (result.success) {
        alert('预约已完成' + (earnPoints ? '，积分已添加' : ''));
        loadReservations();
        loadPointsData();
        renderGasPumps();
    } else {
        alert(result.message);
    }
}

function openModal() {
    document.getElementById('editModal').classList.add('active');
}

function closeModal() {
    document.getElementById('editModal').classList.remove('active');
}

function showModalMessage(message, type = 'success') {
    const element = document.getElementById('modalMessage');
    if (element) {
        element.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    }
}
