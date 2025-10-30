import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { collection, getDocs, deleteDoc, doc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

function formatDate(dateObj) {
  if (!dateObj) return '';
  const date = dateObj.toDate ? dateObj.toDate() : new Date(dateObj);
  return date.toLocaleDateString('sq-AL', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderStars(value) {
  const activeFill = '#f59e0b';
  const emptyFill = '#dbe2ea';
  let html = '';
  for (let i = 1; i <= 5; i++) {
    const fill = i <= value ? activeFill : emptyFill;
    html += `
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:inline-block;">
        <path fill="${fill}" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
      </svg>
    `;
  }
  return html;
}

function renderStats(reviews) {
  const total = reviews.length;
  const avgQ1 = total ? (reviews.reduce((sum, r) => sum + (r.q1 || 0), 0) / total).toFixed(1) : 0;
  const avgQ2 = total ? (reviews.reduce((sum, r) => sum + (r.q2 || 0), 0) / total).toFixed(1) : 0;
  const avgQ3 = total ? (reviews.reduce((sum, r) => sum + (r.q3 || 0), 0) / total).toFixed(1) : 0;
  const avgQ4 = total ? (reviews.reduce((sum, r) => sum + (r.q4 || 0), 0) / total).toFixed(1) : 0;

  return `
    <div class="stat-card">
      <h3>Gjithsej Vlerësime</h3>
      <div class="value">${total}</div>
    </div>
    <div class="stat-card">
      <h3>Mesatarja: Kuptimi</h3>
      <div class="value">${avgQ1}</div>
    </div>
    <div class="stat-card">
      <h3>Mesatarja: Pëlqimi</h3>
      <div class="value">${avgQ2}</div>
    </div>
    <div class="stat-card">
      <h3>Mesatarja: Vështirësia</h3>
      <div class="value">${avgQ3}</div>
    </div>
    <div class="stat-card">
      <h3>Mesatarja: Mësuesi</h3>
      <div class="value">${avgQ4}</div>
    </div>
  `;
}

function renderReview(review) {
  return `
    <div class="review-card">
      <div class="header">
        <div class="email">${review.email || '(pa email)'}</div>
        <div class="date">${formatDate(review.createdAt)}</div>
      </div>
      <div class="stars-row">
        <label>1. A e kuptuat mësimin?</label>
        <div class="stars-display">${renderStars(review.q1 || 0)}</div>
        <span style="margin-left: 8px; font-weight: 600; color: #0d2a6b;">${review.q1 || 0}/5</span>
      </div>
      <div class="stars-row">
        <label>2. A ju pëlqeu ora?</label>
        <div class="stars-display">${renderStars(review.q2 || 0)}</div>
        <span style="margin-left: 8px; font-weight: 600; color: #0d2a6b;">${review.q2 || 0}/5</span>
      </div>
      <div class="stars-row">
        <label>3. Vështirësia e mësimit?</label>
        <div class="stars-display">${renderStars(review.q3 || 0)}</div>
        <span style="margin-left: 8px; font-weight: 600; color: #0d2a6b;">${review.q3 || 0}/5</span>
      </div>
      <div class="stars-row">
        <label>4. Vlerësimi i mësuesit?</label>
        <div class="stars-display">${renderStars(review.q4 || 0)}</div>
        <span style="margin-left: 8px; font-weight: 600; color: #0d2a6b;">${review.q4 || 0}/5</span>
      </div>
      ${review.q5 ? `<div class="comment">${review.q5}</div>` : ''}
    </div>
  `;
}

async function loadReviews() {
  const statsEl = document.getElementById('stats');
  const gridEl = document.getElementById('reviewsGrid');
  gridEl.innerHTML = '<div class="loading">Duke ngarkuar...</div>';

  try {
    const querySnapshot = await getDocs(collection(window.db, 'surveys'));
    const reviews = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    if (reviews.length === 0) {
      statsEl.innerHTML = '';
      gridEl.innerHTML = '<div class="empty">Nuk ka vlerësime ende.</div>';
      return;
    }

    statsEl.innerHTML = renderStats(reviews);
    gridEl.innerHTML = reviews
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .map(renderReview)
      .join('');
  } catch (err) {
    gridEl.innerHTML = `<div class="error">Gabim: ${err.message}</div>`;
  }
}

async function deleteAllReviews() {
  const confirmed = confirm('A jeni i sigurt që doni të fshini të gjitha vlerësimet?');
  if (!confirmed) return;
  try {
    const querySnapshot = await getDocs(collection(window.db, 'surveys'));
    const deletions = querySnapshot.docs.map(d => deleteDoc(doc(window.db, 'surveys', d.id)));
    await Promise.all(deletions);
    alert('Të gjitha vlerësimet u fshinë me sukses.');
    loadReviews();
  } catch (err) {
    alert('Gabim gjatë fshirjes: ' + err.message);
  }
}

document.getElementById('deleteAll').addEventListener('click', deleteAllReviews);

// Kontrollo autentifikimin e adminit
onAuthStateChanged(window.auth, (user) => {
  if (!user) {
    window.location.href = 'index.html';
    return;
  }
  if (user.email !== 'alkeocepani7@gmail.com') {
    alert('Nuk keni akses në këtë faqe.');
    window.location.href = 'index.html';
    return;
  }
  loadReviews();
});

// Dil nga llogaria
document.getElementById('logoutBtn').addEventListener('click', async (e) => {
  e.preventDefault();
  await signOut(window.auth);
  window.location.href = 'index.html';
});
