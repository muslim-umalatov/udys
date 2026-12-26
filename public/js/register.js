const STEP_NAMES = ['Giriş Bilgileri', 'Kişisel Bilgiler', 'Okul Bilgileri'];

let currentStep = 1;

const formData = {
  email: '', password: '', role: '',
  first_name: '', last_name: '', birth_date: null, phone: null,
  school_number: null, faculty: null, department: null, grade: null,
};

function totalSteps() {
  return formData.role === 'teacher' ? 2 : 3;
}

function showError(msg) {
  const el = document.getElementById('error-message');
  el.textContent = msg;
  el.style.display = 'block';
}

function clearError() {
  const el = document.getElementById('error-message');
  el.style.display = 'none';
  el.textContent = '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validate(step) {
  clearError();

  if (step === 1) {
    const email    = document.getElementById('email').value.trim();
    const role     = document.getElementById('role').value;
    const password = document.getElementById('password').value;
    const confirm  = document.getElementById('password-confirm').value;

    if (!email || !isValidEmail(email)) { showError('Geçerli bir e-posta adresi girin.');   return false; }
    if (!role)                          { showError('Lütfen bir rol seçin.');               return false; }
    if (password.length < 8)           { showError('Şifre en az 8 karakter olmalıdır.');   return false; }
    if (password !== confirm)          { showError('Şifreler eşleşmiyor.');                return false; }

    formData.email    = email;
    formData.role     = role;
    formData.password = password;
    return true;
  }

  if (step === 2) {
    const firstName = document.getElementById('first-name').value.trim();
    const lastName  = document.getElementById('last-name').value.trim();

    if (!firstName) { showError('İsim zorunludur.');    return false; }
    if (!lastName)  { showError('Soyisim zorunludur.'); return false; }

    formData.first_name = firstName;
    formData.last_name  = lastName;
    formData.birth_date = document.getElementById('birth-date').value   || null;
    formData.phone      = document.getElementById('phone').value.trim() || null;
    return true;
  }

  if (step === 3) {
    const schoolNumber = document.getElementById('school-number').value.trim();
    const faculty      = document.getElementById('faculty').value.trim();
    const department   = document.getElementById('department').value.trim();
    const grade        = document.getElementById('grade').value;

    if (!schoolNumber) { showError('Okul numarası zorunludur.'); return false; }
    if (!faculty)      { showError('Fakülte zorunludur.');       return false; }
    if (!department)   { showError('Bölüm zorunludur.');         return false; }
    if (!grade)        { showError('Sınıf zorunludur.');         return false; }

    formData.school_number = schoolNumber;
    formData.faculty       = faculty;
    formData.department    = department;
    formData.grade         = parseInt(grade, 10);
    return true;
  }

  return true;
}

function renderStep(step) {
  document.querySelectorAll('.step-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`step-${step}`).classList.add('active');

  const total = totalSteps();
  document.getElementById('step-name').textContent          = STEP_NAMES[step - 1];
  document.getElementById('step-count').textContent         = `Adım ${step} / ${total}`;
  document.getElementById('step-progress-bar').style.width  = `${(step / total) * 100}%`;

  const btnBack = document.getElementById('btn-back');
  const btnNext = document.getElementById('btn-next');

  if (step === 1) {
    btnBack.onclick = () => { window.location.href = '/pages/login.html'; };
  } else {
    btnBack.onclick = () => { clearError(); currentStep--; renderStep(currentStep); };
  }

  btnNext.textContent = step === total ? 'Kayıt Ol' : 'Devam Et';
  clearError();
}

async function submitRegistration() {
  const payload = {
    email:      formData.email,
    password:   formData.password,
    role:       formData.role,
    first_name: formData.first_name,
    last_name:  formData.last_name,
  };

  if (formData.birth_date) payload.birth_date = formData.birth_date;
  if (formData.phone)      payload.phone      = formData.phone;

  if (formData.role === 'student') {
    payload.school_number = formData.school_number;
    payload.faculty       = formData.faculty;
    payload.department    = formData.department;
    payload.grade         = formData.grade;
  }

  try {
    await apiFetch('/api/auth/register', { method: 'POST', body: payload });
    window.location.replace('/pages/home.html');
  } catch (err) {
    showError(err.message || 'Kayıt başarısız. Lütfen tekrar deneyin.');
  }
}

document.getElementById('btn-next').addEventListener('click', async () => {
  if (!validate(currentStep)) return;

  if (currentStep === totalSteps()) {
    await submitRegistration();
  } else {
    currentStep++;
    renderStep(currentStep);
  }
});

async function redirectIfLoggedIn() {
  try {
    await apiFetch('/api/auth/me');
    window.location.replace('/pages/home.html');
  } catch { /* oturum yok */ }
}

redirectIfLoggedIn();
renderStep(1);
