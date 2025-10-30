import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

function charCount(text) {
  return (text || '').length;
}

function setupStars(container) {
  const stars = Array.from(container.querySelectorAll('.star'));
  let value = 0;
  const update = () => {
    stars.forEach((s) => {
      const v = Number(s.dataset.value);
      s.classList.toggle('active', v <= value);
    });
  };
  stars.forEach((s) => {
    s.addEventListener('click', () => {
      value = Number(s.dataset.value);
      update();
      container.dataset.selected = String(value);
    });
  });
  stars.forEach((s) => {
    s.addEventListener('mouseenter', () => {
      const hoverValue = Number(s.dataset.value);
      stars.forEach((star) => {
        const v = Number(star.dataset.value);
        star.style.opacity = v <= hoverValue ? '1' : '0.5';
      });
    });
  });
  container.addEventListener('mouseleave', () => {
    stars.forEach((star) => {
      star.style.opacity = '1';
    });
  });
}

// Guard: Firebase must be initialized
const formMsgEl = document.getElementById('formMsg');
if (!window || !window.auth || !window.db) {
  if (formMsgEl) {
    formMsgEl.textContent = 'Konfiguroni Firebase (firebase-config.js) dhe hapni faqen nga public/ me Live Server.';
    formMsgEl.className = 'msg error';
  }
}

// Wait for auth to be ready
onAuthStateChanged(window.auth, (user) => {
  if (!user) {
    window.location.href = '/';
    return;
  }
  
  // Setup star ratings for all questions
  document.querySelectorAll('[data-stars]').forEach(setupStars);
  
  // Setup character counter for comments
  const textarea = document.getElementById('q5');
  const counter = document.getElementById('counter');
  
  if (textarea && counter) {
    textarea.addEventListener('input', () => {
      const cc = charCount(textarea.value);
      counter.textContent = `${cc} / 50 shkronja`;
      counter.style.color = cc > 50 ? '#b91c1c' : '#64748b';
    });
  }
  
  // Handle form submission
  const form = document.getElementById('surveyForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formMsg = document.getElementById('formMsg');
      formMsg.textContent = '';
      formMsg.className = 'msg';
      
      const getVal = (name) => {
        const wrap = document.querySelector(`.q[data-name="${name}"] [data-stars]`);
        if (!wrap) return 0;
        const selected = wrap.dataset.selected;
        return selected ? Number(selected) : 0;
      };
      
      const q1 = getVal('q1');
      const q2 = getVal('q2');
      const q3 = getVal('q3');
      const q4 = getVal('q4');
      const q5 = textarea ? textarea.value.trim() : '';
      
      // Validation: all star questions must have values 1-5
      if (![q1, q2, q3, q4].every(n => Number.isInteger(n) && n >= 1 && n <= 5)) {
        formMsg.textContent = 'Ju lutem zgjidhni 1-5 yje për pyetjet 1-4.';
        formMsg.classList.add('error');
        return;
      }
      
      if (charCount(q5) > 50) {
        formMsg.textContent = 'Komenti nuk duhet të kalojë 50 shkronja.';
        formMsg.classList.add('error');
        return;
      }
      
      try {
        // Get current user
        const currentUser = window.auth.currentUser;
        if (!currentUser) throw new Error('Ju lutem identifikohuni përsëri');
        
        // Save to Firestore
        await addDoc(collection(window.db, 'surveys'), {
          userId: currentUser.uid,
          email: currentUser.email,
          q1,
          q2,
          q3,
          q4,
          q5,
          createdAt: serverTimestamp()
        });
        
        formMsg.textContent = 'Faleminderit për përgjigjet!';
        formMsg.classList.add('success');
        form.reset();
        // Reset stars
        document.querySelectorAll('[data-stars]').forEach(container => {
          delete container.dataset.selected;
          container.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
        });
      } catch (err) {
        const msg = err?.message || err?.code || 'Gabim në ruajtjen e të dhënave';
        formMsg.textContent = msg;
        formMsg.classList.add('error');
      }
    });
  }
});
