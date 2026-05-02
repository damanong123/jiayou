document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('loginForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const phone = document.getElementById('phone').value.trim();
        const password = document.getElementById('password').value;
        
        if (!phone || !password) {
            showMessage('message', '请填写完整信息', 'error');
            return;
        }
        
        const result = await apiRequest('/api/customers/login', 'POST', {
            phone,
            password
        });
        
        if (result.success) {
            const user = {
                ...result.data,
                role: 'customer'
            };
            setCurrentUser(user);
            showMessage('message', '登录成功，正在跳转...', 'success');
            setTimeout(() => {
                window.location.href = 'customer-dashboard.html';
            }, 1000);
        } else {
            showMessage('message', result.message, 'error');
        }
    });
});
