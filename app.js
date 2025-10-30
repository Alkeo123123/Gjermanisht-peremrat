import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

const tabs = document.querySelectorAll('.tab');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const loginMsg = document.getElementById('loginMsg');
const signupMsg = document.getElementById('signupMsg');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.getAttribute('data-tab');
    if (target === 'login') {
      loginForm.classList.add('active');
      signupForm.classList.remove('active');
    } else {
      signupForm.classList.add('active');
      loginForm.classList.remove('active');
    }
  });
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginMsg.textContent = '';
  loginMsg.className = 'msg';
  if (!window.auth) {
    loginMsg.textContent = 'Konfiguroni Firebase në firebase-config.js';
    loginMsg.classList.add('error');
    return;
  }
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  try {
    const userCredential = await signInWithEmailAndPassword(window.auth, email, password);
    loginMsg.textContent = 'Hyrja u krye me sukses!';
    loginMsg.classList.add('success');
    const isAdmin = email.toLowerCase() === 'alkeocepani7@gmail.com';
    setTimeout(() => { 
      window.location.href = isAdmin ? 'admin.html' : 'survey.html'; 
    }, 400);
  } catch (err) {
    let msg = 'Gabim në hyrje';
    if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
      msg = 'Email ose password i gabuar';
    } else if (err.code === 'auth/invalid-email') {
      msg = 'Email i pavlefshëm';
    } else if (err.code === 'auth/invalid-credential') {
      msg = 'Kredencialet janë të gabuara';
    }
    loginMsg.textContent = msg;
    loginMsg.classList.add('error');
  }
});

signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  signupMsg.textContent = '';
  signupMsg.className = 'msg';
  if (!window.auth) {
    signupMsg.textContent = 'Konfiguroni Firebase në firebase-config.js';
    signupMsg.classList.add('error');
    return;
  }
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  try {
    if (!email) throw { code: 'auth/invalid-email' };
    if (!password || password.length < 6) throw { code: 'auth/weak-password' };
    await createUserWithEmailAndPassword(window.auth, email, password);
    signupMsg.textContent = 'Llogaria u krijua! Jeni lidhur.';
    signupMsg.classList.add('success');
    setTimeout(() => { window.location.href = 'survey.html'; }, 400);
  } catch (err) {
    let msg = 'Gabim në krijimin e llogarisë';
    if (err.code === 'auth/email-already-in-use') msg = 'Ky email tashmë është në përdorim';
    else if (err.code === 'auth/invalid-email') msg = 'Email i pavlefshëm';
    else if (err.code === 'auth/weak-password') msg = 'Password shumë i dobët (minimum 6 karaktere)';
    else if (err.code === 'auth/network-request-failed') msg = 'Kontrolloni lidhjen me internetin';
    signupMsg.textContent = msg;
    signupMsg.classList.add('error');
  }
});
