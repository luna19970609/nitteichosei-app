const eventId = location.pathname.split('/').pop();
const STORAGE_KEY = `nittei:response:${eventId}`;

const titleEl = document.getElementById('event-title');
const descEl = document.getElementById('event-description');
const shareUrlEl = document.getElementById('share-url');
const responseRows = document.getElementById('response-rows');
const resultTable = document.getElementById('result-table');
const noResponses = document.getElementById('no-responses');
const form = document.getElementById('response-form');
const nameEl = document.getElementById('name');
const commentEl = document.getElementById('comment');
const responseIdEl = document.getElementById('response-id');

let currentEvent = null;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function showToast(msg) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
}

async function loadEvent() {
  const res = await fetch(`/api/events/${eventId}`);
  if (!res.ok) {
    titleEl.textContent = 'イベントが見つかりません';
    descEl.textContent = '';
    return;
  }
  currentEvent = await res.json();
  render();
}

function render() {
  titleEl.textContent = currentEvent.title;
  descEl.textContent = currentEvent.description || '';
  shareUrlEl.value = location.href;

  responseRows.innerHTML = '';
  for (const c of currentEvent.candidates) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(c.label)}</td>
      <td class="radio-cell"><input type="radio" name="ans-${c.id}" value="ok" /></td>
      <td class="radio-cell"><input type="radio" name="ans-${c.id}" value="maybe" /></td>
      <td class="radio-cell"><input type="radio" name="ans-${c.id}" value="ng" checked /></td>
    `;
    responseRows.appendChild(tr);
  }

  restoreLocalDraft();
  renderResults();
}

function restoreLocalDraft() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  try {
    const r = JSON.parse(saved);
    nameEl.value = r.name || '';
    commentEl.value = r.comment || '';
    responseIdEl.value = r.id || '';
    for (const [cid, status] of Object.entries(r.answers || {})) {
      const radio = document.querySelector(`input[name="ans-${cid}"][value="${status}"]`);
      if (radio) radio.checked = true;
    }
  } catch {}
}

function renderResults() {
  const responses = currentEvent.responses || [];
  if (responses.length === 0) {
    noResponses.hidden = false;
    resultTable.querySelector('thead').innerHTML = '';
    resultTable.querySelector('tbody').innerHTML = '';
    return;
  }
  noResponses.hidden = true;

  const thead = resultTable.querySelector('thead');
  const tbody = resultTable.querySelector('tbody');

  let header = '<tr><th>名前</th>';
  for (const c of currentEvent.candidates) {
    header += `<th>${escapeHtml(c.label)}</th>`;
  }
  header += '<th>コメント</th><th></th></tr>';
  thead.innerHTML = header;

  const scores = currentEvent.candidates.map(c => {
    let ok = 0, maybe = 0, ng = 0;
    for (const r of responses) {
      const a = r.answers[c.id];
      if (a === 'ok') ok++;
      else if (a === 'maybe') maybe++;
      else ng++;
    }
    return { ok, maybe, ng, score: ok * 2 + maybe };
  });
  const maxScore = Math.max(...scores.map(s => s.score));

  let body = '';
  for (const r of responses) {
    body += '<tr>';
    body += `<td>${escapeHtml(r.name)}</td>`;
    for (const c of currentEvent.candidates) {
      const a = r.answers[c.id] || 'ng';
      const sym = a === 'ok' ? '○' : a === 'maybe' ? '△' : '×';
      body += `<td class="status-${a}">${sym}</td>`;
    }
    body += `<td>${escapeHtml(r.comment || '')}</td>`;
    body += `<td><button type="button" class="delete-link" data-id="${r.id}">編集/削除</button></td>`;
    body += '</tr>';
  }

  body += '<tr class="summary-row">';
  body += '<td>○ / △ / ×</td>';
  scores.forEach((s, i) => {
    const isBest = s.score === maxScore && maxScore > 0;
    body += `<td${isBest ? ' class="best-cell"' : ''}>${s.ok} / ${s.maybe} / ${s.ng}</td>`;
  });
  body += '<td colspan="2"></td></tr>';

  tbody.innerHTML = body;

  const bestIdx = scores.findIndex(s => s.score === maxScore);
  if (bestIdx >= 0 && maxScore > 0) {
    const summaryRow = tbody.querySelector('.summary-row');
    summaryRow.classList.add('best');
  }

  tbody.querySelectorAll('.delete-link').forEach(btn => {
    btn.addEventListener('click', () => loadResponseForEdit(btn.dataset.id));
  });
}

function loadResponseForEdit(id) {
  const r = currentEvent.responses.find(x => x.id === id);
  if (!r) return;
  if (!confirm(`「${r.name}」さんの回答を編集しますか？\n（OK: 編集 / キャンセル: 削除のみ可能）`)) {
    if (confirm(`「${r.name}」さんの回答を削除しますか？`)) {
      deleteResponse(id);
    }
    return;
  }
  responseIdEl.value = r.id;
  nameEl.value = r.name;
  commentEl.value = r.comment || '';
  for (const [cid, status] of Object.entries(r.answers)) {
    const radio = document.querySelector(`input[name="ans-${cid}"][value="${status}"]`);
    if (radio) radio.checked = true;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteResponse(id) {
  const res = await fetch(`/api/events/${eventId}/responses/${id}`, { method: 'DELETE' });
  if (res.ok) {
    showToast('削除しました');
    await loadEvent();
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = nameEl.value.trim();
  if (!name) return alert('名前を入力してください');

  const answers = {};
  for (const c of currentEvent.candidates) {
    const checked = document.querySelector(`input[name="ans-${c.id}"]:checked`);
    answers[c.id] = checked ? checked.value : 'ng';
  }

  const payload = {
    id: responseIdEl.value || undefined,
    name,
    comment: commentEl.value.trim(),
    answers,
  };

  const res = await fetch(`/api/events/${eventId}/responses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return alert(err.error || '送信に失敗しました');
  }
  const saved = await res.json();
  responseIdEl.value = saved.id;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  showToast('回答を保存しました');
  await loadEvent();
});

document.getElementById('reset-btn').addEventListener('click', () => {
  form.reset();
  responseIdEl.value = '';
  localStorage.removeItem(STORAGE_KEY);
  for (const c of currentEvent.candidates) {
    const ng = document.querySelector(`input[name="ans-${c.id}"][value="ng"]`);
    if (ng) ng.checked = true;
  }
});

document.getElementById('copy-url').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrlEl.value);
    showToast('URLをコピーしました');
  } catch {
    shareUrlEl.select();
    document.execCommand('copy');
    showToast('URLをコピーしました');
  }
});

loadEvent();
