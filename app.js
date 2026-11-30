const app = document.querySelector('#app');
const KEY = 'fpoly-fc-data-v1';
const seed = { players: [{id:'p1',name:'Nguyễn Minh',age:23,position:'Tiền vệ',rating:82,avatar:''},{id:'p2',name:'Trần Hải',age:25,position:'Hậu vệ',rating:78,avatar:''}], matches: [] };
function collection(value) { return (Array.isArray(value) ? value : value && typeof value === 'object' ? Object.values(value) : []).filter(item => item && typeof item === 'object'); }
function normalizeData(value) { return { players: collection(value?.players), matches: collection(value?.matches).map(match => ({...match, participants: [...new Set(Array.isArray(match.participants) ? match.participants.filter(Boolean) : [])], teamA: Array.isArray(match.teamA) ? match.teamA.filter(Boolean) : [], teamB: Array.isArray(match.teamB) ? match.teamB.filter(Boolean) : []})) }; }
let data;
try { data = normalizeData(JSON.parse(localStorage.getItem(KEY) || 'null') || seed); }
catch { data = normalizeData(seed); }
let remote = null, view = 'matches';
const id = () => crypto.randomUUID();
const esc = v => String(v ?? '').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
async function connectFirebase(){
  const c=window.FIREBASE_CONFIG; if(!c?.databaseURL) return;
  try { const [{initializeApp},{getDatabase,ref,onValue,set}] = await Promise.all([import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js')]);
    const db=getDatabase(initializeApp(c)); remote={ref,onValue,set,db};
    onValue(ref(db,'fpolyFc'),s=>{if(s.exists()){data=normalizeData(s.val());render()}else set(ref(db,'fpolyFc'),data)},error=>{console.warn('Firebase read failed',error);remote=null;render()});
  } catch(e){ console.warn('Firebase unavailable',e); }
}
function save(){data=normalizeData(data);data.matches.forEach(match=>{const assigned=[...match.teamA,...match.teamB],selected=match.participants;if(assigned.length!==selected.length||new Set(assigned).size!==selected.length||assigned.some(playerId=>!selected.includes(playerId))||Math.abs(match.teamA.length-match.teamB.length)>1)randomize(match,false)});render();try{localStorage.setItem(KEY,JSON.stringify(data))}catch(error){console.warn('Local storage full',error)}if(remote)remote.set(remote.ref(remote.db,'fpolyFc'),data).catch(error=>{console.warn('Firebase write failed',error);remote=null;render()})}
function avatar(p){return typeof p?.avatar==='string'&&p.avatar?`<img class="avatar" src="${esc(p.avatar)}" alt="">`:`<div class="avatar">${esc(String(p?.name||'?').slice(0,1).toUpperCase())}</div>`}
function layout(content){app.innerHTML=`<div class="shell"><header class="top"><div class="brand"><span class="crest">⚽</span><div>FPOLY FC<small>Team Builder</small></div></div><div class="status">${remote?'Đang đồng bộ Firebase':'Chế độ local · Chưa cấu hình Firebase'}</div><button class="secondary" id="logout">Đăng xuất</button></header><nav class="tabs"><button class="${view==='players'?'active':''}" data-view="players">Cầu thủ (${data.players.length})</button><button class="${view==='matches'?'active':''}" data-view="matches">Trận đấu (${data.matches.length})</button></nav>${content}</div>`; document.querySelector('#logout').onclick=()=>{sessionStorage.removeItem('fpoly-auth');render()}; document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render()})}
function playersView(){return `<section><div class="view-head"><div><h1>Đội hình</h1><p>Quản lý hồ sơ và chỉ số của các thành viên.</p></div><button class="primary" id="add-player">+ Thêm cầu thủ</button></div><div class="grid">${data.players.length?data.players.map(p=>`<article class="card player-card"><div class="player-title">${avatar(p)}<div><h3>${esc(p.name)}</h3><div class="meta">${esc(p.position||'Chưa xác định')} ${p.age?`· ${p.age} tuổi`:''}</div></div></div><div class="badges">${p.rating?`<span class="badge">Chỉ số ${p.rating}</span>`:''}</div><div class="actions"><button class="secondary" data-edit-player="${p.id}">Sửa</button><button class="danger" data-delete-player="${p.id}">Xóa</button></div></article>`).join(''):`<div class="empty">Chưa có cầu thủ. Hãy thêm thành viên đầu tiên.</div>`}</div></section>`}
function teamHtml(team,players,label){return `<div class="team ${label==='Đội B'?'away':''}"><strong>${label} · ${team.length} người</strong>${team.length?team.map(x=>`<div class="team-member">${esc(players.find(p=>p.id===x)?.name||'Đã xóa')}</div>`).join(''):'<div class="team-member">Chưa chia đội</div>'}</div>`}
function matchesView(){return `<section><div class="view-head"><div><h1>Lịch thi đấu</h1><p>Chọn người tham gia rồi chia ngẫu nhiên thành hai đội.</p></div><button class="primary" id="add-match">+ Tạo trận đấu</button></div><div class="grid">${data.matches.length?data.matches.map(m=>`<article class="card match-card"><div class="score">${esc(m.scoreA ?? 0)} — ${esc(m.scoreB ?? 0)}</div><h3>${esc(m.format)} · ${new Date(m.date).toLocaleString('vi-VN')}</h3><div class="meta">${esc(m.location||'Chưa đặt địa điểm')} · ${m.participants.length} tham gia</div>${m.map?`<a target="_blank" rel="noreferrer" href="${esc(m.map)}">Mở Google Maps ↗</a>`:''}<div class="team-board">${teamHtml(m.teamA||[],data.players,'Đội A')}${teamHtml(m.teamB||[],data.players,'Đội B')}</div><div class="actions"><button class="secondary" data-random="${m.id}">↻ Chia lại</button><button class="secondary" data-edit-match="${m.id}">Sửa</button><button class="danger" data-delete-match="${m.id}">Xóa</button></div></article>`).join(''):`<div class="empty">Chưa có trận đấu nào.</div>`}</div></section>`}
function render(){data=normalizeData(data);if(!sessionStorage.getItem('fpoly-auth'))return login();layout(view==='players'?playersView():matchesView());const matchTab=document.querySelector('[data-view="matches"]');matchTab?.parentElement.prepend(matchTab);bind()}
function login(){app.innerHTML=`<div class="login"><form class="login-card" id="login"><div class="brand"><span class="crest">⚽</span>FPOLY FC</div><h1>Chào mừng trở lại</h1><p class="hint">Đăng nhập để quản lý đội hình và lịch đấu.</p><label class="field">Tên đăng nhập<input name="username" autocomplete="username" required></label><label class="field">Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Đăng nhập</button><div class="error" id="login-error"></div></form></div>`;document.querySelector('#login').onsubmit=e=>{e.preventDefault();let f=new FormData(e.currentTarget);if(f.get('username')==='admin'&&f.get('password')==='fpolyfc1234'){sessionStorage.setItem('fpoly-auth','1');render()}else document.querySelector('#login-error').textContent='Tên đăng nhập hoặc mật khẩu chưa đúng.'}}
function bind(){document.querySelector('#add-player')?.addEventListener('click',()=>playerDialog());document.querySelectorAll('[data-edit-player]').forEach(b=>b.onclick=()=>playerDialog(data.players.find(p=>p.id===b.dataset.editPlayer)));document.querySelectorAll('[data-delete-player]').forEach(b=>b.onclick=()=>{if(confirm('Xóa cầu thủ này?')){data.players=data.players.filter(p=>p.id!==b.dataset.deletePlayer);save()}});document.querySelector('#add-match')?.addEventListener('click',()=>matchDialog());document.querySelectorAll('[data-edit-match]').forEach(b=>b.onclick=()=>matchDialog(data.matches.find(m=>m.id===b.dataset.editMatch)));document.querySelectorAll('[data-delete-match]').forEach(b=>b.onclick=()=>{if(confirm('Xóa trận đấu này?')){data.matches=data.matches.filter(m=>m.id!==b.dataset.deleteMatch);save()}});document.querySelectorAll('[data-random]').forEach(b=>b.onclick=()=>randomize(data.matches.find(m=>m.id===b.dataset.random)))}
function close(){document.querySelector('.modal')?.remove()}
function playerDialog(p={}){app.insertAdjacentHTML('beforeend',`<div class="modal"><form class="dialog" id="player-form"><h2>${p.id?'Sửa':'Thêm'} cầu thủ</h2><p class="note">Mọi trường ngoài tên đều không bắt buộc.</p><div class="form-grid"><label class="field wide">Tên cầu thủ<input name="name" required value="${esc(p.name||'')}"></label><label class="field">Tuổi<input name="age" type="number" min="1" max="99" value="${esc(p.age||'')}"></label><label class="field">Vị trí<input name="position" placeholder="Ví dụ: Tiền đạo" value="${esc(p.position||'')}"></label><label class="field">Chỉ số (0–100)<input name="rating" type="number" min="0" max="100" value="${esc(p.rating||'')}"></label><label class="field">URL avatar<input name="avatar" type="url" value="${esc(p.avatar||'')}"></label></div><div class="dialog-actions"><button type="button" class="secondary" id="cancel">Hủy</button><button class="primary">Lưu cầu thủ</button></div></form></div>`);document.querySelector('#cancel').onclick=close;document.querySelector('#player-form').onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.currentTarget));let x={...p,...f,id:p.id||id(),age:+f.age||'',rating:+f.rating||''};if(p.id)data.players=data.players.map(y=>y.id===p.id?x:y);else data.players.push(x);close();save()}}
function matchDialog(m={}){let selected=m.participants||[];app.insertAdjacentHTML('beforeend',`<div class="modal"><form class="dialog" id="match-form"><h2>${m.id?'Sửa':'Tạo'} trận đấu</h2><div class="form-grid"><label class="field">Loại trận<select name="format">${['5vs5','6vs6','7vs7'].map(x=>`<option ${m.format===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Số thành viên mỗi đội<input name="perTeam" type="number" min="1" max="20" value="${m.perTeam||7}" required></label><label class="field wide">Thời gian diễn ra<input name="date" type="datetime-local" required value="${m.date||''}"></label><label class="field wide">Địa điểm<input name="location" value="${esc(m.location||'')}" placeholder="Tên sân / địa chỉ"></label><label class="field wide">Google Maps link<input name="map" type="url" value="${esc(m.map||'')}" placeholder="https://maps.google.com/..."></label><label class="field">Tỉ số đội A<input name="scoreA" type="number" min="0" value="${m.scoreA??0}"></label><label class="field">Tỉ số đội B<input name="scoreB" type="number" min="0" value="${m.scoreB??0}"></label><div class="field wide">Cầu thủ tham gia<div class="check-list">${data.players.map(p=>`<label class="check"><input type="checkbox" name="players" value="${p.id}" ${selected.includes(p.id)?'checked':''}> ${esc(p.name)} · ${esc(p.position||'Chưa rõ')}</label>`).join('')||'Chưa có cầu thủ để chọn.'}</div></div></div><div class="dialog-actions"><button type="button" class="secondary" id="cancel">Hủy</button><button class="primary">Lưu trận đấu</button></div></form></div>`);document.querySelector('#cancel').onclick=close;document.querySelector('#match-form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.currentTarget),x={...m,...Object.fromEntries(f),id:m.id||id(),perTeam:+f.get('perTeam'),scoreA:+f.get('scoreA'),scoreB:+f.get('scoreB'),participants:f.getAll('players')};if(!m.id)randomize(x,false);if(m.id)data.matches=data.matches.map(y=>y.id===m.id?{...x,teamA:m.teamA||[],teamB:m.teamB||[]}:y);else data.matches.push(x);close();save()}}
function randomize(m,persist=true){const order=[...new Set(m.participants||[])];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}const half=Math.ceil(order.length/2);m.teamA=order.slice(0,half);m.teamB=order.slice(half);if(persist)save()}
const PLAYER_STATS = [
  ['pace', 'Tốc độ'], ['shooting', 'Dứt điểm'], ['passing', 'Chuyền bóng'],
  ['dribbling', 'Rê bóng'], ['defending', 'Phòng ngự'], ['physical', 'Thể lực']
];
const GOALKEEPER_STATS = [
  ['diving', 'Bay người'], ['handling', 'Bắt bóng'], ['kicking', 'Phát bóng'],
  ['reflexes', 'Phản xạ'], ['gkSpeed', 'Tốc độ thủ môn'], ['positioning', 'Chọn vị trí']
];
const isGoalkeeper = position => /thủ môn|goalkeeper|^gk$/i.test(String(position || ''));
const statValue = (player, key) => {const raw=player?.stats?.[key] ?? player?.rating;const value=Number(raw);return raw!==null&&raw!==undefined&&raw!==''&&Number.isFinite(value)?Math.max(0,Math.min(99,value)):50};
const statsFor = player => [...PLAYER_STATS, ...(isGoalkeeper(player?.position) ? GOALKEEPER_STATS : [])];

playersView = function () {
  return `<section><div class="view-head"><div><h1>Đội hình</h1><p>Hồ sơ và chỉ số cầu thủ.</p></div><button class="primary" id="add-player">+ Thêm cầu thủ</button></div><div class="grid">${data.players.length ? data.players.map(player => `<article class="card player-card"><div class="player-title">${avatar(player)}<div><h3>${esc(player.name)}</h3><div class="meta">${esc(player.position || 'Chưa xác định')}${player.age ? ` · ${esc(player.age)} tuổi` : ''}</div></div></div><div class="stat-grid">${statsFor(player).map(([key, label]) => `<div class="stat-item"><span>${label}</span><strong>${statValue(player, key)}</strong><div class="stat-track"><i style="width:${statValue(player, key)}%"></i></div></div>`).join('')}</div><div class="actions"><button class="secondary" data-edit-player="${esc(player.id)}">Sửa</button><button class="danger" data-delete-player="${esc(player.id)}">Xóa</button></div></article>`).join('') : '<div class="empty">Chưa có cầu thủ. Hãy thêm thành viên đầu tiên.</div>'}</div></section>`;
};

function imageToAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Vui lòng chọn một file ảnh.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('File ảnh không hợp lệ.'));
      image.onload = () => {
        const ratio = Math.min(1, 400 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

playerDialog = function (player = {}) {
  player = player || {};
  const slider = ([key, label]) => `<label class="slider-row"><span>${label}</span><output for="stat-${key}">${statValue(player, key)}</output><input id="stat-${key}" name="stat-${key}" type="range" min="0" max="99" value="${statValue(player, key)}"></label>`;
  app.insertAdjacentHTML('beforeend', `<div class="modal"><form class="dialog" id="player-form"><h2>${player.id ? 'Sửa' : 'Thêm'} cầu thủ</h2><p class="note">Chỉ số từ 0 đến 99, theo nhóm chỉ số của EA SPORTS FC.</p><div class="form-grid"><label class="field wide">Tên cầu thủ<input name="name" required value="${esc(player.name || '')}"></label><label class="field">Tuổi<input name="age" type="number" min="1" max="99" value="${esc(player.age || '')}"></label><label class="field">Vị trí<input name="position" placeholder="Ví dụ: Tiền đạo, Thủ môn" value="${esc(player.position || '')}"></label><label class="field wide">Ảnh đại diện<input name="avatarFile" type="file" accept="image/*"><small>${player.avatar ? 'Chọn ảnh mới để thay ảnh hiện tại.' : 'Chọn ảnh từ thiết bị.'}</small></label><div class="field wide"><strong>Chỉ số cầu thủ</strong><div class="slider-grid">${PLAYER_STATS.map(slider).join('')}</div></div><div class="field wide" id="goalkeeper-stats"><strong>Chỉ số thủ môn</strong><div class="slider-grid">${GOALKEEPER_STATS.map(slider).join('')}</div></div></div><p class="error" id="player-error" role="alert"></p><div class="dialog-actions"><button type="button" class="secondary" id="cancel">Hủy</button><button class="primary">Lưu cầu thủ</button></div></form></div>`);
  const form = document.querySelector('#player-form');
  const keeperGroup = form.querySelector('#goalkeeper-stats');
  const positionInput = form.elements.position;
  const updateKeeper = () => { keeperGroup.hidden = !isGoalkeeper(positionInput.value); };
  positionInput.addEventListener('input', updateKeeper); updateKeeper();
  form.querySelectorAll('input[type="range"]').forEach(input => input.addEventListener('input', () => { input.previousElementSibling.value = input.value; }));
  form.querySelector('#cancel').onclick = close;
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button.primary'); button.disabled = true;
    try {
      const fields = new FormData(form);
      const file = fields.get('avatarFile');
      const avatarUrl = file?.size ? await imageToAvatar(file) : (player.avatar || '');
      const stats = { ...(player.stats || {}) };
      for (const [key] of PLAYER_STATS) stats[key] = Number(fields.get(`stat-${key}`));
      if (isGoalkeeper(positionInput.value)) for (const [key] of GOALKEEPER_STATS) stats[key] = Number(fields.get(`stat-${key}`));
      const name = String(fields.get('name') || '').trim();
      if (!name) throw new Error('Vui lòng nhập tên cầu thủ.');
      const updated = { ...player, id: player.id || id(), name, age: Number(fields.get('age')) || '', position: positionInput.value.trim(), avatar: avatarUrl, stats };
      if (player.id) data.players = data.players.map(item => item.id === player.id ? updated : item);
      else data.players.push(updated);
      close(); save();
    } catch (error) { form.querySelector('#player-error').textContent = error.message; button.disabled = false; }
  };
};

const originalMatchesView = matchesView;
matchesView = function () {
  const now = Date.now();
  const next = data.matches
    .filter(match => Number.isFinite(new Date(match.date).getTime()) && new Date(match.date).getTime() >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];
  const feature = next
    ? `<section class="next-match"><div><span class="next-label">TRẬN ĐẤU TIẾP THEO</span><h2>${esc(next.format || 'Trận giao hữu')}</h2><p class="next-time">${new Date(next.date).toLocaleString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p><p>${esc(next.location || 'Địa điểm sẽ cập nhật')}</p><div class="next-actions"><span>${next.participants.length} cầu thủ tham gia</span>${next.map ? `<a href="${esc(next.map)}" target="_blank" rel="noreferrer">Xem bản đồ ↗</a>` : ''}</div></div><div class="next-visual" aria-hidden="true">⚽</div></section>`
    : `<section class="next-match"><div><span class="next-label">TRẬN ĐẤU TIẾP THEO</span><h2>Chưa có trận sắp diễn ra</h2><p>Tạo lịch đấu và chọn các cầu thủ tham gia.</p></div><div class="next-visual" aria-hidden="true">⚽</div></section>`;
  return feature + originalMatchesView();
};

connectFirebase(); render();
