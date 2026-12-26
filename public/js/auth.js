// Zaten oturum açıksa home sayfasına yönlendir
async function redirectIfLoggedIn() {
  try {
    await apiFetch('/api/auth/me');
    window.location.replace('/pages/home.html');
  } catch {
    // Oturum yok — formu göster
  }
}

// Giriş formu submit handler
function initLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorEl  = document.getElementById('error-message');

    errorEl.style.display = 'none';
    errorEl.textContent   = '';

    try {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      window.location.replace('/pages/home.html');
    } catch (err) {
      errorEl.textContent   = err.message || 'Giriş başarısız. Lütfen tekrar deneyin.';
      errorEl.style.display = 'block';
    }
  });
}

redirectIfLoggedIn();
initLoginForm();