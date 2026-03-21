const API_BASE = 'http://192.168.1.11:5202/api';

document.addEventListener('DOMContentLoaded', () => {
    // Si ya tiene sesión de admin, mandarlo al admin defrente
    const currentSession = localStorage.getItem('codejury_session');
    if (currentSession) {
        const session = JSON.parse(currentSession);
        if (session.role === 'Admin') {
            window.location.href = 'admin.html';
            return;
        } else if (session.role === 'Evaluado') {
            window.location.href = 'evaluado.html';
            return;
        } else if (session.role === 'Evaluador') {
            window.location.href = 'evaluador.html';
            return;
        }
    }

    const loginForm = document.getElementById('login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('toggle-password');
    const btnLogin = document.getElementById('btn-login');
    const btnText = btnLogin.querySelector('.btn-text');
    const loader = btnLogin.querySelector('.loader');

    // Modals
    const adminBypassBtn = document.getElementById('btn-admin-bypass');
    const adminModal = document.getElementById('admin-modal');
    const closeAdmin = document.getElementById('close-admin');
    const cancelAdmin = document.getElementById('cancel-admin');
    const confirmAdmin = document.getElementById('confirm-admin');
    const adminPasswordInput = document.getElementById('admin-password');
    const adminError = document.getElementById('admin-error');

    // Toggle Password Visibility
    togglePassword.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        togglePassword.textContent = type === 'password' ? '👁️' : '🙈';
    });

    // Handle standard Login form submit
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        if (!email || !password) {
            showToast('Por favor, completa todos los campos.', 'error');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_BASE}/Auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Correo: email, Password: password })
            });

            if (!response.ok) {
                const isJson = response.headers.get('content-type')?.includes('application/json');
                const errorMessage = isJson ? (await response.json()).message || 'Credenciales inválidas' : await response.text();
                throw new Error(errorMessage || 'Credenciales inválidas');
            }

            const data = await response.json();
            
            // Guardar sesión
            localStorage.setItem('codejury_session', JSON.stringify({
                role: data.role || data.Role,
                user: data.user || data.User
            }));

            showToast(`Bienvenido ${data.user?.nombre || data.User?.Nombre}`, 'success');

            // Redirigir según el rol
            setTimeout(() => {
                if ((data.role || data.Role) === 'Evaluado') {
                    window.location.href = 'evaluado.html';
                } else if ((data.role || data.Role) === 'Evaluador') {
                    window.location.href = 'evaluador.html';
                }
            }, 1000);

        } catch (error) {
            showToast(error.message, 'error');
            setLoading(false);
        }
    });

    // Admin Bypass Logic (Since old Admin entered directly)
    adminBypassBtn.addEventListener('click', () => {
        adminModal.classList.add('active');
        setTimeout(() => adminPasswordInput.focus(), 100);
        adminError.style.display = 'none';
        adminPasswordInput.value = '';
    });

    const closeAdminModal = () => {
        adminModal.classList.remove('active');
    };

    closeAdmin.addEventListener('click', closeAdminModal);
    cancelAdmin.addEventListener('click', closeAdminModal);

    confirmAdmin.addEventListener('click', () => {
        const val = adminPasswordInput.value.trim();
        if (val === 'admin123') {
            // Guardar macro-sesion de admin y viajar a admin.html
            localStorage.setItem('codejury_session', JSON.stringify({
                role: 'Admin',
                user: { Nombre: 'Administrador Maestro', Correo: 'admin' }
            }));
            window.location.href = 'admin.html';
        } else {
            adminError.style.display = 'block';
            adminPasswordInput.value = '';
            adminPasswordInput.focus();
        }
    });

    adminPasswordInput.addEventListener('keypress', (e) => {
        if(e.key === 'Enter') confirmAdmin.click();
    });

    // Helpers
    function setLoading(isLoading) {
        if (isLoading) {
            btnText.classList.add('hidden');
            loader.classList.remove('hidden');
            btnLogin.disabled = true;
        } else {
            btnText.classList.remove('hidden');
            loader.classList.add('hidden');
            btnLogin.disabled = false;
        }
    }

    function showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }
});
