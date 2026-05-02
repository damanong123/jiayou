document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('loginForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const password = document.getElementById('password').value;
        
        if (!name || !password) {
            showMessage('message', '请填写完整信息', 'error');
            return;
        }
        
        const result = await apiRequest('/api/merchants/login', 'POST', {
            name,
            password
        });
        
        if (result.success) {
            const user = {
                ...result.data,
                role: 'merchant'
            };
            setCurrentUser(user);
            showMessage('message', '登录成功，正在跳转...', 'success');
            setTimeout(() => {
                window.location.href = 'merchant-dashboard.html';
            }, 1000);
        } else {
            showMessage('message', result.message, 'error');
        }
    });
});
