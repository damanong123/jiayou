let currentCustomer = null;
let myLocation = null;
let merchantsData = [];
let merchantsMap = {};
let reservationsData = [];
let selectedMerchant = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuth('customer');
    
    currentCustomer = getCurrentUser();
    if (currentCustomer) {
        document.getElementById('userName').textContent = currentCustomer.name;
        document.getElementById('userPhone').textContent = currentCustomer.phone;
        document.getElementById('userAvatar').textContent = currentCustomer.name.charAt(0);
        loadMerchants();
        loadReservations();
        loadPoints();
    }
});

async function loadMerchants() {
    const result = await apiRequest('/api/merchants', 'GET');
    
    if (result.success) {
        merchantsData = result.data;
        merchantsMap = {};
        merchantsData.forEach(m => {
            merchantsMap[m.id] = m;
        });
        renderMerchants();
    } else {
        document.getElementById('merchantsList').innerHTML = `
            <div class="empty-state">
                <p>暂无商家信息</p>
            </div>
        `;
    }
}

async function loadReservations() {
    const result = await apiRequest(`/api/reservations/customer/${currentCustomer.id}`, 'GET');
    
    if (result.success) {
        reservationsData = result.data;
        renderReservationsTable();
    }
}

async function loadPoints() {
    const result = await apiRequest(`/api/points/customer/${currentCustomer.id}`, 'GET');
    
    if (result.success) {
        renderPointsSummary(result.data);
        renderPointsTable(result.data.records);
    } else {
        document.getElementById('pointsSummary').innerHTML = `
            <div class="empty-state" style="padding: 20px;">
                <p>暂无积分记录</p>
            </div>
        `;
        document.getElementById('pointsTableBody').innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: #999;">
                    暂无积分明细
                </td>
            </tr>
        `;
    }
}

function renderMerchants() {
    const container = document.getElementById('merchantsList');
    
    if (merchantsData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M8 15s1.5 2 4 2 4-2 4-2"/>
                    <line x1="9" y1="9" x2="9.01" y2="9"/>
                    <line x1="15" y1="9" x2="15.01" y2="9"/>
                </svg>
                <p>暂无注册商家</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = merchantsData.map(merchant => createMerchantCard(merchant)).join('');
}

function createMerchantCard(merchant) {
    const prices = merchant.oilPrices || {};
    const stock = merchant.oilStock || {};
    const promotions = merchant.promotions || [];
    const gasPumps = merchant.gasPumps || 0;
    const availablePumps = merchant.availablePumps || 0;
    
    let distanceHTML = '';
    if (myLocation && merchant.latitude && merchant.longitude) {
        const distance = calculateDistance(
            myLocation.latitude, myLocation.longitude,
            merchant.latitude, merchant.longitude
        );
        distanceHTML = `
            <div style="margin-bottom: 10px; padding: 5px 10px; background: #e3f2fd; border-radius: 5px; display: inline-block;">
                <span style="color: #1976d2; font-weight: bold;">
                    距离您约 ${distance.toFixed(2)} 公里
                </span>
            </div>
        `;
    }
    
    let pumpsHTML = '';
    if (gasPumps > 0) {
        pumpsHTML = `
            <div style="margin-bottom: 10px; padding: 8px; background: ${availablePumps > 0 ? '#d4edda' : '#f8d7da'}; border-radius: 5px;">
                <span style="font-weight: bold; color: ${availablePumps > 0 ? '#155724' : '#721c24'};">
                    加油位: ${availablePumps}/${gasPumps} 可用
                    ${availablePumps === 0 ? ' (已满)' : ''}
                </span>
            </div>
        `;
    }
    
    let pointsHTML = '';
    const merchantPoints = getPointsForMerchant(merchant.id);
    if (merchantPoints && merchantPoints.totalPoints > 0) {
        pointsHTML = `
            <div class="points-badge" style="margin-top: 10px;">
                您在本店有 ${merchantPoints.totalPoints} 积分
            </div>
        `;
    }
    
    return `
        <div class="merchant-card">
            <div class="merchant-name" onclick="showMerchantDetail('${merchant.id}')" style="cursor: pointer;">
                ${merchant.name}
            </div>
            ${distanceHTML}
            ${pumpsHTML}
            <div class="merchant-address">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                </svg>
                <span>${merchant.address || '未设置地址'}</span>
            </div>
            
            <div class="merchant-prices">
                ${prices.gasoline92 > 0 ? `
                    <div class="price-tag">
                        <div class="label">92# 汽油</div>
                        <div class="price">${prices.gasoline92}元</div>
                    </div>
                ` : ''}
                ${prices.gasoline95 > 0 ? `
                    <div class="price-tag">
                        <div class="label">95# 汽油</div>
                        <div class="price">${prices.gasoline95}元</div>
                    </div>
                ` : ''}
                ${prices.gasoline98 > 0 ? `
                    <div class="price-tag">
                        <div class="label">98# 汽油</div>
                        <div class="price">${prices.gasoline98}元</div>
                    </div>
                ` : ''}
                ${prices.diesel > 0 ? `
                    <div class="price-tag">
                        <div class="label">柴油</div>
                        <div class="price">${prices.diesel}元</div>
                    </div>
                ` : ''}
            </div>
            
            ${stock.gasoline92 > 0 || stock.gasoline95 > 0 || stock.gasoline98 > 0 || stock.diesel > 0 ? `
                <div class="merchant-stocks">
                    <h4>当前油量库存</h4>
                    <div class="stock-grid-small">
                        ${stock.gasoline92 > 0 ? `
                            <div class="stock-item-small">
                                <div class="label">92#</div>
                                <div class="value">${stock.gasoline92}升</div>
                            </div>
                        ` : ''}
                        ${stock.gasoline95 > 0 ? `
                            <div class="stock-item-small">
                                <div class="label">95#</div>
                                <div class="value">${stock.gasoline95}升</div>
                            </div>
                        ` : ''}
                        ${stock.gasoline98 > 0 ? `
                            <div class="stock-item-small">
                                <div class="label">98#</div>
                                <div class="value">${stock.gasoline98}升</div>
                            </div>
                        ` : ''}
                        ${stock.diesel > 0 ? `
                            <div class="stock-item-small">
                                <div class="label">柴油</div>
                                <div class="value">${stock.diesel}升</div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            ` : ''}
            
            ${promotions.length > 0 ? `
                <div class="merchant-promotions">
                    <h4>今日促销活动</h4>
                    <ul class="promotion-list-small">
                        ${promotions.slice(0, 3).map(p => `
                            <li>• ${p.title || '加油赠送活动'}：${p.gift || '无'}</li>
                        `).join('')}
                        ${promotions.length > 3 ? `<li>... 还有 ${promotions.length - 3} 个活动</li>` : ''}
                    </ul>
                </div>
            ` : ''}
            
            ${pointsHTML}
            
            <div style="margin-top: 15px; text-align: center;">
                <button class="btn-primary" 
                        onclick="openReservationModal('${merchant.id}')"
                        ${availablePumps <= 0 ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
                    ${availablePumps > 0 ? '立即预约加油' : '暂无可用加油位'}
                </button>
            </div>
        </div>
    `;
}

function getPointsForMerchant(merchantId) {
    const userPoints = JSON.parse(localStorage.getItem('userPointsSummary') || '[]');
    return userPoints.find(p => p.merchantId === merchantId);
}

function renderReservationsTable() {
    const tableBody = document.getElementById('reservationsTableBody');
    
    if (reservationsData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #999;">
                    暂无预约记录
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = reservationsData.map(r => `
        <tr>
            <td>${r.merchantName || '未知商家'}</td>
            <td>${getOilTypeLabel(r.oilType)}</td>
            <td>${r.liters || 0}</td>
            <td><strong>${r.amount || 0}</strong></td>
            <td>${formatDate(r.appointmentTime)}</td>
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
    if (reservation.status === 'pending') {
        return `
            <button class="btn-danger" style="padding: 5px 12px; font-size: 0.85rem;" onclick="cancelMyReservation('${reservation.id}')">
                取消
            </button>
        `;
    }
    return '-';
}

function renderPointsSummary(data) {
    const summary = data.summary || [];
    const records = data.records || [];
    
    localStorage.setItem('userPointsSummary', JSON.stringify(summary));
    
    const totalPoints = summary.reduce((sum, item) => sum + (item.totalPoints || 0), 0);
    const totalAmount = summary.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
    const merchantCount = summary.length;
    
    document.getElementById('pointsSummary').innerHTML = `
        <div class="points-summary-card">
            <div class="label">总积分</div>
            <div class="value">${totalPoints}</div>
        </div>
        <div class="points-summary-card">
            <div class="label">累计消费</div>
            <div class="value">${totalAmount.toFixed(2)} 元</div>
        </div>
        <div class="points-summary-card">
            <div class="label">消费商家数</div>
            <div class="value">${merchantCount} 家</div>
        </div>
    `;
    
    if (myLocation) {
        renderMerchants();
    }
}

function renderPointsTable(records) {
    const tableBody = document.getElementById('pointsTableBody');
    
    if (records.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: #999;">
                    暂无积分明细
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = records.map(record => {
        const merchant = merchantsMap[record.merchantId];
        return `
            <tr>
                <td>${merchant ? merchant.name : '未知商家'}</td>
                <td>${record.amount} 元</td>
                <td><strong style="color: #28a745;">+${record.points}</strong></td>
                <td>${record.description || '-'}</td>
                <td>${formatDate(record.createdAt)}</td>
            </tr>
        `;
    }).join('');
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

function getMyLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                myLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                
                document.getElementById('myLocationInfo').style.display = 'block';
                document.getElementById('myLocationText').textContent = 
                    `纬度: ${myLocation.latitude.toFixed(4)}, 经度: ${myLocation.longitude.toFixed(4)}`;
                
                sortMerchantsByDistance();
                renderMerchants();
            },
            function(error) {
                let errorMsg = '';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMsg = '您拒绝了位置请求';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMsg = '位置信息不可用';
                        break;
                    case error.TIMEOUT:
                        errorMsg = '获取位置超时';
                        break;
                    default:
                        errorMsg = '获取位置时发生未知错误';
                        break;
                }
                alert(errorMsg);
            }
        );
    } else {
        alert('您的浏览器不支持地理定位');
    }
}

function sortMerchantsByDistance() {
    if (!myLocation) return;
    
    merchantsData.sort((a, b) => {
        const distA = a.latitude && a.longitude 
            ? calculateDistance(myLocation.latitude, myLocation.longitude, a.latitude, a.longitude)
            : Infinity;
        const distB = b.latitude && b.longitude
            ? calculateDistance(myLocation.latitude, myLocation.longitude, b.latitude, b.longitude)
            : Infinity;
        return distA - distB;
    });
}

function openReservationModal(merchantId) {
    const merchant = merchantsMap[merchantId];
    if (!merchant) return;
    
    selectedMerchant = merchant;
    
    document.getElementById('modalMerchantName').textContent = '预约加油 - ' + merchant.name;
    
    const prices = merchant.oilPrices || {};
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    const defaultTime = now.toISOString().slice(0, 16);
    
    document.getElementById('modalMerchantContent').innerHTML = `
        <div id="reservationMessage"></div>
        
        <div class="form-group">
            <label>选择油品类型</label>
            <select id="reservationOilType" onchange="updateAmount()">
                <option value="">请选择油品</option>
                ${prices.gasoline92 > 0 ? `<option value="gasoline92">92# 汽油 - ${prices.gasoline92}元/升</option>` : ''}
                ${prices.gasoline95 > 0 ? `<option value="gasoline95">95# 汽油 - ${prices.gasoline95}元/升</option>` : ''}
                ${prices.gasoline98 > 0 ? `<option value="gasoline98">98# 汽油 - ${prices.gasoline98}元/升</option>` : ''}
                ${prices.diesel > 0 ? `<option value="diesel">柴油 - ${prices.diesel}元/升</option>` : ''}
            </select>
        </div>
        
        <div class="form-group">
            <label>加油数量 (升)</label>
            <input type="number" id="reservationLiters" min="1" step="1" placeholder="请输入加油升数" onchange="updateAmount()">
        </div>
        
        <div class="form-group">
            <label>预约金额 (元)</label>
            <input type="number" id="reservationAmount" min="0" step="0.01" placeholder="自动计算或手动输入" onchange="updateLiters()">
            <small style="color: #666;">根据数量和油价自动计算，也可手动输入</small>
        </div>
        
        <div class="form-group">
            <label>预约时间</label>
            <input type="datetime-local" id="reservationTime" value="${defaultTime}">
        </div>
        
        <div class="form-group">
            <label>备注 (可选)</label>
            <input type="text" id="reservationNotes" placeholder="例如：需要洗车服务">
        </div>
        
        <div class="form-actions">
            <button class="btn-primary" onclick="submitReservation()">提交预约</button>
            <button class="btn-secondary" onclick="closeMerchantModal()">取消</button>
        </div>
    `;
    
    document.getElementById('merchantModal').classList.add('active');
}

function updateAmount() {
    const oilType = document.getElementById('reservationOilType').value;
    const liters = parseFloat(document.getElementById('reservationLiters').value) || 0;
    
    if (oilType && liters > 0 && selectedMerchant) {
        const prices = selectedMerchant.oilPrices || {};
        const price = prices[oilType] || 0;
        const amount = price * liters;
        document.getElementById('reservationAmount').value = amount.toFixed(2);
    }
}

function updateLiters() {
    const oilType = document.getElementById('reservationOilType').value;
    const amount = parseFloat(document.getElementById('reservationAmount').value) || 0;
    
    if (oilType && amount > 0 && selectedMerchant) {
        const prices = selectedMerchant.oilPrices || {};
        const price = prices[oilType] || 0;
        if (price > 0) {
            const liters = amount / price;
            document.getElementById('reservationLiters').value = liters.toFixed(2);
        }
    }
}

async function submitReservation() {
    const oilType = document.getElementById('reservationOilType').value;
    const liters = parseFloat(document.getElementById('reservationLiters').value) || 0;
    const amount = parseFloat(document.getElementById('reservationAmount').value) || 0;
    const appointmentTime = document.getElementById('reservationTime').value;
    const notes = document.getElementById('reservationNotes').value.trim();
    
    if (!oilType) {
        showReservationMessage('请选择油品类型', 'error');
        return;
    }
    
    if (liters <= 0 && amount <= 0) {
        showReservationMessage('请输入加油数量或金额', 'error');
        return;
    }
    
    if (!appointmentTime) {
        showReservationMessage('请选择预约时间', 'error');
        return;
    }
    
    const result = await apiRequest('/api/reservations/create', 'POST', {
        customerId: currentCustomer.id,
        merchantId: selectedMerchant.id,
        oilType,
        liters,
        amount,
        appointmentTime: new Date(appointmentTime).toISOString(),
        notes
    });
    
    if (result.success) {
        showReservationMessage('预约成功！', 'success');
        setTimeout(() => {
            closeMerchantModal();
            loadReservations();
        }, 1500);
    } else {
        showReservationMessage(result.message, 'error');
    }
}

function showReservationMessage(message, type = 'success') {
    const element = document.getElementById('reservationMessage');
    if (element) {
        element.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    }
}

async function cancelMyReservation(reservationId) {
    if (!confirm('确定要取消这个预约吗？')) return;
    
    const result = await apiRequest(`/api/reservations/${reservationId}/cancel`, 'PUT', {});
    
    if (result.success) {
        alert('预约已取消');
        loadReservations();
    } else {
        alert(result.message);
    }
}

function showMerchantDetail(merchantId) {
    const merchant = merchantsMap[merchantId];
    if (!merchant) return;
    
    selectedMerchant = merchant;
    
    document.getElementById('modalMerchantName').textContent = merchant.name;
    
    const prices = merchant.oilPrices || {};
    const stock = merchant.oilStock || {};
    const promotions = merchant.promotions || [];
    const gasPumps = merchant.gasPumps || 0;
    const availablePumps = merchant.availablePumps || 0;
    
    let distanceHTML = '';
    if (myLocation && merchant.latitude && merchant.longitude) {
        const distance = calculateDistance(
            myLocation.latitude, myLocation.longitude,
            merchant.latitude, merchant.longitude
        );
        distanceHTML = `
            <div style="margin-bottom: 15px; padding: 10px; background: #e3f2fd; border-radius: 8px;">
                <span style="color: #1976d2; font-weight: bold;">
                    距离您约 ${distance.toFixed(2)} 公里
                </span>
            </div>
        `;
    }
    
    let pumpsHTML = '';
    if (gasPumps > 0) {
        pumpsHTML = `
            <div style="margin-bottom: 15px; padding: 10px; background: ${availablePumps > 0 ? '#d4edda' : '#f8d7da'}; border-radius: 8px;">
                <span style="font-weight: bold; color: ${availablePumps > 0 ? '#155724' : '#721c24'};">
                    加油位: ${availablePumps}/${gasPumps} 可用
                </span>
            </div>
        `;
    }
    
    let pointsHTML = '';
    const merchantPoints = getPointsForMerchant(merchantId);
    if (merchantPoints && merchantPoints.totalPoints > 0) {
        pointsHTML = `
            <div style="margin-bottom: 15px;">
                <div class="points-badge">
                    您在本店有 ${merchantPoints.totalPoints} 积分，共消费 ${merchantPoints.totalAmount.toFixed(2)} 元
                </div>
            </div>
        `;
    }
    
    document.getElementById('modalMerchantContent').innerHTML = `
        ${distanceHTML}
        ${pumpsHTML}
        ${pointsHTML}
        
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px; color: #333;">地址信息</h4>
            <p style="color: #666; line-height: 1.6;">
                <strong>详细地址：</strong>${merchant.address || '未设置'}<br>
                <strong>纬度：</strong>${merchant.latitude || '未设置'}<br>
                <strong>经度：</strong>${merchant.longitude || '未设置'}
            </p>
        </div>
        
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px; color: #333;">今日油价</h4>
            <div class="price-grid">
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
            </div>
        </div>
        
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px; color: #333;">当前油量库存</h4>
            <div class="stock-grid">
                <div class="stock-item">
                    <label>92# 汽油</label>
                    <div class="stock-value">${stock.gasoline92 || 0}</div>
                    <div class="stock-unit">升</div>
                </div>
                <div class="stock-item">
                    <label>95# 汽油</label>
                    <div class="stock-value">${stock.gasoline95 || 0}</div>
                    <div class="stock-unit">升</div>
                </div>
                <div class="stock-item">
                    <label>98# 汽油</label>
                    <div class="stock-value">${stock.gasoline98 || 0}</div>
                    <div class="stock-unit">升</div>
                </div>
                <div class="stock-item">
                    <label>柴油</label>
                    <div class="stock-value">${stock.diesel || 0}</div>
                    <div class="stock-unit">升</div>
                </div>
            </div>
        </div>
        
        <div>
            <h4 style="margin-bottom: 10px; color: #333;">今日促销活动</h4>
            ${promotions.length > 0 ? `
                <div class="promotions-list">
                    ${promotions.map((p, index) => `
                        <div class="promotion-item">
                            <div class="promotion-title">活动 ${index + 1}: ${p.title || '加油赠送活动'}</div>
                            <div class="promotion-desc">
                                消费金额: ${p.minAmount || 0} 元以上<br>
                                赠送内容: ${p.gift || '无'}
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <p style="color: #999; padding: 20px; text-align: center;">
                    暂无促销活动
                </p>
            `}
        </div>
        
        <div style="margin-top: 20px; text-align: center;">
            <button class="btn-primary" 
                    onclick="switchToReservationMode()"
                    ${availablePumps <= 0 ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
                ${availablePumps > 0 ? '立即预约加油' : '暂无可用加油位'}
            </button>
        </div>
    `;
    
    document.getElementById('merchantModal').classList.add('active');
}

function switchToReservationMode() {
    if (selectedMerchant) {
        closeMerchantModal();
        setTimeout(() => {
            openReservationModal(selectedMerchant.id);
        }, 300);
    }
}

function closeMerchantModal() {
    document.getElementById('merchantModal').classList.remove('active');
    selectedMerchant = null;
}
