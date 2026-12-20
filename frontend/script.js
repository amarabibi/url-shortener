const form = document.getElementById('shorten-form');
const input = document.getElementById('long-url');
const result = document.getElementById('result');
const shortLink = document.getElementById('short-link');
const message = document.getElementById('message');
const submitBtn = document.getElementById('submit-btn');
const list = document.getElementById('url-list');

function showMessage(text, isError = true) {
  message.textContent = text;
  message.style.color = isError ? '#c0392b' : '#16845d';
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

async function loadUrls() {
  try {
    const response = await fetch('/api/urls');
    if (!response.ok) throw new Error('Could not load saved links.');
    const urls = await response.json();
    if (!urls.length) {
      list.innerHTML = '<tr><td colspan="4" class="empty">No links yet. Create your first short link above.</td></tr>';
      return;
    }
    list.innerHTML = urls.map(item => {
      const short = `${location.origin}/${encodeURIComponent(item.short_code)}`;
      return `<tr>
        <td><a href="${short}" target="_blank" rel="noopener">${short}</a></td>
        <td title="${escapeHtml(item.long_url)}">${escapeHtml(item.long_url)}</td>
        <td>${formatDate(item.created_at)}</td>
        <td><button class="delete-btn" data-code="${encodeURIComponent(item.short_code)}">Delete</button></td>
      </tr>`;
    }).join('');
  } catch (error) {
    list.innerHTML = `<tr><td colspan="4" class="empty">${escapeHtml(error.message)}</td></tr>`;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  result.classList.add('hidden');
  showMessage('');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating…';
  try {
    const response = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ long_url: input.value.trim() })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not shorten URL.');
    shortLink.href = data.short_url;
    shortLink.textContent = data.short_url;
    result.classList.remove('hidden');
    showMessage('Your permanent short link has been created.', false);
    await loadUrls();
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Shorten URL <span>→</span>';
  }
});

document.getElementById('copy-btn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shortLink.href);
    document.getElementById('copy-btn').textContent = 'Copied!';
    setTimeout(() => document.getElementById('copy-btn').textContent = 'Copy', 1500);
  } catch {
    showMessage('Clipboard access failed. Select and copy the link instead.');
  }
});

list.addEventListener('click', async event => {
  const button = event.target.closest('.delete-btn');
  if (!button) return;
  if (!confirm('Delete this short link permanently?')) return;
  try {
    const response = await fetch(`/api/urls/${button.dataset.code}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Delete failed.');
    await loadUrls();
  } catch (error) {
    alert(error.message);
  }
});

document.getElementById('refresh-btn').addEventListener('click', loadUrls);
loadUrls();
