const STORAGE_KEY = 'download-hub-data-v1';
const SESSION_KEY = 'download-hub-admin';
const DEFAULT_ADMIN = { username: 'admin', password: 'admin123' };

const guestMode = new URLSearchParams(window.location.search).get('guest') === '1';

const els = {
  loginCard: document.getElementById('loginCard'),
  loginBtn: document.getElementById('loginBtn'),
  usernameInput: document.getElementById('usernameInput'),
  passwordInput: document.getElementById('passwordInput'),
  loginMsg: document.getElementById('loginMsg'),
  logoutBtn: document.getElementById('logoutBtn'),
  guestLinkBtn: document.getElementById('guestLinkBtn'),
  adminControls: document.getElementById('adminControls'),
  guestModeMsg: document.getElementById('guestModeMsg'),
  itemType: document.getElementById('itemType'),
  parentId: document.getElementById('parentId'),
  nameInput: document.getElementById('nameInput'),
  urlInput: document.getElementById('urlInput'),
  md5Input: document.getElementById('md5Input'),
  shaInput: document.getElementById('shaInput'),
  publicInput: document.getElementById('publicInput'),
  createBtn: document.getElementById('createBtn'),
  createMsg: document.getElementById('createMsg'),
  tree: document.getElementById('tree'),
};

let data = loadData();
let isAdmin = sessionStorage.getItem(SESSION_KEY) === '1';

function seedData() {
  return [
    { id: crypto.randomUUID(), type: 'folder', parentId: null, name: 'Public Releases', isPublic: true },
    { id: crypto.randomUUID(), type: 'folder', parentId: null, name: 'Internal Builds', isPublic: false },
  ];
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const initial = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function canEdit() {
  return isAdmin && !guestMode;
}

function visibleItems() {
  if (canEdit()) return data;
  return data.filter((item) => item.isPublic);
}

function render() {
  els.logoutBtn.classList.toggle('hidden', !isAdmin || guestMode);
  els.loginCard.classList.toggle('hidden', isAdmin || guestMode);
  els.adminControls.classList.toggle('hidden', !canEdit());
  els.guestModeMsg.classList.toggle('hidden', canEdit());
  if (guestMode) {
    els.guestModeMsg.textContent = 'Guest mode is active. Only public items are shown.';
  }

  const items = visibleItems();
  const roots = items.filter((item) => !item.parentId);
  els.tree.innerHTML = roots.map((item) => renderNode(item, items, 0)).join('') || '<p class="text-slate-400">No items available.</p>';

  bindActions();
}

function renderNode(item, all, depth) {
  const children = all.filter((x) => x.parentId === item.id);
  const pad = 12 + depth * 14;

  if (item.type === 'folder') {
    return `
      <div class="rounded-xl border border-slate-700 bg-slate-950/50 p-3" style="margin-left:${pad}px">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="font-semibold">📁 ${escapeHtml(item.name)}</p>
            <p class="text-xs text-slate-400">ID: ${item.id}</p>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <span class="rounded bg-slate-800 px-2 py-1">${item.isPublic ? 'Public' : 'Private'}</span>
            ${canEdit() ? `<button data-del="${item.id}" class="rounded bg-rose-500 px-2 py-1 hover:bg-rose-400">Delete</button>` : ''}
          </div>
        </div>
        <div class="mt-2 space-y-2">${children.map((child) => renderNode(child, all, depth + 1)).join('')}</div>
      </div>`;
  }

  return `
    <div class="rounded-xl border border-slate-700 bg-slate-950/70 p-3" style="margin-left:${pad}px">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="font-medium">📄 ${escapeHtml(item.name)}</p>
          <p class="text-xs text-slate-400 break-all">MD5: ${escapeHtml(item.md5 || '-')}</p>
          <p class="text-xs text-slate-400 break-all">SHA256: ${escapeHtml(item.sha256 || '-')}</p>
          <p class="text-xs text-slate-400">Downloads: ${item.downloads || 0}</p>
        </div>
        <div class="flex items-center gap-2 text-xs">
          <a data-dl="${item.id}" href="${encodeURI(item.url || '#')}" target="_blank" rel="noopener noreferrer" class="rounded bg-emerald-500 px-2 py-1 font-medium hover:bg-emerald-400">Download</a>
          <span class="rounded bg-slate-800 px-2 py-1">${item.isPublic ? 'Public' : 'Private'}</span>
          ${canEdit() ? `<button data-toggle-public="${item.id}" class="rounded bg-indigo-500 px-2 py-1 hover:bg-indigo-400">Toggle public</button>
          <button data-del="${item.id}" class="rounded bg-rose-500 px-2 py-1 hover:bg-rose-400">Delete</button>` : ''}
        </div>
      </div>
    </div>`;
}

function bindActions() {
  document.querySelectorAll('[data-dl]').forEach((a) => {
    a.addEventListener('click', () => {
      const id = a.getAttribute('data-dl');
      const item = data.find((x) => x.id === id);
      if (!item) return;
      item.downloads = (item.downloads || 0) + 1;
      saveData();
      render();
    });
  });

  document.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!canEdit()) return;
      const id = btn.getAttribute('data-del');
      removeNode(id);
      saveData();
      render();
    });
  });

  document.querySelectorAll('[data-toggle-public]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!canEdit()) return;
      const id = btn.getAttribute('data-toggle-public');
      const item = data.find((x) => x.id === id);
      if (!item) return;
      item.isPublic = !item.isPublic;
      saveData();
      render();
    });
  });
}

function removeNode(id) {
  const ids = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of data) {
      if (item.parentId && ids.has(item.parentId) && !ids.has(item.id)) {
        ids.add(item.id);
        changed = true;
      }
    }
  }
  data = data.filter((item) => !ids.has(item.id));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

els.loginBtn.addEventListener('click', () => {
  const username = els.usernameInput.value.trim();
  const password = els.passwordInput.value;
  if (username === DEFAULT_ADMIN.username && password === DEFAULT_ADMIN.password) {
    isAdmin = true;
    sessionStorage.setItem(SESSION_KEY, '1');
    els.loginMsg.textContent = 'Login successful.';
    els.loginMsg.className = 'mt-2 text-sm text-emerald-400';
    render();
    return;
  }
  els.loginMsg.textContent = 'Invalid credentials.';
  els.loginMsg.className = 'mt-2 text-sm text-rose-400';
});

els.logoutBtn.addEventListener('click', () => {
  isAdmin = false;
  sessionStorage.removeItem(SESSION_KEY);
  render();
});

els.createBtn.addEventListener('click', () => {
  if (!canEdit()) return;
  const type = els.itemType.value;
  const name = els.nameInput.value.trim();
  const parentId = els.parentId.value.trim() || null;
  if (!name) {
    els.createMsg.textContent = 'Name is required.';
    els.createMsg.className = 'text-sm text-rose-400';
    return;
  }
  if (parentId && !data.some((x) => x.id === parentId && x.type === 'folder')) {
    els.createMsg.textContent = 'Parent folder ID not found.';
    els.createMsg.className = 'text-sm text-rose-400';
    return;
  }

  const base = {
    id: crypto.randomUUID(),
    type,
    parentId,
    name,
    isPublic: els.publicInput.checked,
  };

  if (type === 'file') {
    Object.assign(base, {
      url: els.urlInput.value.trim(),
      md5: els.md5Input.value.trim(),
      sha256: els.shaInput.value.trim(),
      downloads: 0,
    });
    if (!base.url) {
      els.createMsg.textContent = 'File URL is required.';
      els.createMsg.className = 'text-sm text-rose-400';
      return;
    }
  }

  data.push(base);
  saveData();
  els.createMsg.textContent = `${type} created. ID: ${base.id}`;
  els.createMsg.className = 'text-sm text-emerald-400';
  [els.parentId, els.nameInput, els.urlInput, els.md5Input, els.shaInput].forEach((el) => (el.value = ''));
  els.publicInput.checked = false;
  render();
});

els.guestLinkBtn.addEventListener('click', async () => {
  const url = `${window.location.origin}${window.location.pathname}?guest=1`;
  try {
    await navigator.clipboard.writeText(url);
    alert('Guest link copied to clipboard.');
  } catch {
    prompt('Copy guest link:', url);
  }
});

render();
