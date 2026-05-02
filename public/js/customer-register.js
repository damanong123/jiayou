document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registerForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (!name || !phone || !password || !confirmPassword) {
            showMessage('message', '请填写完整信息', 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            showMessage('message', '两次输入的密码不一致', 'error');
            return;
        }
        
        const result = await apiRequest('/api/customers/register', 'POST', {
            name,
            password,
            phone
        });
        
        if (result.success) {
            showMessage('message', '注册成功，正在跳转到登录页...', 'success');
            setTimeout(() => {
                window.location.href = 'customer-login.html';
            }, 1500);
        } else {
            showMessage('message', result.message, 'error');
        }
    });
});
