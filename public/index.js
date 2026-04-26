const candidatesEl = document.getElementById('candidates');
const form = document.getElementById('create-form');

function addCandidateRow(value = '') {
  const row = document.createElement('div');
  row.className = 'candidate-row';
  row.innerHTML = `
    <input type="text" class="cand-input" placeholder="例: 4/30(月) 14:00-15:00" value="${escapeHtml(value)}" />
    <button type="button" class="del-cand">削除</button>
  `;
  row.querySelector('.del-cand').addEventListener('click', () => {
    if (candidatesEl.querySelectorAll('.candidate-row').length > 1) {
      row.remove();
    } else {
      row.querySelector('.cand-input').value = '';
    }
  });
  candidatesEl.appendChild(row);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

document.getElementById('add-candidate').addEventListener('click', () => addCandidateRow());

document.getElementById('add-date-range').addEventListener('click', () => {
  const start = prompt('開始日 (YYYY-MM-DD)', new Date().toISOString().slice(0, 10));
  if (!start) return;
  const days = parseInt(prompt('何日分追加しますか？', '5'), 10);
  if (!Number.isFinite(days) || days <= 0) return;
  const time = prompt('時間帯（任意、例: 10:00-11:00）', '') || '';
  const startDate = new Date(start);
  if (isNaN(startDate)) return alert('日付の形式が不正です');
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const label = `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})${time ? ' ' + time : ''}`;
    addCandidateRow(label);
  }
});

addCandidateRow();
addCandidateRow();
addCandidateRow();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const candidates = Array.from(document.querySelectorAll('.cand-input'))
    .map(i => i.value.trim())
    .filter(Boolean);
  if (!title) return alert('タイトルを入力してください');
  if (candidates.length === 0) return alert('候補日を1つ以上入力してください');

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, candidates }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '作成に失敗しました');
    location.href = `/event/${data.id}`;
  } catch (err) {
    alert(err.message);
    submitBtn.disabled = false;
  }
});
