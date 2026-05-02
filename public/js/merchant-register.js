document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registerForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const address = document.getElementById('address').value.trim();
        const latitude = document.getElementById('latitude').value;
        const longitude = document.getElementById('longitude').value;
        
        if (!name || !password || !confirmPassword || !address || !latitude || !longitude) {
            showMessage('message', '请填写完整信息', 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            showMessage('message', '两次输入的密码不一致', 'error');
            return;
        }
        
        const result = await apiRequest('/api/merchants/register', 'POST', {
            name,
            password,
            address,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude)
        });
        
        if (result.success) {
            showMessage('message', '注册成功，正在跳转到登录页...', 'success');
            setTimeout(() => {
                window.location.href = 'merchant-login.html';
            }, 1500);
        } else {
            showMessage('message', result.message, 'error');
        }
    });
});

function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                document.getElementById('latitude').value = position.coords.latitude.toFixed(6);
                document.getElementById('longitude').value = position.coords.longitude.toFixed(6);
                showMessage('message', '位置获取成功', 'success');
            },
            function(error) {
                let errorMsg = '';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMsg = '用户拒绝了位置请求';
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
                showMessage('message', errorMsg + '，请手动填写经纬度', 'error');
            }
        );
    } else {
        showMessage('message', '您的浏览器不支持地理定位，请手动填写经纬度', 'error');
    }
}
