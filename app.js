import { Client, Account, Storage, TablesDB, Teams, ID } from 'https://cdn.jsdelivr.net/npm/appwrite@29.0.0/+esm';

const CONFIG = {
  endpoint: 'https://sgp.cloud.appwrite.io/v1',
  projectId: '6b316bf9001ec84a1de1',
  bucketId: '6b316d160025865635b7',
  databaseId: '6b316fd00027c360ca18',
  tableId: 'clients',
  adminTeamId: '6b317641000487ec7d38'
};

const client = new Client().setEndpoint(CONFIG.endpoint).setProject(CONFIG.projectId);
const account = new Account(client);
const storage = new Storage(client);
const tables = new TablesDB(client);
const teams = new Teams(client);
const $ = id => document.getElementById(id);
const platforms = ['Windows','macOS','Linux','Android','iOS','Universal','Other'];
let user = null, isAdmin = false, clients = [];

function status(message) { $('status').textContent = message; }
function parseFiles(value) {
  try { const parsed = JSON.parse(value || '[]'); return Array.isArray(parsed) ? parsed : []; }
  catch { return []; }
}
function render() {
  const q = $('search').value.trim().toLowerCase();
  const platform = $('platform').value;
  const version = $('version').value.trim().toLowerCase();
  const filtered = clients.filter(c =>
    String(c.name || '').toLowerCase().includes(q) &&
    (!platform || parsePlatforms(c.platforms).includes(platform)) &&
    (!version || String(c.version || '').toLowerCase().includes(version))
  );
  $('cards').replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'No clients found yet.';
    $('cards').append(empty);
    return;
  }
  for (const item of filtered) {
    const card = document.createElement('article'); card.className = 'card';
    const heading = document.createElement('h3'); heading.textContent = item.name || 'Unnamed client';
    const info = document.createElement('p');
    info.textContent = parsePlatforms(item.platforms).join(', ') + ' · ' + (item.version || 'Version not set') + ' — ' + (item.description || '');
    card.append(heading, info);
    for (const file of parseFiles(item.files)) {
      const line = document.createElement('p');
      const link = document.createElement('a');
      link.href = storage.getFileDownload({ bucketId: CONFIG.bucketId, fileId: file.fileId });
      link.textContent = 'Download ' + (file.fileName || 'file');
      link.setAttribute('download', file.fileName || '');
      line.append(link); card.append(line);
    }
    $('cards').append(card);
  }
}
function parsePlatforms(value) {
  try { const parsed = JSON.parse(value || '[]'); return Array.isArray(parsed) ? parsed : (value ? [value] : []); }
  catch { return String(value || '').split(',').map(x => x.trim()).filter(Boolean); }
}
async function loadClients() {
  try {
    const result = await tables.listRows({ databaseId: CONFIG.databaseId, tableId: CONFIG.tableId, total: false });
    clients = result.rows || [];
    render();
  } catch (error) {
    console.error('Appwrite listRows failed:', error);
    $('cards').textContent = 'Could not load clients: ' + (error?.message || 'Unknown Appwrite error') + ' (Code: ' + (error?.code || 'n/a') + '). Check the Database ID, Table ID, and table Read permission.';
  }
}
async function refreshAccount() {
  try {
    user = await account.get();
    const memberships = await teams.listMemberships({ teamId: CONFIG.adminTeamId });
    isAdmin = (memberships.memberships || []).some(m => m.userId === user.$id && m.confirm);
  } catch {
    user = null; isAdmin = false;
  }
  $('account').textContent = user ? 'Logout' : 'Login';
  $('admin').classList.toggle('hidden', !isAdmin);
  if (isAdmin && !$('uploadForm')) buildAdminForm();
}
function buildAdminForm() {
  const form = document.createElement('form');
  form.id = 'uploadForm';
  form.innerHTML = `
    <input name="name" maxlength="150" placeholder="Client name" required>
    <input name="version" maxlength="50" placeholder="Minecraft version" required>
    <fieldset style="border:1px solid #65303c;border-radius:10px;padding:12px">
      <legend>Supported platforms (select any)</legend>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${platforms.map(p => `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="platforms" value="${p}">${p}</label>`).join('')}
      </div>
    </fieldset>
    <input name="description" maxlength="1000" placeholder="Description (optional)">
    <label>Choose one or more files<input name="files" type="file" multiple required></label>
    <button type="submit">Upload & publish</button>
    <p id="uploadStatus" role="status"></p>`;
  $('admin').append(form);
  form.onsubmit = uploadClients;
}
async function uploadClients(event) {
  event.preventDefault();
  if (!user || !isAdmin) return;
  const form = event.currentTarget;
  const data = new FormData(form);
  const files = Array.from(data.getAll('files')).filter(f => f instanceof File && f.size > 0);
  const selectedPlatforms = data.getAll('platforms');
  const message = $('uploadStatus');
  const button = form.querySelector('button');
  if (!files.length) { message.textContent = 'Choose at least one file.'; return; }
  if (!selectedPlatforms.length) { message.textContent = 'Select at least one platform.'; return; }
  const tooLarge = files.find(f => f.size > 50 * 1024 * 1024);
  if (tooLarge) { message.textContent = tooLarge.name + ' is over 50 MB.'; return; }
  button.disabled = true;
  const uploaded = [];
  try {
    message.textContent = 'Uploading ' + files.length + ' file(s)…';
    for (const file of files) {
      const result = await storage.createFile({
        bucketId: CONFIG.bucketId,
        fileId: ID.unique(),
        file
      });
      uploaded.push({ fileId: result.$id, fileName: result.name, size: result.sizeOriginal, mimeType: result.mimeType });
    }
    const rowData = {
      name: String(data.get('name')).trim(),
      version: String(data.get('version')).trim(),
      platforms: JSON.stringify(selectedPlatforms),
      description: String(data.get('description') || '').trim(),
      files: JSON.stringify(uploaded),
      createdAt: new Date().toISOString(),
      adminId: user.$id
    };
    if (rowData.files.length > 4900 || rowData.platforms.length > 250) {
      throw new Error('File list or platform list is too long for the current table column size. Try fewer files.');
    }
    await tables.createRow({
      databaseId: CONFIG.databaseId,
      tableId: CONFIG.tableId,
      rowId: ID.unique(),
      data: rowData
    });
    message.textContent = 'Published successfully: ' + uploaded.length + ' file(s).';
    form.reset();
    await loadClients();
  } catch (error) {
    console.error(error);
    for (const file of uploaded) {
      try { await storage.deleteFile({ bucketId: CONFIG.bucketId, fileId: file.fileId }); } catch {}
    }
    message.textContent = error.message || 'Upload failed. Check Appwrite permissions and bucket size limit.';
  } finally {
    button.disabled = false;
  }
}

$('account').onclick = async () => {
  if (user) {
    try { await account.deleteSession({ sessionId: 'current' }); } catch {}
    user = null; isAdmin = false;
    $('admin').classList.add('hidden');
    $('account').textContent = 'Login';
    return;
  }
  $('login').showModal();
};
$('close').onclick = () => $('login').close();
$('auth').onsubmit = async event => {
  event.preventDefault();
  try {
    await account.createEmailPasswordSession({ email: $('email').value.trim(), password: $('password').value });
    $('login').close(); status('Signed in.');
    await refreshAccount();
  } catch (error) { status(error.message || 'Login failed.'); }
};
$('register').onclick = async () => {
  if (!$('auth').reportValidity()) return;
  try {
    await account.create({ userId: ID.unique(), email: $('email').value.trim(), password: $('password').value, name: 'ClientVault user' });
    await account.createEmailPasswordSession({ email: $('email').value.trim(), password: $('password').value });
    $('login').close();
    await refreshAccount();
    status(isAdmin ? 'Admin signed in.' : 'Account created. Admin publishing is restricted.');
  } catch (error) { status(error.message || 'Registration failed.'); }
};
['search','platform','version'].forEach(id => $(id).addEventListener('input', render));
try {
  await client.ping();
  console.info('Appwrite connection successful.');
} catch (error) {
  console.error('Appwrite connection failed:', error);
}
await refreshAccount();
await loadClients();
