window.showToast = function(msg, type = 'info') {
const container = document.getElementById('toastContainer');
if (!container) return;
const el = document.createElement('div');
el.className = `toast-msg ${type}`;
const icon = type === 'success' ? '✅' : (type === 'error' ? '❌' : (type === 'warn' ? '⚠️' : 'ℹ️'));
el.innerHTML = `<span>${icon}</span><span>${forceEnglishNumbers(msg)}</span>`;
container.appendChild(el);
setTimeout(() => {
el.style.opacity = '0';
el.style.transform = 'translateY(-10px)';
el.style.transition = 'all 0.25s ease';
setTimeout(() => el.remove(), 260);
}, 3200);
};
const dropFraction = n => Math.trunc(Number(Number(n).toFixed(6))) || 0;
(function(){
  const original = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function(locale, options){ return original.call(dropFraction(this), locale, options); };
})();
function forceEnglishNumbers(text) {
if (text === null || text === undefined) return '';
return text.toString()
.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
}
function normalizeDomTextNumbers(root = document.body) {
if (!root) return;
const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
let node;
while ((node = walker.nextNode())) {
const parentTag = node.parentElement ? node.parentElement.tagName : '';
if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'INPUT' || parentTag === 'TEXTAREA') continue;
if (/[٠-٩۰-۹]/.test(node.nodeValue)) {
node.nodeValue = forceEnglishNumbers(node.nodeValue);
}
}
}
document.addEventListener('input', function(e) {
const el = e.target;
if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
if (['date','month','time','checkbox','radio','file'].includes(el.type)) return;
if (/[٠-٩۰-۹]/.test(el.value)) {
const start = el.selectionStart;
const end = el.selectionEnd;
const converted = forceEnglishNumbers(el.value);
if (el.value !== converted) {
el.value = converted;
try { if (start !== null && end !== null) el.setSelectionRange(start, end); } catch (_) {}
}
}
}, true);
const SAVED_SESSION_KEY = 'sagwo_saved_session_v1';
const DEFAULT_PERMISSIONS = {
  enableDiesel: false,
  freeTank: false
};
function getSystemPermissions() {
const cfg = DB.get('sys_config', {}) || {};
const p = cfg.permissions || {};
return { enableDiesel: p.enableDiesel !== undefined ? Boolean(p.enableDiesel) : false, freeTank: p.freeTank !== undefined ? Boolean(p.freeTank) : false };
}
function isDieselEnabled() {
return getSystemPermissions().enableDiesel;
}
function applyDieselVisibilityState() {
const enabled = isDieselEnabled();
if (enabled) {
document.body.classList.remove('hide-diesel');
} else {
document.body.classList.add('hide-diesel');
const payKind = document.getElementById('payKind');
if (payKind && payKind.value === 'diesel') {
payKind.value = 'money';
if (typeof togglePaymentTypeFields === 'function') togglePaymentTypeFields();
}
}
const irrGrid = document.getElementById('irrSummaryGrid');
if (irrGrid) {
irrGrid.style.gridTemplateColumns = enabled ? '1fr 1fr 1fr' : '1fr 1fr';
}
const payGrid = document.getElementById('payFieldsGrid');
if (payGrid) {
payGrid.style.gridTemplateColumns = enabled ? '1fr 1fr' : '1fr';
}
}
function getAdminCredentials() {
const cfg = DB.get('sys_config', {}) || {};
return { phone: normalizePhone(cfg.projectPhone || ''), password: forceEnglishNumbers(cfg.appPassword || ''), name: cfg.ownerName || 'مدير المشروع', role: 'manager' };
}
function isAppPasswordEnabled() { return Boolean((DB.get('sys_config', {}) || {}).appPasswordEnabled); }
function verifySensitiveAction(actionName) {
  if (!isAppPasswordEnabled()) return true;
  const cfg = DB.get('sys_config', {}) || {};
  const entered = forceEnglishNumbers(prompt('🔐 لتأكيد '+actionName+'، أدخل كلمة مرور البرنامج:') || '').trim();
  if (!entered) return false;
  if (entered !== forceEnglishNumbers(cfg.appPassword || '').trim()) {
    alert('كلمة المرور غير صحيحة. تم إلغاء العملية.');
    return false;
  }
  return true;
}
window.recoverAppPassword = function() {
const cfg = DB.get('sys_config', {}) || {};
const phone = normalizePhone(cfg.projectPhone || '');
if (!cfg.appPasswordEnabled || !phone) return alert('لا يمكن الاسترجاع حالياً.');
const code = forceEnglishNumbers(prompt('أدخل رمز الاسترجاع:') || '').trim();
if (!code) return;
if (code !== phone.split('').reverse().join('')) return alert('رمز الاسترجاع غير صحيح.');
const pass = forceEnglishNumbers(prompt('أدخل كلمة مرور جديدة (4 أرقام على الأقل):') || '').replace(/[^0-9]/g, '');
if (pass.length < 4) return alert('لم تتغير كلمة المرور.');
cfg.appPassword = pass;
DB.set('sys_config', cfg);
alert('تم تغيير كلمة المرور.');
};
function verifySensitiveAction(actionName, passwordOnly) {
if (!isAppPasswordEnabled()) return Promise.resolve(true);
const cfg = DB.get('sys_config', {}) || {};
const modal = document.getElementById('authModal'), inp = document.getElementById('authPass'), bio = document.getElementById('authBio');
document.getElementById('authTitle').textContent = 'لتأكيد ' + actionName;
inp.value = '';
bio.style.display = !passwordOnly && cfg.biometricEnabled && cfg.biometricCredentialId && biometricSupported() ? 'flex' : 'none';
modal.classList.add('active');
return new Promise(resolve => {
let done = false;
const finish = ok => { if (done) return; done = true; watch.disconnect(); modal.classList.remove('active'); inp.value = ''; resolve(ok); };
const watch = new MutationObserver(() => { if (!modal.classList.contains('active')) finish(false); });
watch.observe(modal, { attributes: true, attributeFilter: ['class'] });
document.getElementById('authOk').onclick = () => {
if (forceEnglishNumbers(inp.value).trim() === String(cfg.appPassword || '')) finish(true);
else { inp.value = ''; showToast('كلمة المرور غير صحيحة', 'error'); }
};
document.getElementById('authNo').onclick = () => finish(false);
bio.onclick = async () => {
try {
const a = await navigator.credentials.get({publicKey:{challenge:randomChallenge(), allowCredentials:[{type:'public-key', id:fromBase64Url(cfg.biometricCredentialId)}], userVerification:'required', timeout:60000}});
if (a) finish(true);
} catch (e) { showToast('تعذر التحقق بالبصمة', 'error'); }
};
});
}
let currentSession = null;
let selectedIrrActionId = null;
function isValidYemenPhone(phoneStr) {
const p = normalizePhone(phoneStr);
return /^7\d{8}$/.test(p); }
function isDuplicatePhone(phoneStr, excludeClientId = null, excludePartnerId = null) {
const targetPhone = normalizePhone(phoneStr);
if (!targetPhone) return false;
const clients = DB.get('clients', []);
const partners = DB.get('partners', []);
const dupInClients = clients.some(c => {
if (excludeClientId !== null && String(c.id) === String(excludeClientId)) return false;
return normalizePhone(c.phone) === targetPhone;
});
if (dupInClients) return true;
const dupInPartners = partners.some(p => {
if (excludePartnerId !== null && String(p.id) === String(excludePartnerId)) return false;
return normalizePhone(p.phone) === targetPhone;
});
return dupInPartners;
}
function getCurrentMonthBounds() {
const now = new Date();
const year = now.getFullYear();
const monthIndex = now.getMonth();
const month = String(monthIndex + 1).padStart(2, '0');
const lastDay = new Date(year, monthIndex + 1, 0).getDate();
return { start: `${year}-${month}-01`, end: `${year}-${month}-${String(lastDay).padStart(2, '0')}`, monthStr: `${year}-${month}` };
}
function getTodayIsoStr() {
const now = new Date();
return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function getCurrentYearBounds() {
const year = new Date().getFullYear();
return { start: `${year}-01-01`, end: `${year}-12-31` };
}
function normalizePhone(p) { return forceEnglishNumbers((p || '').toString().trim()).replace(/\s+/g, ''); }
function getSavedSession() { try { const raw = localStorage.getItem(SAVED_SESSION_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
function saveSessionLocal(sessionObj) { localStorage.setItem(SAVED_SESSION_KEY, JSON.stringify(sessionObj)); currentSession = sessionObj; }
function clearSavedSession() { localStorage.removeItem(SAVED_SESSION_KEY); currentSession = null; }
function getUnifiedEntitiesList() {
const clients = DB.get('clients', []);
const partners = DB.get('partners', []);
const list = clients.map(c => ({
id: String(c.id), name: c.name, phone: c.phone || '', source: 'client', clientId: String(c.id),
partnerId: (partners.find(p => p.name.trim().toLowerCase() === c.name.trim().toLowerCase())?.id ?? null)
}));
partners.forEach(p => {
const matchedClient = clients.find(c => c.name.trim().toLowerCase() === p.name.trim().toLowerCase());
if (!matchedClient) {
list.push({ id: 'partner_' + String(p.id), name: p.name, phone: p.phone || '', source: 'partner', clientId: null, partnerId: String(p.id) });
}
});
return list;
}
function authenticateUser(rawPass) {
const pass = forceEnglishNumbers((rawPass || '').toString().trim()).replace(/[^0-9]/g, '');
const cfg = DB.get('sys_config', {}) || {};
if (!cfg.appPasswordEnabled) return { ok:true, session:{ role:'manager', name:cfg.ownerName || 'مدير المشروع', phone:cfg.projectPhone || '', password:'', loggedAt:Date.now() } };
if (pass && pass === forceEnglishNumbers(cfg.appPassword || '')) return { ok:true, session:{ role:'manager', name:cfg.ownerName || 'مدير المشروع', phone:cfg.projectPhone || '', password:pass, loggedAt:Date.now() } };
return { ok:false, message:'كلمة المرور غير صحيحة.' };
}
window.handleLoginSubmit = function(event) {
if (event) event.preventDefault();
const passInput = document.getElementById('loginPass');
const errBox = document.getElementById('loginErrorMsg');
const res = authenticateUser(passInput?.value || '');
if (!res.ok) { if (errBox) { errBox.textContent=res.message; errBox.style.display='block'; } return; }
if (errBox) errBox.style.display='none';
saveSessionLocal(res.session); applySessionView(true);
showToast(`مرحباً بك، ${res.session.name}`, 'success');
};
window.logoutUser = function() {
clearSavedSession();
document.getElementById('drw')?.classList.remove('active');
document.getElementById('drwOv')?.classList.remove('active');
const passInput = document.getElementById('loginPass');
if (passInput) passInput.value = '';
if (isAppPasswordEnabled()) showLoginScreen(); else { currentSession = {role:'manager',name:(DB.get('sys_config',{})||{}).ownerName||'مدير المشروع',loggedAt:Date.now()}; applySessionView(true); }
};
let biometricAutoPromptScheduled = false;
function showLoginScreen() {
const cfg = DB.get('sys_config', {});
const loginTitle = document.getElementById('loginProjTitle');
if (loginTitle) loginTitle.textContent = cfg.projectName || 'نظام إدارة التسقية والمشروع';
document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
document.getElementById('loginScreen')?.classList.add('active');
const topLeft = document.getElementById('topLeftIcons');
const settingsBtn = document.getElementById('settingsTopBtn');
const menuBtn = document.getElementById('menuBtn');
const floatBtn = document.getElementById('floatingIrrBtn');
if (topLeft) topLeft.style.visibility = 'hidden';
if (settingsBtn) settingsBtn.style.display = 'none';
const biometricReady = Boolean(cfg.appPasswordEnabled && cfg.biometricEnabled && cfg.biometricCredentialId);
const bioBtn = document.getElementById('biometricLoginBtn');
if (bioBtn) bioBtn.style.display = biometricReady ? 'block' : 'none';
if (menuBtn) menuBtn.style.visibility = 'hidden';
if (floatBtn) floatBtn.style.display = 'none';
normalizeDomTextNumbers();
if (biometricReady && !biometricAutoPromptScheduled) {
  biometricAutoPromptScheduled = true;
  const hint = document.getElementById('biometricAutoHint');
  if (hint) { hint.textContent = 'جارٍ فتح نافذة التحقق بالبصمة…'; hint.style.display = 'block'; }
  setTimeout(() => { if (document.getElementById('loginScreen')?.classList.contains('active')) loginWithBiometric(true); }, 450);
}
}
function applySessionView(pushHistory = true) {
if (!currentSession) { showLoginScreen(); return; }
applyDieselVisibilityState();
const topLeft = document.getElementById('topLeftIcons');
const settingsBtn = document.getElementById('settingsTopBtn');
const homeBtn = document.getElementById('homeTopBtn');
const menuBtn = document.getElementById('menuBtn');
const floatBtn = document.getElementById('floatingIrrBtn');
const roleLabel = document.getElementById('dUserRole');
const mgrMenu = document.getElementById('managerDrawerMenu');
if (currentSession.role === 'manager') {
if (topLeft) topLeft.style.visibility = 'visible';
if (settingsBtn) settingsBtn.style.display = 'flex';
if (homeBtn) homeBtn.style.display = 'flex';
if (menuBtn) menuBtn.style.visibility = 'visible';
if (floatBtn) floatBtn.style.display = 'flex';
if (mgrMenu) mgrMenu.style.display = 'flex';
if (roleLabel) roleLabel.textContent = `المدير: ${currentSession.name}`;
updateDashboardKPIs();
goSch('addClientScreen', pushHistory);
  }
normalizeDomTextNumbers();
}
const SAFE_CHARS = {'<':'‹','>':'›','"':'”',"'":'’','`':'’','\\':'/'};
const cleanText = v => String(v).replace(/[<>"'`\\]/g, c => SAFE_CHARS[c]);
function cleanValue(k, v) {
if (typeof v !== 'string') return v;
if (/^(id|clientId|partnerId)$/.test(k)) return /^(partner_)?\d+(\.\d+)?$/.test(v) ? v : '0';
return cleanText(v);
}
const DB = {
get: (k, d) => {
try {
const raw = localStorage.getItem(k);
if (raw === null || raw === undefined) return d;
return JSON.parse(raw, cleanValue);
} catch (e) { return d; }
},
set: (k, v) => {
localStorage.setItem(k, JSON.stringify(v, cleanValue));
}
};
let mTarget = '';
let lastSavedInvoiceText = '';
let currentInvoiceData = { phone: '', invoiceText: '' };
let lastSavedPaymentText = '';
let currentPaymentData = { phone: '', text: '' };
window.enforceNumericOnly = function(input) {
if (!input) return;
let cleaned = forceEnglishNumbers(input.value).replace(/[^0-9]/g, '');
if (input.value !== cleaned) input.value = cleaned;
};
function fmtDate(dStr) {
if(!dStr) return '';
let p = dStr.split('-');
if(p.length === 3) {
if(p[0].length === 4) return forceEnglishNumbers(`${p[2]}-${p[1]}-${p[0]}`);
return forceEnglishNumbers(`${p[0]}-${p[1]}-${p[2]}`);
}
return forceEnglishNumbers(dStr);
}
function fmtHrs(h) {
if(isNaN(h) || h <= 0) return "00:00";
let tm = Math.round(h * 60);
return forceEnglishNumbers(String(Math.floor(tm / 60)).padStart(2, '0') + ':' + String(tm % 60).padStart(2, '0'));
}
function fmt12(t) {
if(!t) return '';
let p = t.split(':');
if(p.length < 2) return forceEnglishNumbers(t);
let h = parseInt(p[0], 10), m = p[1], am = h >= 12 ? 'م' : 'ص';
h = h % 12; h = h ? h : 12;
return forceEnglishNumbers(`${h}:${m} ${am}`);
}
function shrtNam(n) {
if(!n) return '';
let w = n.trim().split(/\s+/);
return w.length > 3 ? w.slice(0, 3).join(' ') + '...' : n;
}
function roundCost(val) { return dropFraction(val); }
function roundDiesel(val) {
let integerPart = Math.floor(val);
let fracPercentage = (val % 1) * 100;
let roundedFrac = 0;
if (fracPercentage >= 15 && fracPercentage < 35) roundedFrac = 0.25;
else if (fracPercentage >= 35 && fracPercentage < 65) roundedFrac = 0.50;
else if (fracPercentage >= 65 && fracPercentage < 80) roundedFrac = 0.75;
else if (fracPercentage >= 80) { integerPart += 1; roundedFrac = 0; }
return integerPart + roundedFrac;
}
function getClientPrevMoneySigned(clientObj) {
if (!clientObj) return 0;
const val = Math.abs(parseFloat(clientObj.prevMoney) || 0);
if (val === 0) return 0;
return clientObj.prevMoneyDir === 'for' ? -val : val;
}
function getClientPrevDieselSigned(clientObj) {
if (!clientObj) return 0;
const val = Math.abs(parseFloat(clientObj.prevDiesel) || 0);
if (val === 0) return 0;
return clientObj.prevDieselDir === 'for' ? val : -val;
}
function getPartnerPrevSource(partnerObj, matchedClient = null) {
if (!partnerObj && !matchedClient) return null;
const pHasMoney = partnerObj && parseFloat(partnerObj.prevMoney) > 0;
const pHasDiesel = partnerObj && parseFloat(partnerObj.prevDiesel) > 0;
if (pHasMoney || pHasDiesel) return partnerObj;
if (matchedClient && (parseFloat(matchedClient.prevMoney) > 0 || parseFloat(matchedClient.prevDiesel) > 0)) return matchedClient;
return partnerObj || matchedClient;
}
function updateDashboardKPIs() {
const mode = document.querySelector('#dashModes button.on')?.dataset.m || 'day';
const d = new Date(), two = n => String(n).padStart(2,'0');
const y = d.getFullYear(), m = two(d.getMonth() + 1), today = `${y}-${m}-${two(d.getDate())}`;
const bounds = getCurrentMonthBounds();
const [from, to] = {day:[today, today], month:[bounds.start, bounds.end], year:[`${y}-01-01`, `${y}-12-31`]}[mode];
const title = {
  day: `ملخص اليوم الحالي ${d.toLocaleDateString('ar', {weekday:'long'})} ${y}/${m}/${two(d.getDate())}`,
  month: `ملخص الشهر الحالي ${y}/${m}`,
  year: `ملخص العام الحالي ${y}`
}[mode];
const cfg = DB.get('sys_config', {}) || {};
const rate = (parseFloat(cfg.hourPrice) || 0) - (parseFloat(cfg.laborRate) || 0);
const st = calcPrtSt({id:0, name:'', sharePercent:0}, null, from, to);
const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
set('dashTitle', '📊 ' + title);
set('dashKpiHours', fmtHrs(st.totalPumpHours));
set('dashRate', `القيمة من ${rate.toLocaleString('en-US')} ر.ي`);
const money = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = `${v.toLocaleString('en-US')}<small>ر.ي</small>`; };
money('dashKpiIncome', st.totPrj - st.totalLaborCost);
money('dashKpiNet', st.totExp);
}
window.onload = () => {
setTimeout(() => {
const last = Number(localStorage.getItem('last_backup')) || 0;
if (DB.get('clients', []).length && Date.now() - last > 2 * 86400000) showToast('لم تأخذ نسخة احتياطية منذ يومين. صدّرها من الإعدادات', 'warn');
}, 2500);
if(!localStorage.getItem('sys_config')) {
DB.set('sys_config', {
hourPrice:3000, laborRate:0, appPasswordEnabled:false,
projectName:'مياه السهلة', ownerName:'', projectPhone:'',
permissions: DEFAULT_PERMISSIONS
}, false);
}
loadCfg();
normalizeDomTextNumbers();
window.addEventListener('popstate', function(event) {
let activeModal = document.querySelector('.modal.active, #irrSuccessModal.active, #paySuccessModal.active, #cModal.active, #irrActionModal.active');
if (activeModal) { activeModal.classList.remove('active'); history.pushState(null, "", window.location.href); return; }
if (!currentSession) { showLoginScreen(); return; }
if (event.state && event.state.screenId) goSch(event.state.screenId, false);
else goSch('addClientScreen', false);
});
const bounds = getCurrentMonthBounds();
let todayIso = getTodayIsoStr();
if(document.getElementById('expDat')) document.getElementById('expDat').value = todayIso;
if(document.getElementById('irrDat')) document.getElementById('irrDat').value = todayIso;
if(document.getElementById('payDat')) document.getElementById('payDat').value = todayIso;
if(document.getElementById('repStDat')) document.getElementById('repStDat').value = bounds.start;
if(document.getElementById('repEnDat')) document.getElementById('repEnDat').value = bounds.end;
rndClnt(); rndIrr(); rndRec(); rndExp(); rndPay(); updateDashboardKPIs();
normalizeDomTextNumbers();
if (!isAppPasswordEnabled()) {
currentSession = { role:'manager', name:(DB.get('sys_config',{})||{}).ownerName || 'مدير المشروع', phone:(DB.get('sys_config',{})||{}).projectPhone || '', loggedAt:Date.now() };
history.replaceState({ screenId:'addClientScreen' }, "", window.location.href);
applySessionView(false);
return;
}
clearSavedSession();
history.replaceState({ screenId:'loginScreen' }, "", "#loginScreen");
showLoginScreen();
};
function loadCfg() {
let cfg = DB.get('sys_config');
if (!cfg) {
cfg = {hourPrice: 3000, laborRate: 0, projectName: 'مياة السهلة', ownerName:'', projectPhone:'', appPasswordEnabled:false, permissions: DEFAULT_PERMISSIONS};
DB.set('sys_config', cfg, false);
}
if(document.getElementById('hdrTtl')) document.getElementById('hdrTtl').innerText = cfg.projectName || '';
if(document.getElementById('dProj')) document.getElementById('dProj').innerText = cfg.projectName || '';
if(document.getElementById('dOwn')) document.getElementById('dOwn').innerText = cfg.ownerName ? 'إشراف: ' + cfg.ownerName : '';
if(document.getElementById('loginProjTitle')) document.getElementById('loginProjTitle').innerText = cfg.projectName || 'نظام إدارة التسقية والمشروع';
if(document.getElementById('cfgPrj')) {
document.getElementById('cfgPrj').value = cfg.projectName || '';
document.getElementById('cfgOwn').value = cfg.ownerName || '';
document.getElementById('cfgPho').value = cfg.projectPhone || '';
document.getElementById('cfgPrc').value = cfg.hourPrice || '';
if(document.getElementById('cfgLab')) document.getElementById('cfgLab').value = cfg.laborRate ?? '';
const perms = getSystemPermissions();
const dslToggle = document.getElementById('cfgEnableDiesel');
if (dslToggle) dslToggle.checked = perms.enableDiesel;
const tankToggle = document.getElementById('cfgFreeTank');
if (tankToggle) tankToggle.checked = perms.freeTank;
const gapToggle = document.getElementById('cfgShowGaps');
if (gapToggle) gapToggle.checked = Boolean(cfg.showGaps);
const bioToggle = document.getElementById('cfgEnableBiometric');
if (bioToggle) bioToggle.checked = Boolean(cfg.biometricEnabled && cfg.biometricCredentialId);
pwEditing = false; refreshPasswordUI();
}
applyDieselVisibilityState();
}
window.togDrw = function() {
if (!currentSession) return;
document.getElementById('drwOv').classList.toggle('active');
document.getElementById('drw').classList.toggle('active');
};
window.goSch = function(id, pushHistory = true) {
if(id === 'paymentsScreen') id = 'addClientScreen';
if (!currentSession && id !== 'loginScreen') { showLoginScreen(); return; }
document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
let targetScreen = document.getElementById(id);
if(targetScreen) targetScreen.classList.add('active');
document.getElementById('drw').classList.remove('active');
document.getElementById('drwOv').classList.remove('active');
if (pushHistory) history.pushState({ screenId: id }, "", "#" + id);
if(id === 'homeScreen') updateDashboardKPIs();
if(id === 'partnersScreen') {
}
if(id === 'addClientScreen') {
rndClnt();
}
if(id === 'paymentsScreen') {
popPaySel(); rndPay();
if(!document.getElementById('payDat').value) document.getElementById('payDat').value = getTodayIsoStr();
}
if(id === 'expensesScreen') rndExp();
normalizeDomTextNumbers(targetScreen || document.body);
window.scrollTo({ top: 0, behavior: 'smooth' });
};
window.opnMod = function(t) {
mTarget = t; document.getElementById('mSrch').value = '';
document.getElementById('cModal').classList.add('active'); fltrMod();
};
window.clsMod = function(e) {
if(e.target.id === 'cModal') document.getElementById('cModal').classList.remove('active');
};
window.fltrMod = function() {
let q = document.getElementById('mSrch').value.trim().toLowerCase(), entities = getUnifiedEntitiesList(), cnt = document.getElementById('mList'), h = '';
let fl = entities.filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)));
if(mTarget === 'report') h += `<label class="r-item"><span>جميع العملاء</span><input type="radio" name="mRad" value="all" onchange="slcMod('all', 'جميع العملاء')"></label>`;
h += fl.map(c => {
const tag = c.source === 'partner' ? ' <small style="color:#0284c7;font-size:11px;">(شريك)</small>' : '';
const safeName = c.name.replace(/'/g, "\\'");
return `<label class="r-item"><span>${c.name}${tag}</span><input type="radio" name="mRad" value="${c.id}" onchange="slcMod('${c.id}', '${safeName}')"></label>`;
}).join('');
cnt.innerHTML = h || '<div style="text-align:center;padding:10px;">لا يوجد مطابق</div>';
normalizeDomTextNumbers(cnt);
};
window.slcMod = function(id, nam) {
document.getElementById('cModal').classList.remove('active');
if(mTarget === 'irrigation') { document.getElementById('irrClntId').value = id; document.getElementById('irrDsp').innerText = nam; calcIrr(); }
else if(mTarget === 'payment') {
if (String(id).startsWith('partner_')) {
const rawPid = String(id).replace('partner_', '');
document.querySelector('input[name="pTrg"][value="partner"]').checked = true;
document.getElementById('payPrtId').value = rawPid;
document.getElementById('payClntId').value = '';
document.getElementById('payClntDsp').innerText = nam;
document.getElementById('pSum').style.display = 'none';
} else {
document.querySelector('input[name="pTrg"][value="client"]').checked = true;
document.getElementById('payClntId').value = id;
document.getElementById('payPrtId').value = '';
document.getElementById('payClntDsp').innerText = nam;
upSum(id);
}
}
};
function inUpto(upto, date, irr, pay) {
if (!upto) return true;
if ((date || '') !== upto.date) return (date || '') < upto.date;
const item = irr || pay;
if (!item) return true;
return Number(item.id) <= Number(upto.id);
}
function getAcc(id, upto) {
const idStr = String(id);
const clients = DB.get('clients', []), partners = DB.get('partners', []);
const same = (a, b) => a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
let client = clients.find(c => String(c.id) === idStr);
let partner = idStr.startsWith('partner_') ? partners.find(p => 'partner_' + p.id === idStr) : (client && partners.find(p => same(p, client)));
if (!client && partner) client = clients.find(c => same(c, partner));
const keys = [idStr];
if (client) keys.push(String(client.id));
if (partner) keys.push('partner_' + partner.id);
const clObj = client || partner;
let prevMoneySigned = getClientPrevMoneySigned(clObj);
let prevDieselSigned = getClientPrevDieselSigned(clObj);
let ir = DB.get('irrigations', []).filter(i => keys.includes(String(i.clientId)) && inUpto(upto, i.date, i));
let py = DB.get('payments', []).filter(p => keys.includes(String(p.clientId)) || (partner && String(p.partnerId) === String(partner.id))).filter(p => inUpto(upto, p.date, null, p));
let totDeb = 0, totCrd = 0, fSup = 0, fCon = 0;
ir.forEach(i => { totDeb += parseFloat(i.cost) || 0; fCon += parseFloat(i.diesel) || 0; });
py.forEach(p => {
let kind = p.paymentKind || (p.fuel > 0 && p.amount > 0 ? 'both' : (p.fuel > 0 ? 'diesel' : 'money'));
if (kind === 'money' || kind === 'both') {
if (p.type === 'deposit') totCrd += parseFloat(p.amount) || 0;
else if (p.type === 'withdraw') totDeb += parseFloat(p.amount) || 0;
}
if (kind === 'diesel' || kind === 'both') {
let fuelVal = parseFloat(p.fuel) || 0;
if (p.type === 'deposit') fSup += fuelVal;
else if (p.type === 'withdraw') fCon += fuelVal;
}
});
let netBalance = prevMoneySigned + (totDeb - totCrd);
const laterPay = !upto ? 0 : DB.get('payments', []).filter(p => (keys.includes(String(p.clientId)) || (partner && String(p.partnerId) === String(partner.id))) && p.date === upto.date && !inUpto(upto, p.date, null, p) && p.paymentKind !== 'diesel').reduce((t, p) => t + (p.type === 'withdraw' ? 1 : -1) * (parseFloat(p.amount) || 0), 0);
if (partner) netBalance = client && window.ledgerBalance ? window.ledgerBalance(client.id, upto) : -calcPrtSt(partner, null, upto ? '1900-01-01' : null, upto ? upto.date : null).rem - (upto ? DB.get('irrigations', []).filter(i => keys.includes(String(i.clientId)) && i.date === upto.date && !inUpto(upto, i.date, i)).reduce((t, i) => t + (parseFloat(i.cost) || 0), 0) : 0) - laterPay;
return {netBalance, netDiesel: prevDieselSigned + (fSup - fCon)};
}
function upSum(id) {
let box = document.getElementById('pSum'), txt = document.getElementById('pSumTxt');
if(!id) { box.style.display = 'none'; return; }
let acc = getAcc(id); box.style.display = 'block';
txt.innerHTML = acc.netBalance > 0 ? `<span style="color:var(--danger)">فلوس عليه: ${acc.netBalance.toLocaleString()}</span>` : (acc.netBalance < 0 ? `<span style="color:var(--succ)">فلوس له: ${Math.abs(acc.netBalance).toLocaleString()}</span>` : `<span style="color:var(--info)">متزن</span>`);
normalizeDomTextNumbers(txt);
}
function getTotPct(exc) {
let pr = DB.get('partners', []), t = 0;
pr.forEach(p => { if(!exc || p.id != exc) t += parseFloat(p.sharePercent) || 0; });
return t;
}
window.svExp = function() {
let id = document.getElementById('expId').value, name = document.getElementById('expNam').value.trim(), amount = parseFloat(forceEnglishNumbers(document.getElementById('expAmt').value)) || 0, date = document.getElementById('expDat').value;
if(!name || amount <= 0) return showToast('أدخل البيان والمبلغ بشكل صحيح', 'error');
let ex = DB.get('expenses', []);
if(id) ex = ex.map(x => x.id == id ? {id:parseFloat(id), name, amount, date} : x);
else ex.push({id:Date.now(), name, amount, date});
DB.set('expenses', ex); rstExp(); rndExp(); if (typeof rndClnt === 'function') rndClnt(); updateDashboardKPIs(); showToast('تم الحفظ بنجاح', 'success');
};
window.rstExp = function() {
document.getElementById('expId').value = ''; document.getElementById('expNam').value = ''; document.getElementById('expAmt').value = '';
document.getElementById('expDat').value = getTodayIsoStr();
};
window.edtExp = function(id) {
let x = DB.get('expenses', []).find(i => i.id == id);
if(x) {
document.getElementById('expId').value = x.id; document.getElementById('expNam').value = x.name;
document.getElementById('expAmt').value = x.amount; document.getElementById('expDat').value = x.date || getTodayIsoStr();
window.scrollTo({ top: 0, behavior: 'smooth' });
}
};
window.delExp = function(id) {
if(confirm('هل تريد حذف هذا البند؟')) { DB.set('expenses', DB.get('expenses', []).filter(x => x.id != id)); rndExp(); updateDashboardKPIs(); showToast('تم الحذف', 'warn'); }
};
function expList() {
const from = document.getElementById('exF'), to = document.getElementById('exT');
if(!from.value || !to.value) { const m = getCurrentMonthBounds(); from.value = m.start; to.value = m.end; }
const q = document.getElementById('srchExp').value.trim().toLowerCase();
return DB.get('expenses', []).filter(x => (x.date || '') >= from.value && (x.date || '') <= to.value && (!q || x.name.toLowerCase().includes(q) || (x.date || '').includes(q)))
  .sort((a,b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id);
}
function rndExp() {
const c = document.getElementById('expCnt'); if(!c) return;
const ex = expList(), esc = t => String(t).replace(/[&<>]/g, v => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[v]));
c.innerHTML = ex.map(x => `<div class="exp-row" data-id="${x.id}"><span>${(x.date || '').split('-').reverse().join('-')}</span><b>${(parseFloat(x.amount) || 0).toLocaleString('en-US')}</b><span class="exp-nm">${esc(x.name)}</span></div>`).join('') || '<p style="text-align:center;color:var(--muted);">لا يوجد خرج في هذه الفترة</p>';
document.getElementById('expTot').textContent = 'مبلغ الخرج: ' + ex.reduce((t,x) => t + (parseFloat(x.amount) || 0), 0).toLocaleString('en-US') + ' ر.ي';
}
(function () {
const inp = document.getElementById('clntNam'), box = document.getElementById('clntSug');
let picked = false;
const norm = t => String(t || '').trim().toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ');
const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
const hide = () => { box.hidden = true; };
function pick(c, partner) {
hide();
rstClnt();
picked = true;
if (c) edtClnt(c.id);
else {
inp.value = partner.name;
set('clntPhn', partner.phone || '');
if (partner.dieselRate) set('clntDsl', partner.dieselRate);
set('clntPrevMoney', partner.prevMoney || '');
set('clntPrevMoneyDir', partner.prevMoneyDir || 'against');
set('clntPrevDiesel', partner.prevDiesel || '');
set('clntPrevDieselDir', partner.prevDieselDir || 'against');
}
if (partner) {
set('clntTyp', 'partner');
set('clntPct', partner.sharePercent || '');
togClntTyp();
}
}
function show() {
const q = norm(inp.value);
box.textContent = '';
if (!q) return hide();
const partners = DB.get('partners', []), clients = DB.get('clients', []);
const names = new Set(clients.map(c => norm(c.name)));
const found = clients.map(c => ({ c, p: partners.find(p => norm(p.name) === norm(c.name)) }))
.concat(partners.filter(p => !names.has(norm(p.name))).map(p => ({ c: null, p })))
.filter(x => norm((x.c || x.p).name).includes(q));
found.forEach(({ c, p }) => {
const b = document.createElement('button'), n = document.createElement('span'), tag = document.createElement('small');
b.type = 'button';
n.textContent = (c || p).name;
tag.textContent = p ? 'شريك مضاف' : 'رعوي مضاف';
b.append(n, tag);
b.addEventListener('mousedown', e => e.preventDefault());
b.addEventListener('click', () => pick(c, p));
box.appendChild(b);
});
box.hidden = !found.length;
}
inp.addEventListener('input', () => {
if (picked && !inp.value.trim()) { picked = false; rstClnt(); }
show();
});
inp.addEventListener('focus', show);
inp.addEventListener('blur', () => setTimeout(hide, 200));
})();
function calcPrtSt(p, mF, sD, eD) {
let ir = DB.get('irrigations', []), cl = DB.get('clients', []), py = DB.get('payments', []), ex = DB.get('expenses', []);
let cfg = DB.get('sys_config', {});
let laborRate = parseFloat(cfg.laborRate) || 0;
let matchedClient = cl.find(c => c.name.toLowerCase() === p.name.toLowerCase());
let prevSource = getPartnerPrevSource(p, matchedClient);
let partnerEntityId = 'partner_' + String(p.id);
let clientIrr = ir.filter(i => String(i.clientId) === partnerEntityId || (matchedClient && String(i.clientId) === String(matchedClient.id)));
let partnerPayments = py.filter(x => String(x.partnerId) === String(p.id) || String(x.clientId) === partnerEntityId || (matchedClient && String(x.clientId) === String(matchedClient.id)));
if(mF) {
clientIrr = clientIrr.filter(i => i.date && i.date.includes(mF));
partnerPayments = partnerPayments.filter(x => x.date && x.date.includes(mF));
ex = ex.filter(x => x.date && x.date.includes(mF));
ir = ir.filter(i => i.date && i.date.includes(mF));
}
if(sD && eD) {
clientIrr = clientIrr.filter(i => i.date >= sD && i.date <= eD);
partnerPayments = partnerPayments.filter(x => x.date >= sD && x.date <= eD);
ex = ex.filter(x => x.date >= sD && x.date <= eD);
ir = ir.filter(i => i.date >= sD && i.date <= eD);
}
let totalClientHours = 0;
clientIrr.forEach(i => totalClientHours += parseFloat(i.hoursDecimal || 0));
let totPrj = 0, totalPumpHours = 0;
ir.forEach(i => { totPrj += parseFloat(i.cost) || 0; totalPumpHours += parseFloat(i.hoursDecimal || 0); });
let totExp = 0; ex.forEach(x => totExp += parseFloat(x.amount) || 0);
let totalLaborCost = dropFraction(totalPumpHours * laborRate);
let netProjectIncome = dropFraction(totPrj - totExp - totalLaborCost);
let totSh = dropFraction(netProjectIncome * (p.sharePercent / 100));
let clientIrrCost = 0;
clientIrr.forEach(i => clientIrrCost += parseFloat(i.cost) || 0);
let partnerWithdrawals = 0, partnerDeposits = 0;
partnerPayments.forEach(x => {
let kind = x.paymentKind || (x.fuel > 0 && x.amount > 0 ? 'both' : (x.fuel > 0 ? 'diesel' : 'money'));
if (kind === 'money' || kind === 'both') {
if(x.type === 'withdraw') partnerWithdrawals += parseFloat(x.amount) || 0;
else if(x.type === 'deposit') partnerDeposits += parseFloat(x.amount) || 0;
}
});
let prevMoneySigned = getClientPrevMoneySigned(prevSource);
let totalDeductionsAndWithdrawals = clientIrrCost + partnerWithdrawals;
let rem = totSh - totalDeductionsAndWithdrawals + partnerDeposits - prevMoneySigned;
return {totPrj, totExp, totalLaborCost, netProjectIncome, totSh, clientIrrCost, partnerWithdrawals, partnerDeposits, totalDeductionsAndWithdrawals, rem, totalClientHours, totalPumpHours, payments: partnerPayments, prevSource};
}
window.togClntTyp = function() {
let t = document.getElementById('clntTyp').value;
document.getElementById('clntGrp').style.display = t === 'partner' ? 'block' : 'none';
};
window.svClnt = function() {
let id = document.getElementById('clntId').value, typ = document.getElementById('clntTyp').value,
name = document.getElementById('clntNam').value.trim(), phone = normalizePhone(document.getElementById('clntPhn').value),
dieselRate = parseFloat(forceEnglishNumbers(document.getElementById('clntDsl').value)) || 0,
pct = parseFloat(forceEnglishNumbers(document.getElementById('clntPct').value)) || 0;
let prevMoney = Math.abs(parseFloat(forceEnglishNumbers(document.getElementById('clntPrevMoney')?.value || '')) || 0);
let prevMoneyDir = document.getElementById('clntPrevMoneyDir')?.value || 'against';
let prevDiesel = Math.abs(parseFloat(forceEnglishNumbers(document.getElementById('clntPrevDiesel')?.value || '')) || 0);
let prevDieselDir = document.getElementById('clntPrevDieselDir')?.value || 'against';
if(!name) return showToast('أدخل الاسم', 'error');
if(phone && !isValidYemenPhone(phone)) return showToast('رقم الهاتف يجب أن يتكون من 9 أرقام ويبدأ بالرقم 7', 'error');
let cl = DB.get('clients', []), pr = DB.get('partners', []);
const oldClient = id ? cl.find(c => c.id == id) : null;
const oldNameLower = oldClient ? oldClient.name.trim().toLowerCase() : name.toLowerCase();
let matchedPartnerIdx = pr.findIndex(p => p.name.trim().toLowerCase() === oldNameLower || p.name.trim().toLowerCase() === name.toLowerCase());
let matchedPartnerId = matchedPartnerIdx !== -1 ? pr[matchedPartnerIdx].id : null;
if(cl.some(c => c.name.toLowerCase() === name.toLowerCase() && c.id != id)) return showToast('الاسم موجود مسبقاً!', 'error');
if(pr.some(p => p.name.toLowerCase() === name.toLowerCase() && String(p.id) !== String(matchedPartnerId))) return showToast('الاسم موجود مسبقاً في قائمة الشركاء!', 'error');
if(isDuplicatePhone(phone, id || null, matchedPartnerId)) return showToast('رقم الهاتف موجود مسبقاً!', 'error');
if(typ === 'partner') {
const oldPct = matchedPartnerIdx !== -1 ? parseFloat(pr[matchedPartnerIdx].sharePercent) || 0 : 0;
const othersTotal = getTotPct() - oldPct;
if(matchedPartnerIdx === -1 && othersTotal >= 100) return showToast('نسبة الشركاء مكتملة 100%', 'error');
if(pct > 0 && othersTotal + pct > 100) return showToast(`إجمالي النسبة سيتجاوز 100%. المتبقي المتاح: ${100 - othersTotal}%`, 'error');
}
const demote = id && typ === 'client' && matchedPartnerIdx !== -1;
if (demote && !confirm('تحويل الشريك إلى رعوي يلغي نسبته ونصيبه من الأرباح في كل الفترات. هل تريد المتابعة؟')) return;
const clientRecord = {
id: id ? parseFloat(id) : Date.now(), name, phone, dieselRate, prevMoney, prevMoneyDir, prevDiesel, prevDieselDir
};
if(id) cl = cl.map(c => c.id == id ? clientRecord : c);
else cl.push(clientRecord);
DB.set('clients', cl);
if (demote) {
const key = 'partner_' + matchedPartnerId, cidNew = String(clientRecord.id);
pr.splice(matchedPartnerIdx, 1);
DB.set('partners', pr);
DB.set('irrigations', DB.get('irrigations', []).map(i => String(i.clientId) === key ? { ...i, clientId: cidNew } : i));
DB.set('payments', DB.get('payments', []).map(p => String(p.clientId) === key || String(p.partnerId) === String(matchedPartnerId) ? { ...p, targetType: 'client', clientId: cidNew, partnerId: null, clientName: name, partnerName: '' } : p));
} else if (matchedPartnerIdx !== -1) {
pr[matchedPartnerIdx] = {
...pr[matchedPartnerIdx], name, phone, dieselRate,
sharePercent: (typ === 'partner' && pct > 0) ? pct : pr[matchedPartnerIdx].sharePercent,
prevMoney, prevMoneyDir, prevDiesel, prevDieselDir
};
DB.set('partners', pr);
} else if (typ === 'partner') {
pr.push({id:Date.now(), name, phone, dieselRate, sharePercent:pct, prevMoney, prevMoneyDir, prevDiesel, prevDieselDir});
DB.set('partners', pr);
}
if (id) {
const clientIdStr = String(clientRecord.id);
let ir = DB.get('irrigations', []), irChanged = false;
ir = ir.map(i => { if (String(i.clientId) === clientIdStr) { irChanged = true; return { ...i, clientName: name }; } return i; });
if (irChanged) DB.set('irrigations', ir);
let py = DB.get('payments', []), pyChanged = false;
py = py.map(p => { if (String(p.clientId) === clientIdStr) { pyChanged = true; return { ...p, clientName: name }; } return p; });
if (pyChanged) DB.set('payments', py);
}
rstClnt(); rndClnt(); if(typeof rndIrr === 'function') rndIrr(); if(typeof rndRec === 'function') rndRec(); if(typeof rndPay === 'function') rndPay(); if(typeof popPaySel === 'function') popPaySel();
showToast('تم حفظ البيانات بنجاح', 'success');
};
window.rstClnt = function() {
const cfg = DB.get('sys_config', {});
document.getElementById('clntId').value = ''; document.getElementById('clntTyp').value = 'client'; document.getElementById('clntNam').value = ''; document.getElementById('clntPhn').value = '';
document.getElementById('clntDsl').value = ''; document.getElementById('clntPct').value = ''; document.getElementById('clntGrp').style.display = 'none';
if(document.getElementById('clntPrevMoney')) document.getElementById('clntPrevMoney').value = '';
if(document.getElementById('clntPrevMoneyDir')) document.getElementById('clntPrevMoneyDir').value = 'against';
if(document.getElementById('clntPrevDiesel')) document.getElementById('clntPrevDiesel').value = '';
if(document.getElementById('clntPrevDieselDir')) document.getElementById('clntPrevDieselDir').value = 'against';
};
function rndClnt() {
let cl = DB.get('clients', []), q = document.getElementById('srchClnt')?.value.toLowerCase() || '', c = document.getElementById('clntCnt'); if(!c) return;
const partnerNames = new Set(DB.get('partners', []).map(p => p.name.trim().toLowerCase()));
cl = cl.filter(x => partnerNames.has(x.name.trim().toLowerCase()) || x.name.toLowerCase().includes(q) || (x.phone && x.phone.includes(q)));
c.innerHTML = cl.map(x => {
const partner = DB.get('partners', []).find(p => p.name.trim().toLowerCase() === x.name.trim().toLowerCase());
let bal = getAcc(x.id).netBalance;
const ops = DB.get('irrigations', []).filter(i => String(i.clientId) === String(x.id) || (partner && String(i.clientId) === 'partner_' + String(partner.id))).length;
const trend = bal > 0 ? 'down' : (bal < 0 ? 'up' : 'none');
const trendTxt = bal > 0 ? 'عليه' : (bal < 0 ? 'له' : 'متزن');
return `<div class="l-item clnt-card" data-id="${x.id}" role="button" tabindex="0" onclick="openLedger(${x.id})" onkeydown="if(event.key==='Enter')this.click()">
<button type="button" class="cl-add no-print" aria-label="سقو أو سداد" onclick="event.stopPropagation(); opnAddChoice(${x.id})"></button>
<strong class="cl-name"><span class="nm-short">${shrtNam(x.name)}</span><span class="nm-full">${x.name}</span>${partner ? ` <span class="cl-partner-tag" style="display:inline-block;color:#0284c7;font-size:11px;font-weight:800;margin-inline-start:4px;white-space:nowrap;">شريك (${parseFloat(partner.sharePercent)||0}%)</span>` : ''}</strong>
<span class="cl-count" title="عدد السقوات">${ops}</span>
<span class="cl-bal" dir="ltr">${bal.toLocaleString('en-US')}</span>
<span class="cl-tri ${trend}" role="img" aria-label="${trendTxt}"></span>
</div>`;
}).join('') || '<div style="text-align:center; color:#94a3b8; font-size:12px; padding:15px;">لا توجد نتائج مطابقة</div>';
normalizeDomTextNumbers(c);
}
window.edtClnt = function(id) {
let c = DB.get('clients', []).find(x => x.id == id);
if(c) {
document.getElementById('clntFormModal').classList.add('active');
document.getElementById('clntId').value = c.id; document.getElementById('clntNam').value = c.name; document.getElementById('clntPhn').value = c.phone || '';
document.getElementById('clntDsl').value = c.dieselRate || 0;
if(document.getElementById('clntPrevMoney')) document.getElementById('clntPrevMoney').value = c.prevMoney || '';
if(document.getElementById('clntPrevMoneyDir')) document.getElementById('clntPrevMoneyDir').value = c.prevMoneyDir || 'against';
if(document.getElementById('clntPrevDiesel')) document.getElementById('clntPrevDiesel').value = c.prevDiesel || '';
if(document.getElementById('clntPrevDieselDir')) document.getElementById('clntPrevDieselDir').value = c.prevDieselDir || 'against';
window.scrollTo({ top: 0, behavior: 'smooth' });
}
};
window.delClnt = function(id) {
if(confirm('هل تريد حذف هذا العميل وكافة سجلاته؟')) {
const clientsList = DB.get('clients', []);
const targetClient = clientsList.find(x => x.id == id);
const clientIdStr = String(id);
let matchedPartnerIds = new Set();
let pr = DB.get('partners', []);
if (targetClient) {
const targetNameLower = targetClient.name.trim().toLowerCase();
pr.forEach(p => { if (p.name.trim().toLowerCase() === targetNameLower) matchedPartnerIds.add(String(p.id)); });
if (matchedPartnerIds.size > 0) { pr = pr.filter(p => !matchedPartnerIds.has(String(p.id))); DB.set('partners', pr); }
}
const partnerEntityKeys = new Set(Array.from(matchedPartnerIds).map(pid => 'partner_' + pid));
DB.set('clients', clientsList.filter(x => String(x.id) !== clientIdStr));
DB.set('irrigations', DB.get('irrigations', []).filter(i => String(i.clientId) !== clientIdStr && !partnerEntityKeys.has(String(i.clientId))));
DB.set('payments', DB.get('payments', []).filter(p => String(p.clientId) !== clientIdStr && !partnerEntityKeys.has(String(p.clientId)) && !matchedPartnerIds.has(String(p.partnerId))));
rndClnt(); rndIrr(); rndRec(); rndPay();
if(typeof popPaySel === 'function') popPaySel();
showToast('تم الحذف بنجاح', 'warn');
}
};
function resolveSelectedEntity(cid) {
  const idStr = String(cid || '');
  if (idStr.startsWith('partner_')) {
    const rawPid = idStr.replace('partner_', '');
    const prt = DB.get('partners', []).find(x => String(x.id) === rawPid);
    const cfg = DB.get('sys_config', {});
    if (!prt) return null;
    return {
      ...prt,
      id: idStr,
      dieselRate: parseFloat(prt.dieselRate) || 0,
      isPartnerOnly: true
    };
  }
  return DB.get('clients', []).find(x => String(x.id) === idStr) || null;
}
function getEntityDisplayNameById(cid, fallbackName = '') {
  const idStr = String(cid || '');
  if (idStr.startsWith('partner_')) {
    const rawPid = idStr.replace('partner_', '');
    const prt = DB.get('partners', []).find(x => String(x.id) === rawPid);
    if (prt) return prt.name;
  }
  const cl = DB.get('clients', []).find(x => String(x.id) === idStr);
  if (cl) return cl.name;
  return fallbackName || 'غير معروف';
}
window.calcIrr = function() {
  let st = forceEnglishNumbers(document.getElementById('irrSt').value),
      en = forceEnglishNumbers(document.getElementById('irrEn').value),
      cid = document.getElementById('irrClntId').value;
  let typeOpt = document.querySelector('input[name="irrTypeOpt"]:checked')?.value || 'sagwo';
  if (!st || !en) return;
  let s = new Date(`1970-01-01T${st}:00`),
      e = new Date(`1970-01-01T${en}:00`);
  if (e < s) e.setDate(e.getDate() + 1);
  let df = (e - s) / 3600000;
  document.getElementById('irrHrs').innerText = fmtHrs(df);
  let cfg = DB.get('sys_config'),
      cl = resolveSelectedEntity(cid);
  let finalCost = (typeOpt === 'freeTank' && getSystemPermissions().freeTank) ? 0 : roundCost(df * (cfg.hourPrice || 0));
  let finalFuel = isDieselEnabled() ? roundDiesel(df * (cl?.dieselRate || 0)) : 0;
  document.getElementById('cCost').innerText = forceEnglishNumbers(finalCost.toLocaleString() + ' ر.ي');
  document.getElementById('cFuel').innerText = forceEnglishNumbers(finalFuel.toFixed(2) + ' لتر');
};
window.rstIrr = function() {
  document.getElementById('irrId').value = '';
  document.getElementById('irrClntId').value = '';
  document.getElementById('irrDsp').innerText = 'اختر العميل';
  document.getElementById('irrSt').value = '';
  document.getElementById('irrEn').value = '';
  if (window.syncIrrTimeButtons) window.syncIrrTimeButtons();
  document.getElementById('irrHrs').innerText = '00:00';
  document.getElementById('cCost').innerText = '0 ر.ي';
  document.getElementById('cFuel').innerText = '0.00 لتر';
  document.querySelector('input[name="irrTypeOpt"][value="sagwo"]').checked = true;
  document.getElementById('irrDat').value = getTodayIsoStr();
};
window.svIrr = function() {
  let id = document.getElementById('irrId').value,
      cid = document.getElementById('irrClntId').value,
      dat = document.getElementById('irrDat').value,
      st = forceEnglishNumbers(document.getElementById('irrSt').value),
      en = forceEnglishNumbers(document.getElementById('irrEn').value);
  let typeOpt = document.querySelector('input[name="irrTypeOpt"]:checked')?.value || 'sagwo';
  if (!cid || !st || !en) return showToast('أكمل جميع بيانات السقو', 'error');
  let clientObj = resolveSelectedEntity(cid);
  let accBefore = getAcc(cid);
  let s = new Date(`1970-01-01T${st}:00`),
      e = new Date(`1970-01-01T${en}:00`);
  if (e < s) e.setDate(e.getDate() + 1);
  let df = (e - s) / 3600000,
      cfg = DB.get('sys_config');
  let cst = (typeOpt === 'freeTank' && getSystemPermissions().freeTank) ? 0 : roundCost(df * (cfg.hourPrice || 0));
  let dsl = isDieselEnabled() ? roundDiesel(df * (clientObj?.dieselRate || 0)) : 0;
  let ir = DB.get('irrigations', []),
      rec = {
        id: id ? parseFloat(id) : Date.now(),
        clientId: cid,
        clientName: clientObj ? clientObj.name : '',
        date: dat,
        startTime: st,
        endTime: en,
        hoursDecimal: df,
        hours: fmtHrs(df),
        cost: cst.toFixed(0),
        diesel: dsl.toFixed(2),
        optionType: typeOpt
      };
  if (id) ir = ir.map(i => i.id == id ? rec : i);
  else ir.push(rec);
  DB.set('irrigations', ir);
  if (id) closeIrrEntryModal();
  let accAfter = getAcc(cid);
  showIrrSuccessModal(clientObj, rec, accBefore, accAfter);
  rstIrr();
if (!id) {
  document.getElementById('irrClntId').value = cid;
  document.getElementById('irrDsp').innerText = rec.clientName;
  document.getElementById('irrDat').value = dat;
  document.getElementById('irrSt').value = en;
  if (window.syncIrrTimeButtons) window.syncIrrTimeButtons();
  document.querySelector(`input[name="irrTypeOpt"][value="${typeOpt}"]`).checked = true;
}
rndClnt();
  rndIrr();
  rndRec();
  updateDashboardKPIs();
};
function showIrrSuccessModal(client, rec, accBefore, accAfter) {
  const dieselOn = isDieselEnabled();
  let clientName = client ? client.name : 'غير معروف';
  let clientPhone = (client && client.phone) ? client.phone.trim() : '';
  accAfter = getAcc(rec.clientId, rec);
  accBefore = { netBalance: accAfter.netBalance - (parseFloat(rec.cost) || 0), netDiesel: accAfter.netDiesel + (parseFloat(rec.diesel) || 0) };
  let beforeMoneyTxt = accBefore.netBalance > 0 ? `عليك: ${accBefore.netBalance.toLocaleString()} ر.ي` : (accBefore.netBalance < 0 ? `لك: ${Math.abs(accBefore.netBalance).toLocaleString()} ر.ي` : `متزن (0)`);
  let beforeMoneyHtml = accBefore.netBalance > 0 ? `<span style="color:var(--danger)">عليك: ${accBefore.netBalance.toLocaleString()} ر.ي</span>` : (accBefore.netBalance < 0 ? `<span style="color:var(--succ)">لك: ${Math.abs(accBefore.netBalance).toLocaleString()} ر.ي</span>` : `<span style="color:var(--info)">متزن (0)</span>`);
  let afterMoneyTxt = accAfter.netBalance > 0 ? `عليك: ${accAfter.netBalance.toLocaleString()} ر.ي` : (accAfter.netBalance < 0 ? `لك: ${Math.abs(accAfter.netBalance).toLocaleString()} ر.ي` : `متزن (0)`);
  let afterMoneyHtml = accAfter.netBalance > 0 ? `<span style="color:var(--danger)">عليك: ${accAfter.netBalance.toLocaleString()} ر.ي</span>` : (accAfter.netBalance < 0 ? `<span style="color:var(--succ)">لك: ${Math.abs(accAfter.netBalance).toLocaleString()} ر.ي</span>` : `<span style="color:var(--info)">متزن (0)</span>`);
  let beforeDieselTxt = accBefore.netDiesel > 0 ? `لك: ${accBefore.netDiesel.toFixed(2)} لتر` : (accBefore.netDiesel < 0 ? `عليك: ${Math.abs(accBefore.netDiesel).toFixed(2)} لتر` : `0 لتر`);
  let beforeDieselHtml = accBefore.netDiesel > 0 ? `<span style="color:var(--succ)">له: ${accBefore.netDiesel.toFixed(2)} لتر</span>` : (accBefore.netDiesel < 0 ? `<span style="color:var(--danger)">عليك: ${Math.abs(accBefore.netDiesel).toFixed(2)} لتر</span>` : `<span>0 لتر</span>`);
  let afterDieselTxt = accAfter.netDiesel > 0 ? `لك: ${accAfter.netDiesel.toFixed(2)} لتر` : (accAfter.netDiesel < 0 ? `عليك: ${Math.abs(accAfter.netDiesel).toFixed(2)} لتر` : `0 لتر`);
  let afterDieselHtml = accAfter.netDiesel > 0 ? `<span style="color:var(--succ)">لك: ${accAfter.netDiesel.toFixed(2)} لتر</span>` : (accAfter.netDiesel < 0 ? `<span style="color:var(--danger)">عليك: ${Math.abs(accAfter.netDiesel).toFixed(2)} لتر</span>` : `<span>0 لتر</span>`);
  let optLabel = rec.optionType === 'freeTank' ? ' (خزان)' : '';
  const totalBal = accAfter.netBalance;
  const totalTxt = totalBal > 0 ? 'عليكم' : (totalBal < 0 ? 'لكم' : 'متزن');
  lastSavedInvoiceText = forceEnglishNumbers(
    `بتاريخ : ${fmtDate(rec.date)}\n` +
    `عليكم : ${parseFloat(rec.cost).toLocaleString('en-US')} ر.ي مقابل سقو ${rec.hours}\n` +
    `الاجمالي- ${totalTxt} ${Math.abs(totalBal).toLocaleString('en-US')} ر.ي` +
    (dieselOn ? `\nمستهلك : ${(parseFloat(rec.diesel) || 0).toFixed(2)} لتر\n` +
      `الاجمالي- ${accAfter.netDiesel > 0 ? 'لكم' : (accAfter.netDiesel < 0 ? 'عليكم' : 'متزن')} ${Math.abs(accAfter.netDiesel).toFixed(2)} لتر` : ''));
  currentInvoiceData = { phone: clientPhone, invoiceText: lastSavedInvoiceText, recId: rec.id };
  let modalBody = `
  <div style="background:#f8fafc; padding:10px; border-radius:10px; border:1px solid var(--border); line-height:1.7;">
  <div>👤 <strong>العميل:</strong> ${clientName}</div>
  <div>📞 <strong>الهاتف:</strong> ${clientPhone || 'غير متوفر'}</div>
  <div>📅 <strong>التاريخ:</strong> ${fmtDate(rec.date)} | من ${fmt12(rec.startTime)} إلى ${fmt12(rec.endTime)}</div>
  <hr style="border:none; border-top:1px dashed var(--border); margin:6px 0;">
  <div>⏱️ <strong>إجمالي الوقت:</strong> ${rec.hours}${optLabel}</div>
  <div>💵 <strong>القيمة الإجمالية:</strong> <span style="color:var(--succ);font-weight:800;">${parseFloat(rec.cost).toLocaleString()} ر.ي</span></div>
  ${dieselOn ? `<div>⛽ <strong>الديزل المستهلك:</strong> <span style="color:var(--info); font-weight:800;">${rec.diesel} لتر</span></div>` : ''}
  <hr style="border:none; border-top:1px dashed var(--border); margin:6px 0;">
  <div>📉 <strong>رصيد العميل المالي (قبل):</strong> ${beforeMoneyHtml}</div>
  <div>📈 <strong>رصيد العميل المالي (بعد):</strong> ${afterMoneyHtml}</div>
  ${dieselOn ? `<div>🛢️ <strong>رصيد الديزل (قبل):</strong> ${beforeDieselHtml}</div><div>🛢️ <strong>رصيد الديزل (بعد):</strong> ${afterDieselHtml}</div>` : ''}
  </div>
  `;
  const bodyEl = document.getElementById('irrModalBody');
  bodyEl.innerHTML = modalBody;
  normalizeDomTextNumbers(bodyEl);
  document.getElementById('irrSuccessModal').classList.add('active');
}
const SENT_MARK = '<b title="تم الإرسال" style="color:#16a34a;font-size:14px;">✓</b>';
function markIrrSent(id) {
  DB.set('irrigations', DB.get('irrigations', []).map(i => i.id == id ? { ...i, sent: true } : i));
  rndIrr(); rndRec();
}
window.sendIrrRecord = function(id) {
  const rec = DB.get('irrigations', []).find(x => x.id == id);
  if (rec) showIrrSuccessModal(resolveSelectedEntity(rec.clientId), rec);
};
window.handleIrrActionSend = function() {
  document.getElementById('irrActionModal').classList.remove('active');
  if (selectedIrrActionId !== null) sendIrrRecord(selectedIrrActionId);
  selectedIrrActionId = null;
};
window.shareInvoiceWhatsApp = function() {
  markIrrSent(currentInvoiceData.recId);
  window.open(`https://wa.me/?text=${encodeURIComponent(currentInvoiceData.invoiceText)}`, '_blank');
};
window.sendInvoiceSMS = function() {
  let phoneNum = currentInvoiceData.phone;
  if (phoneNum && phoneNum !== '') {
    markIrrSent(currentInvoiceData.recId);
    window.location.href = `sms:${forceEnglishNumbers(phoneNum).replace(/[^0-9+]/g, '')}?body=${encodeURIComponent(currentInvoiceData.invoiceText)}`;
  } else showToast('رقم الهاتف غير متوفر', 'warn');
};
window.openIrrActionModal = function(id) {
  let rec = DB.get('irrigations', []).find(x => x.id == id);
  if (!rec) return;
  selectedIrrActionId = id;
  let name = getEntityDisplayNameById(rec.clientId, rec.clientName);
  document.getElementById('irrActionTitle').innerText = name;
  document.getElementById('irrActionSub').innerText = `${fmtDate(rec.date)} | ${fmt12(rec.startTime)} - ${fmt12(rec.endTime)} (${rec.hours})`;
  document.getElementById('irrActionModal').classList.add('active');
  normalizeDomTextNumbers(document.getElementById('irrActionModal'));
};
window.handleIrrActionEdit = function() {
  document.getElementById('irrActionModal').classList.remove('active');
  if (selectedIrrActionId !== null) {
    edtIrr(selectedIrrActionId);
    selectedIrrActionId = null;
  }
};
window.handleIrrActionDelete = function() {
  document.getElementById('irrActionModal').classList.remove('active');
  if (selectedIrrActionId !== null) {
    let targetId = selectedIrrActionId;
    selectedIrrActionId = null;
    delIrr(targetId);
  }
};
function getMonthSummaryTitle(monthKey) {
  const parts = (monthKey || '').split('-');
  if (parts.length >= 2) {
    const monthNum = parseInt(parts[1], 10);
    if (!isNaN(monthNum)) {
      return `ملخص شهر ${monthNum}`;
    }
  }
  return `ملخص الشهر (${monthKey || 'غير محدد'})`;
}
function getMonthSummaryPalette(monthKey) {
  const palettes = [
    { bg: '#d8eed2', border: '#082642', sub: '#bae6fd', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#022c22', sub: '#a7f3d0', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' },
    { bg: '#d8eed2', border: '#2e1065', sub: '#ddd6fe', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#3b0516', sub: '#fbcfe8', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#042f2e', sub: '#99f6e4', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' },
    { bg: '#7c2d12', border: '#431407', sub: '#fed7aa', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' },
    { bg: '#d8eed2', border: '#172554', sub: '#bfdbfe', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#1a2e05', sub: '#d9f99d', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' },
    { bg: '#d8eed2', border: '#4a044e', sub: '#f5d0fe', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#0c4a6e', sub: '#bae6fd', box: 'rgba(255,255,255,0.16)', cost: '#fde047' },
    { bg: '#d8eed2', border: '#1a2e05', sub: '#d9f99d', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' },
      { bg: '#d8eed2', border: '#1a2e05', sub: '#d9f99d', box: 'rgba(255,255,255,0.16)', cost: '#fef08a' }
  ];
  const parts = (monthKey || '').split('-');
  const monthNum = parts.length >= 2 ? parseInt(parts[1], 10) : 1;
  const idx = (!isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) ? (monthNum - 1) : 0;
  return palettes[idx];
}
function getRecordHoursDecimal(rec) {
  const h = parseFloat(rec.hoursDecimal);
  if (!isNaN(h)) return h;
  if (typeof rec.hours === 'string' && rec.hours.includes(':')) {
    const [hh, mm] = rec.hours.split(':').map(n => parseFloat(n) || 0);
    return hh + (mm / 60);
  }
  return 0;
}
function renderIrrRowHtml(i, dieselOn) {
  const name = getEntityDisplayNameById(i.clientId, i.clientName);
  const optLabel = i.optionType === 'freeTank' ? 'خزان' : 'سقو';
  const dieselVal = parseFloat(i.diesel) || 0;
  const dieselBadge = (dieselOn && dieselVal > 0)
    ? ` <span style="color:#0284c7;font-weight:800;">| ${dieselVal.toFixed(2)} لتر</span>`
    : '';
  return `
  <div class="h-row" onclick="openIrrActionModal(${i.id})" style="border-bottom: 0.5px solid #172554;">
    <div class="box b1 fixed-w name-col" style="--w:39%;">
      <span class="irr-name-text">${name} ${i.sent ? SENT_MARK : ''}</span>
      <span class="irr-sub-date">${fmtDate(i.date)}${i.optionType === 'freeTank' ? ' | خزان' : ''}${dieselBadge}</span>
    </div>
    <div class="box b1 fixed-w center-col" style="--w:15%; background: #fffdf5;">${fmt12(i.startTime)}</div>
    <div class="box b1 fixed-w center-col" style="--w:15%; background: #fffdf5;">${fmt12(i.endTime)}</div>
    <div class="box b1 fixed-w hrs-col center-col irr-t" style="--w:14%; background: #f8f9fa;"><strong>${i.hours}</strong></div>
    <div class="box b1 fixed-w cost-col" style="--w:17%; background: #fffdf5;"><strong>${(parseFloat(i.cost) || 0).toLocaleString()}</strong></div>
  </div>`;
}
function renderDaySummaryRowHtml(dateKey, count, totalHoursDec, totalCost) {
  return `
  <div class="h-row irr-day-summary-row" style="background:#ede9fe; border-top:0.6px solid #5b21b6; border-bottom:0.8px solid #5b21b6; color:#2e1065; font-weight:800;margin-top:15px;padding:7px 0px;">
    <div class="box b1 fixed-w name-col" style="--w:60.5%; background:transparent;">
      <span style="font-size:12.5px;color:#18181b">📊اجمالي ساعات (${fmtDate(dateKey)})</span>
    </div>
    <div class="box b1 fixed-w hrs-col center-col" style="--w:12%; background:#ddd6fe; color:#1e1b4b;"><strong>${fmtHrs(totalHoursDec)}</strong></div>
    <div class="box b1 fixed-w" style="flex:1; background:#ddd6fe; color:#14532d;"><strong>${Math.round(totalCost).toLocaleString()} ر.ي</strong></div>
  </div>`;
}
function renderMonthSummaryRowHtml(monthKey, totalHoursDec, totalCost, totalCount) {
  const p = getMonthSummaryPalette(monthKey);
  return `
  <div class="h-row irr-month-summary-row" style="background:${p.bg}; border-top:0.8px solid ${p.border}; border-bottom:0.8px solid ${p.border}; color:#ffffff; font-weight:800; margin-top:4px;padding:7px 0px;">
    <div class="box b1 fixed-w name-col" style="--w:54%; background:transparent;">
      <span style="font-size:12.5px; color:#14532d;">🗓️ ${getMonthSummaryTitle(monthKey)}</span>
    </div>
    <div class="box b1 fixed-w hrs-col center-col" style="--w:18%; background:${p.box}; color:#14532d;"><strong>${fmtHrs(totalHoursDec)}</strong></div>
    <div class="box b1 fixed-w" style="flex:1; background:${p.box}; color:#14532d;"><strong>${Math.round(totalCost).toLocaleString()} ر.ي</strong></div>
  </div>`;
}
function irrDayOrder(t) {
  const [h, m] = String(t || '').split(':').map(Number);
  return ((h || 0) * 60 + (m || 0) + 1080) % 1440;
}
function irrGaps(list) {
  const before = new Map(), after = new Map();
  let date = null, end = 0, endTime = '', last = null;
  const closeDay = () => { if (last !== null && end < 1439) after.set(last, [endTime, '05:59']); };
  list.forEach(i => {
    if (!i.startTime || !i.endTime) return;
    if (i.date !== date) { closeDay(); date = i.date; end = 0; endTime = '06:00'; }
    const s = irrDayOrder(i.startTime);
    const e = s + (irrDayOrder(i.endTime) - s + 1440) % 1440;
    if (s > end) before.set(i.id, [endTime, i.startTime]);
    if (e > end) { end = e; endTime = i.endTime; }
    last = i.id;
  });
  closeDay();
  return { before, after };
}
function irrShowGaps() { return Boolean((DB.get('sys_config', {}) || {}).showGaps); }
window.toggleShowGaps = function() {
  const cfg = DB.get('sys_config', {}) || {};
  cfg.showGaps = document.getElementById('cfgShowGaps').checked;
  DB.set('sys_config', cfg);
  rndIrr();
  showToast(cfg.showGaps ? 'تم إظهار فترات الانطفاء' : 'تم إخفاء فترات الانطفاء', 'success');
};
function irrGapText(g) {
  return `طافية من الساعة ${fmt12(g[0])} إلى الساعة ${fmt12(g[1])}`;
}
function rndIrr() {
  let ir = DB.get('irrigations', []);
  const q = (document.getElementById('srchIrr')?.value || '').trim().toLowerCase();
  const c = document.getElementById('irrCnt');
  if (!c) return;
  const dieselOn = isDieselEnabled();
  if (q) {
    ir = ir.filter(i =>
      getEntityDisplayNameById(i.clientId, i.clientName).toLowerCase().includes(q) ||
      (i.date && i.date.includes(q)) ||
      (i.date && fmtDate(i.date).toLowerCase().includes(q))
    );
  }
  ir.sort((a, b) => {
    const dateDiff = (b.date || '').localeCompare(a.date || '');
    if (dateDiff !== 0) return dateDiff;
    const timeDiff = irrDayOrder(a.startTime) - irrDayOrder(b.startTime);
    if (timeDiff !== 0) return timeDiff;
    return (a.id || 0) - (b.id || 0);
  });
  const range = irrRange();
  ir = ir.filter(i => (i.date || '') >= range.from && (i.date || '') <= range.to);
  const hrs = ir.reduce((t,i) => t + getRecordHoursDecimal(i), 0);
  const sum = ir.reduce((t,i) => t + (parseFloat(i.cost) || 0), 0);
  document.getElementById('irrTotH').textContent = 'إجمالي الساعات: ' + fmtHrs(hrs);
  document.getElementById('irrTotC').textContent = 'المبلغ: ' + sum.toLocaleString('en-US') + ' ر.ي';
  if (!ir.length) {
    c.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:11px;padding:12px;">لا توجد تسقيات مسجلة</div>';
    normalizeDomTextNumbers(c);
    return;
  }
  const gaps = !q && irrShowGaps() ? irrGaps(ir) : null;
  const gapRow = g => g ? `<div class="irr-gap">${irrGapText(g)}</div>` : '';
  const html = ir.map(rec => gapRow(gaps?.before.get(rec.id)) + renderIrrRowHtml(rec, dieselOn) + gapRow(gaps?.after.get(rec.id))).join('');
  c.innerHTML = html;
  normalizeDomTextNumbers(c);
}
window.openIrrEntryModal = function() {
  rstIrr();
  document.getElementById('irrEntryModalTitle').innerText = '💧 تسجيل سقو جديد';
  document.getElementById('irrEntryModal').classList.add('active');
  if (window.syncIrrTimeButtons) window.syncIrrTimeButtons();
};
window.closeIrrEntryModal = function() {
  document.getElementById('irrEntryModal')?.classList.remove('active');
};
window.cancelIrrEntry = function() {
  rstIrr();
  closeIrrEntryModal();
};
window.edtIrr = function(id) {
  let i = DB.get('irrigations', []).find(x => x.id == id);
  if (i) {
    document.getElementById('irrId').value = i.id;
    document.getElementById('irrClntId').value = i.clientId;
    document.getElementById('irrDsp').innerText = getEntityDisplayNameById(i.clientId, i.clientName || '');
    document.getElementById('irrDat').value = i.date || getTodayIsoStr();
    document.getElementById('irrSt').value = i.startTime;
    document.getElementById('irrEn').value = i.endTime;
    if (window.syncIrrTimeButtons) window.syncIrrTimeButtons();
    let radio = document.querySelector(`input[name="irrTypeOpt"][value="${i.optionType || 'sagwo'}"]`);
    if (radio) radio.checked = true;
    calcIrr();
    document.getElementById('irrEntryModalTitle').innerText = '✏️ تعديل بيانات السقو';
    document.getElementById('irrEntryModal').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};
window.delIrr = function(id) {
  if (confirm('هل تريد حذف هذه السقوة؟')) {
    DB.set('irrigations', DB.get('irrigations', []).filter(x => x.id != id));
    rndIrr();
    rndRec();
    if (typeof rndClnt === 'function') rndClnt();
    updateDashboardKPIs();
    showToast('تم الحذف', 'warn');
  }
};
function rndRec() {
  let c = document.getElementById('recIrr'),
      ir = DB.get('irrigations', []);
  if (!c) return;
  const dieselOn = isDieselEnabled();
  if (!ir.length) {
    c.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:11px;padding:12px;">لا توجد تسقيات مسجلة</div>';
    return;
  }
  c.innerHTML = ir.slice(-3).reverse().map(i => {
    let name = getEntityDisplayNameById(i.clientId, i.clientName);
    return `<div class="l-item">
    <div><strong style="font-size:12.5px;color:var(--p-hdr);">${name}</strong> ${i.sent ? SENT_MARK : ''}
    <div style="font-size:10px;color:var(--muted);">${fmtDate(i.date)} | من ${fmt12(i.startTime)} إلى ${fmt12(i.endTime)}</div></div>
    <div style="text-align:left;"><strong style="color:var(--succ);font-size:12.5px;">${parseInt(i.cost).toLocaleString()} ر.ي</strong>${dieselOn ? `<div style="font-size:9.5px;color:#0284c7;">${i.diesel} لتر</div>` : ''}</div></div>`;
  }).join('');
  normalizeDomTextNumbers(c);
}
window.popPaySel = function() {
let p = DB.get('partners', []);
let sel = document.getElementById('payPrtSel');
if(sel) sel.innerHTML = '<option value="">اختر الشريك</option>' + p.map(x => `<option value="${x.id}">${x.name}</option>`).join('');
};
window.togTrg = function(t) {
document.getElementById('pClntGrp').style.display = t === 'client' ? 'block' : 'none';
document.getElementById('pPrtGrp').style.display = t === 'partner' ? 'block' : 'none';
if(t === 'partner') { document.getElementById('payClntId').value = ''; document.getElementById('pSum').style.display = 'none'; }
else document.getElementById('payPrtId').value = '';
};
window.togglePaymentTypeFields = function() {
let kind = document.getElementById('payKind').value;
if (!isDieselEnabled()) kind = 'money';
let grpAmt = document.getElementById('grpAmt');
let grpFl = document.getElementById('grpFl');
if(kind === 'money') { grpAmt.style.display = 'block'; grpFl.style.display = 'none'; document.getElementById('pFl').value = ''; }
else if(kind === 'diesel') { grpAmt.style.display = 'none'; grpFl.style.display = 'block'; document.getElementById('pAmt').value = ''; }
else if(kind === 'both') { grpAmt.style.display = 'block'; grpFl.style.display = 'block'; }
};
window.rstPay = function() {
document.getElementById('payId').value = ''; document.getElementById('payClntId').value = ''; document.getElementById('payPrtId').value = '';
document.querySelector('input[name="pTrg"][value="client"]').checked = true;
document.getElementById('payClntDsp').innerText = 'اختر العميل / الشريك';
document.getElementById('payPrtSel').value = ''; document.getElementById('payKind').value = 'money';
document.getElementById('pAmt').value = ''; document.getElementById('pFl').value = ''; document.getElementById('pNot').value = '';
document.getElementById('pSum').style.display = 'none'; document.getElementById('payDat').value = getTodayIsoStr();
togglePaymentTypeFields();
};
window.svPay = function() {
let id = document.getElementById('payId').value;
let trg = document.querySelector('input[name="pTrg"]:checked').value;
let cid = document.getElementById('payClntId').value;
let pid = document.getElementById('payPrtId').value;
let typ = document.querySelector('input[name="pTyp"]:checked').value;
let kind = isDieselEnabled() ? document.getElementById('payKind').value : 'money';
let amt = parseFloat(forceEnglishNumbers(document.getElementById('pAmt').value)) || 0;
let fl = parseFloat(forceEnglishNumbers(document.getElementById('pFl').value)) || 0;
let not = cleanText(document.getElementById('pNot').value.trim());
let dat = document.getElementById('payDat').value || getTodayIsoStr();
if (kind === 'money') fl = 0;
if (kind === 'diesel') amt = 0;
if(kind === 'money' && amt <= 0) return showToast('يرجى إدخال المبلغ المالي', 'error');
if(kind === 'diesel' && fl <= 0) return showToast('يرجى إدخال كمية الديزل', 'error');
if(trg === 'client' && !cid) return showToast('اختر العميل', 'error');
if(trg === 'partner' && !pid) return showToast('اختر الشريك', 'error');
let clientsList = DB.get('clients', []);
let partnersList = DB.get('partners', []);
let currentClient = clientsList.find(x => x.id == cid) || {};
let currentPartner = partnersList.find(x => x.id == pid) || {};
let py = DB.get('payments', []);
let rec = {
id: id ? parseFloat(id) : Date.now(), targetType: trg,
clientId: trg === 'client' ? cid : null, clientName: trg === 'client' ? (currentClient.name || '') : '',
partnerId: trg === 'partner' ? pid : null, partnerName: trg === 'partner' ? (currentPartner.name || '') : '',
type: typ, paymentKind: kind, amount: amt, fuel: fl, notes: not, date: dat
};
if(id) py = py.map(p => p.id == parseFloat(id) ? rec : p);
else py.push(rec);
DB.set('payments', py);
const acc = getAcc(trg === 'partner' ? 'partner_' + pid : cid);
const sign = typ === 'deposit' ? 1 : -1;
rec.balanceAfter = { money: acc.netBalance, fuel: -acc.netDiesel };
rec.balanceBefore = { money: acc.netBalance + sign * amt, fuel: -acc.netDiesel + sign * fl };
DB.set('payments', py);
let targetName = trg === 'partner' ? currentPartner.name : currentClient.name;
let targetPhone = trg === 'partner' ? currentPartner.phone : currentClient.phone;
showPaymentSuccessModal(targetName, targetPhone, rec);
rstPay(); rndPay();
if(typeof rndClnt === 'function') rndClnt();
};
function showPaymentSuccessModal(name, phone, rec) {
let modal = document.getElementById('paySuccessModal');
let modalBody = document.getElementById('payModalBody');
if(!modal || !modalBody) return;
const dieselOn = isDieselEnabled();
let isDeposit = rec.type === 'deposit';
let typeTitle = isDeposit ? 'سداد' : 'سحب';
const acc = getAcc(rec.targetType === 'partner' ? 'partner_' + rec.partnerId : rec.clientId, { date: rec.date, id: rec.id, pay: true });
const sign = isDeposit ? 1 : -1;
let bAfter = { money: acc.netBalance, fuel: -acc.netDiesel };
let bBefore = { money: acc.netBalance + sign * (rec.amount || 0), fuel: -acc.netDiesel + sign * (rec.fuel || 0) };
let formatBalanceWithLabel = (val) => {
let absVal = Math.abs(val);
let label = val > 0 ? 'عليه' : (val < 0 ? 'له' : 'متوازن');
let color = val > 0 ? 'var(--danger)' : (val < 0 ? 'var(--succ)' : 'var(--muted)');
return { text: `${absVal.toLocaleString()} ${label}`, color, rawLabel: label, absVal };
};
let detailsText = '', htmlDetails = '';
if(rec.amount > 0) {
let beforeInfo = formatBalanceWithLabel(bBefore.money);
let afterInfo = formatBalanceWithLabel(bAfter.money);
detailsText += `💵 ${typeTitle}: ${rec.amount.toLocaleString()} ر.ي \n📊 الحساب قبل: ${beforeInfo.absVal.toLocaleString()} ر.ي (${beforeInfo.rawLabel})\n📈 الصافي بعد: ${afterInfo.absVal.toLocaleString()} ر.ي (${afterInfo.rawLabel})\n`;
htmlDetails += `<div>💵 <strong>${typeTitle}:</strong> <span style="color:${isDeposit?'var(--succ)':'var(--danger)'};font-weight:800;">${rec.amount.toLocaleString()} ر.ي</span></div>`;
htmlDetails += `<div style="font-size:12px; color:var(--muted); margin-top:4px; border-top:1px dashed #e2e8f0; padding-top:4px;">الحساب قبل: <span style="color:${beforeInfo.color}; font-weight:700;">${beforeInfo.absVal.toLocaleString()} ر.ي (${beforeInfo.rawLabel})</span><br>الصافي بعد: <strong style="color:${afterInfo.color}; font-weight:800;">${afterInfo.absVal.toLocaleString()} ر.ي (${afterInfo.rawLabel})</strong></div>`;
}
if(dieselOn && rec.fuel > 0) {
let fuelAction = isDeposit ? 'توريد ديزل' : 'سحب ديزل';
let beforeFuel = formatBalanceWithLabel(bBefore.fuel);
let afterFuel = formatBalanceWithLabel(bAfter.fuel);
detailsText += `⛽ ${fuelAction}: ${rec.fuel.toFixed(2)} لتر \n📊 ديزل قبل: ${beforeFuel.absVal.toFixed(2)} لتر (${beforeFuel.rawLabel})\n📈 الديزل بعد: ${afterFuel.absVal.toFixed(2)} لتر (${afterFuel.rawLabel})\n`;
htmlDetails += `<div style="margin-top:6px;">⛽ <strong>${fuelAction}:</strong> <span style="color:${isDeposit?'var(--succ)':'var(--danger)'};font-weight:800;">${rec.fuel.toFixed(2)} لتر </span></div>`;
htmlDetails += `<div style="font-size:12px; color:var(--muted); margin-top:4px; border-top:1px dashed #e2e8f0; padding-top:4px;">ديزل قبل: <span style="color:${beforeFuel.color}; font-weight:700;">${beforeFuel.absVal.toFixed(2)} لتر (${beforeFuel.rawLabel})</span><br>الصافي بعد: <strong style="color:${afterFuel.color}; font-weight:800;">${afterFuel.absVal.toFixed(2)} لتر (${afterFuel.rawLabel})</strong></div>`;
}
const side = v => v > 0 ? 'عليكم' : (v < 0 ? 'لكم' : 'متزن');
const opSide = isDeposit ? 'لكم' : 'عليكم';
const hasFuel = dieselOn && rec.fuel > 0;
const hasMoney = rec.amount > 0;
const msg = [`بتاريخ: ${fmtDate(rec.date)}`];
if (hasMoney) msg.push(`${opSide} : ${rec.amount.toLocaleString('en-US')} ريال`);
if (hasFuel) msg.push(`${opSide} : ${rec.fuel.toFixed(2)} لتر`);
if (rec.notes) msg.push(rec.notes);
if (hasMoney) msg.push(`الاجمالي ـ ${side(bAfter.money)} : ${Math.abs(bAfter.money).toLocaleString('en-US')} ر.ي`);
if (hasFuel) msg.push(`الاجمالي ـ ${side(bAfter.fuel)} : ${Math.abs(bAfter.fuel).toFixed(2)} لتر`);
lastSavedPaymentText = forceEnglishNumbers(msg.join('\n'));
currentPaymentData = { phone: phone ? phone.trim() : '', text: lastSavedPaymentText, recId: rec.id };
modalBody.innerHTML = `<div style="background:#f8fafc; padding:10px; border-radius:8px; border:1px solid var(--border);"><div>👤 <strong>الطرف:</strong> ${name || 'غير معروف'}</div><div>📅 <strong>التاريخ:</strong> ${fmtDate(rec.date)}</div><hr style="border:none; border-top:1px dashed var(--border); margin:6px 0;">${htmlDetails}${rec.notes ? `<div style="margin-top:6px; font-size:12px;">📝 <strong>ملاحظات:</strong> ${rec.notes}</div>` : ''}</div>`;
normalizeDomTextNumbers(modalBody);
modal.classList.add('active');
}
function markPaySent(id) {
DB.set('payments', DB.get('payments', []).map(p => p.id == id ? { ...p, sent: true } : p));
rndPay();
}
window.sendPayRecord = function(id) {
const rec = DB.get('payments', []).find(x => x.id == id);
if (!rec) return;
const t = rec.targetType === 'partner' ? DB.get('partners', []).find(x => x.id == rec.partnerId) : DB.get('clients', []).find(x => x.id == rec.clientId);
showPaymentSuccessModal(t?.name || rec.partnerName || rec.clientName, t?.phone, rec);
};
window.sharePayWhatsApp = function() { markPaySent(currentPaymentData.recId); window.open(`https://wa.me/?text=${encodeURIComponent(currentPaymentData.text)}`, '_blank'); };
window.sendPaySMS = function() {
let phoneNum = currentPaymentData.phone;
if (phoneNum && phoneNum !== '') { markPaySent(currentPaymentData.recId); window.location.href = `sms:${forceEnglishNumbers(phoneNum).replace(/[^0-9+]/g, '')}?body=${encodeURIComponent(currentPaymentData.text)}`; }
else showToast('رقم الهاتف غير متوفر', 'warn');
};
window.edtPay = function(id) {
let p = DB.get('payments', []).find(x => x.id == id);
if(!p) return;
document.getElementById('payId').value = p.id;
document.getElementById('payDat').value = p.date || getTodayIsoStr();
if(p.targetType === 'partner') {
document.querySelector('input[name="pTrg"][value="partner"]').checked = true;
document.getElementById('payPrtSel').value = p.partnerId; document.getElementById('payPrtId').value = p.partnerId; document.getElementById('payClntId').value = '';
let prt = DB.get('partners', []).find(x => x.id == p.partnerId);
document.getElementById('payClntDsp').innerText = prt ? prt.name : (p.partnerName || 'اختر العميل');
document.getElementById('pSum').style.display = 'none';
} else {
document.querySelector('input[name="pTrg"][value="client"]').checked = true;
document.getElementById('payClntId').value = p.clientId; document.getElementById('payPrtId').value = '';
document.getElementById('payClntDsp').innerText = getEntityDisplayNameById(p.clientId, p.clientName || 'اختر العميل');
if(typeof upSum === 'function') upSum(p.clientId);
}
document.querySelector(`input[name="pTyp"][value="${p.type}"]`).checked = true;
let kind = p.paymentKind || (p.fuel > 0 && p.amount > 0 ? 'both' : (p.fuel > 0 ? 'diesel' : 'money'));
document.getElementById('payKind').value = isDieselEnabled() ? kind : 'money';
togglePaymentTypeFields();
document.getElementById('pAmt').value = p.amount > 0 ? p.amount : '';
document.getElementById('pFl').value = p.fuel > 0 ? p.fuel : '';
document.getElementById('pNot').value = p.notes || '';
window.scrollTo({ top: 0, behavior: 'smooth' });
};
window.delPay = function(id) {
if(confirm('هل تريد حذف هذه العملية؟')) { DB.set('payments', DB.get('payments', []).filter(x => x.id != id)); rndPay(); if(typeof rndClnt === 'function') rndClnt(); showToast('تم الحذف', 'warn'); }
};
function rndPay() {
let py = DB.get('payments', []), pr = DB.get('partners', []), q = document.getElementById('srchPay')?.value.trim().toLowerCase() || '', c = document.getElementById('payCnt');
if(!c) return;
const dieselOn = isDieselEnabled();
c.innerHTML = py.slice().reverse().filter(p => {
let nam = p.targetType === 'partner' ? (pr.find(x => x.id == p.partnerId)?.name || p.partnerName || '') : getEntityDisplayNameById(p.clientId, p.clientName || '');
if (!dieselOn && (p.paymentKind === 'diesel' || (p.fuel > 0 && (!p.amount || p.amount <= 0)))) return false;
if (!q) return true;
return nam.toLowerCase().includes(q) || (p.notes && p.notes.toLowerCase().includes(q)) || (p.date && p.date.includes(q)) || (p.date && fmtDate(p.date).toLowerCase().includes(q));
}).map(p => {
let nam = p.targetType === 'partner' ? (pr.find(x => x.id == p.partnerId)?.name || p.partnerName) : getEntityDisplayNameById(p.clientId, p.clientName);
let isDeposit = p.type === 'deposit';
let typeBadge = isDeposit ? 'سداد' : 'سحب';
let kind = p.paymentKind || (p.fuel > 0 && p.amount > 0 ? 'both' : (p.fuel > 0 ? 'diesel' : 'money'));
let detailsStr = '';
if((kind === 'money' || kind === 'both') && p.amount > 0) detailsStr += `${p.amount.toLocaleString()} ر.ي `;
if(dieselOn && (kind === 'diesel' || kind === 'both') && p.fuel > 0) {
let dslTag = isDeposit ? 'ديزل مورد' : 'ديزل مسحوب';
detailsStr += `(${p.fuel.toFixed(2)} لتر - ${dslTag})`;
}
return `<div class="l-item">
<div class="l-inf">
<strong>${nam || 'غير معروف'} - <span style="font-size:11px; color:${isDeposit ? 'var(--succ)' : 'var(--danger)'};">${typeBadge}</span> ${p.sent ? SENT_MARK : ''}</strong>
<span style="display:block; font-size:10px; color:var(--muted);">${fmtDate(p.date)} ${p.notes ? ' | ' + p.notes : ''}</span>
</div>
<div style="display:flex; align-items:center; gap:8px;">
<strong style="font-size:12px; color:${isDeposit ? 'var(--succ)' : 'var(--danger)'};">${detailsStr}</strong>
<div class="acts">
<button class="act-i" style="background:#16a34a" title="إرسال" onclick="sendPayRecord(${p.id})">📤</button>
<button class="act-i" style="background:#0284c7" onclick="edtPay(${p.id})">✏️</button>
<button class="act-i" style="background:#ef4444" onclick="delPay(${p.id})">🗑️</button>
</div>
</div>
</div>`;
}).join('') || '<div style="text-align:center; color:#94a3b8; font-size:11px; padding:12px;">لا توجد عمليات مسجلة</div>';
normalizeDomTextNumbers(c);
}
window.toggleDieselConfigInstant = function() {
const checked = Boolean(document.getElementById('cfgEnableDiesel')?.checked);
let cfg = DB.get('sys_config', {}) || {};
const perms = getSystemPermissions();
cfg.permissions = {
...perms,
enableDiesel: checked
};
DB.set('sys_config', cfg);
applyDieselVisibilityState();
showToast(checked ? 'تم تفعيل نظام الديزل' : 'تم إخفاء حقول وتقارير الديزل', 'info');
};
window.toggleFreeTankConfigInstant = function() {
const cfg=DB.get('sys_config',{})||{}; const perms=getSystemPermissions();
perms.freeTank=Boolean(document.getElementById('cfgFreeTank')?.checked); cfg.permissions=perms; DB.set('sys_config',cfg);
showToast(perms.freeTank ? 'تم تفعيل مجانية الخزانات' : 'تم إلغاء مجانية الخزانات وسيحسب الخزان بسعر الساعة', 'info');
};
let pwEditing = false;
function hasProjectInfo() {
const c = DB.get('sys_config', {}) || {};
return [c.projectName, c.ownerName, c.projectPhone].every(v => String(v || '').trim());
}
function refreshPasswordUI() {
const on = isAppPasswordEnabled(), toggle = document.getElementById('cfgEnableAppPassword');
toggle.checked = on;
document.getElementById('cfgAppPassword').value = '';
document.getElementById('cfgAppPasswordWrap').style.display = on && pwEditing ? 'block' : 'none';
const btn = document.getElementById('cfgPassBtn');
btn.textContent = on && !pwEditing ? '✏️ تعديل كلمة المرور' : '🔑 حفظ كلمة المرور';
btn.style.display = on ? 'flex' : 'none';
}
window.toggleAppPasswordField = async function() {
const enabled = document.getElementById('cfgEnableAppPassword').checked;
if (enabled) {
if (isAppPasswordEnabled()) return refreshPasswordUI();
if (!hasProjectInfo()) { showToast('أكمل اسم المشروع واسم المالك ورقم الهاتف واحفظها أولاً', 'error'); return refreshPasswordUI(); }
document.getElementById('cfgAppPasswordWrap').style.display = 'block';
const btn = document.getElementById('cfgPassBtn'); btn.textContent = '🔑 حفظ كلمة المرور'; btn.style.display = 'flex';
return;
}
if (isAppPasswordEnabled() && await verifySensitiveAction('إلغاء كلمة المرور', true)) {
const cfg = DB.get('sys_config', {}) || {};
cfg.appPasswordEnabled = false; cfg.appPassword = ''; cfg.biometricEnabled = false; cfg.biometricCredentialId = '';
DB.set('sys_config', cfg);
document.getElementById('cfgEnableBiometric').checked = false;
showToast('تم إلغاء كلمة المرور', 'success');
}
pwEditing = false; refreshPasswordUI();
};
function biometricSupported() {
  return window.isSecureContext && !!window.PublicKeyCredential && !!navigator.credentials;
}
function randomChallenge() {
  const a = new Uint8Array(32); crypto.getRandomValues(a); return a;
}
function toBase64Url(buffer) {
  const bytes = new Uint8Array(buffer); let binary=''; bytes.forEach(b=>binary+=String.fromCharCode(b));
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function fromBase64Url(value) {
  const s=value.replace(/-/g,'+').replace(/_/g,'/'); const padded=s+'='.repeat((4-s.length%4)%4);
  const binary=atob(padded); return Uint8Array.from(binary,c=>c.charCodeAt(0));
}
window.toggleBiometricSetting = async function() {
  const toggle=document.getElementById('cfgEnableBiometric');
  const cfg=DB.get('sys_config',{})||{};
  if (!toggle?.checked) {
    cfg.biometricEnabled=false; DB.set('sys_config',cfg); showToast('تم إيقاف تسجيل الدخول بالبصمة','info'); return;
  }
  if (!cfg.appPasswordEnabled || !cfg.appPassword) {
    toggle.checked=false; showToast('فعّل كلمة المرور واحفظها أولاً قبل تفعيل البصمة','error'); return;
  }
  if (!biometricSupported()) {
    toggle.checked=false; showToast('البصمة تتطلب متصفحاً يدعم WebAuthn واتصال HTTPS أو localhost','error'); return;
  }
  try {
    const available=await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) throw new Error('لا توجد بصمة أو وسيلة تحقق حيوية مدعومة على هذا الجهاز');
    const userId=crypto.getRandomValues(new Uint8Array(16));
    const credential=await navigator.credentials.create({publicKey:{
      challenge:randomChallenge(), rp:{name:'نظام إدارة التسقية والمشروع'},
      user:{id:userId,name:'pump-owner',displayName:cfg.ownerName||'مالك المشروع'},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
      timeout:60000, attestation:'none'
    }});
    if (!credential) throw new Error('لم تكتمل عملية تسجيل البصمة');
    cfg.biometricCredentialId=toBase64Url(credential.rawId); cfg.biometricEnabled=true;
    DB.set('sys_config',cfg); toggle.checked=true;
    showToast('تم تفعيل البصمة على هذا الجهاز','success');
  } catch(err) {
    toggle.checked=false; cfg.biometricEnabled=false; DB.set('sys_config',cfg);
    showToast(err?.message||'تعذر تفعيل البصمة','error');
  }
};
let biometricRequestInProgress = false;
window.loginWithBiometric = async function(automatic = false) {
  const cfg=DB.get('sys_config',{})||{};
  if (!cfg.biometricEnabled || !cfg.biometricCredentialId) return showToast('لم يتم إعداد البصمة لهذا الجهاز','error');
  if (!biometricSupported()) return showToast('البصمة تتطلب HTTPS ومتصفحاً يدعم WebAuthn','error');
  if (biometricRequestInProgress) return;
  biometricRequestInProgress = true;
  const hint=document.getElementById('biometricAutoHint');
  try {
    const assertion=await navigator.credentials.get({publicKey:{
      challenge:randomChallenge(), allowCredentials:[{type:'public-key',id:fromBase64Url(cfg.biometricCredentialId)}],
      userVerification:'required', timeout:60000
    }});
    if (!assertion) throw new Error('لم تتم المصادقة بالبصمة');
    const session={role:'manager',name:cfg.ownerName||'مدير المشروع',phone:cfg.projectPhone||'',password:'',loggedAt:Date.now(),biometric:true};
    if (hint) hint.style.display='none';
    saveSessionLocal(session); applySessionView(true); showToast('مرحباً بك، تم تسجيل الدخول بالبصمة','success');
  } catch(err) {
    const box=document.getElementById('loginErrorMsg');
    if (box) { box.textContent=automatic ? 'لإكمال التحقق، اضغط زر «تسجيل الدخول بالبصمة» أدناه إذا لم تظهر نافذة البصمة تلقائياً.' : 'تعذر التحقق بالبصمة. يمكنك استخدام كلمة المرور.'; box.style.display='block'; }
    if (hint) { hint.textContent='إذا لم تظهر نافذة البصمة تلقائياً، اضغط زر تسجيل الدخول بالبصمة.'; hint.style.display='block'; }
  } finally { biometricRequestInProgress = false; }
};
window.saveAppPasswordSettings = async function() {
const already = isAppPasswordEnabled();
if (already && !pwEditing) {
if (await verifySensitiveAction('تعديل كلمة المرور (أدخل السابقة)', true)) { pwEditing = true; refreshPasswordUI(); document.getElementById('cfgAppPassword').focus(); }
return;
}
if (!already && !hasProjectInfo()) { showToast('أكمل معلومات المشروع أولاً', 'error'); return refreshPasswordUI(); }
const pass = forceEnglishNumbers(document.getElementById('cfgAppPassword').value).replace(/[^0-9]/g, '');
if (pass.length < 4) return showToast('أدخل كلمة مرور رقمية من 4 أرقام على الأقل', 'error');
const cfg = DB.get('sys_config', {}) || {};
cfg.appPassword = pass; cfg.appPasswordEnabled = true;
DB.set('sys_config', cfg);
pwEditing = false; refreshPasswordUI();
showToast('تم حفظ كلمة المرور', 'success');
};
window.svCfgPrj = function() {
let cfg = DB.get('sys_config') || {};
cfg.projectName = document.getElementById('cfgPrj').value.trim();
cfg.ownerName = document.getElementById('cfgOwn').value.trim();
cfg.projectPhone = normalizePhone(document.getElementById('cfgPho').value.trim());
if (cfg.appPasswordEnabled && !(cfg.projectName && cfg.ownerName && cfg.projectPhone)) return showToast('لا يمكن ترك معلومات المشروع فارغة أثناء تفعيل كلمة المرور', 'error');
DB.set('sys_config', cfg); loadCfg();
if (currentSession && currentSession.role === 'manager') {
currentSession.name = cfg.ownerName || 'مدير المشروع';
saveSessionLocal(currentSession);
}
showToast('تم حفظ بيانات المشروع', 'success');
};
window.svCfgPrc = function() {
let cfg=DB.get('sys_config',{})||{}; cfg.hourPrice=parseFloat(forceEnglishNumbers(document.getElementById('cfgPrc').value))||0;
cfg.laborRate=parseFloat(forceEnglishNumbers(document.getElementById('cfgLab').value))||0;
const perms=getSystemPermissions(); perms.enableDiesel=Boolean(document.getElementById('cfgEnableDiesel')?.checked); perms.freeTank=Boolean(document.getElementById('cfgFreeTank')?.checked); cfg.permissions=perms;
DB.set('sys_config',cfg); loadCfg(); updateDashboardKPIs(); showToast('تم حفظ التسعير وإعدادات الديزل والخزانات', 'success');
};
function buildBackup() {
const data = { exportedAt: new Date().toISOString() };
['partners','clients','irrigations','payments','expenses','staff','staffTx'].forEach(k => data[k] = DB.get(k, []));
const n = (Number(localStorage.getItem('backup_count')) || 0) + 1;
const d = new Date(), two = v => String(v).padStart(2, '0');
const project = ((DB.get('sys_config', {}) || {}).projectName || 'المشروع').replace(/[\\/:*?"<>|]/g, ' ');
const name = `${project} (${n}) ${getTodayIsoStr()} ${two(d.getHours())}-${two(d.getMinutes())}`;
return { text: JSON.stringify(data, null, 2), name, done: () => { localStorage.setItem('backup_count', n); localStorage.setItem('last_backup', String(Date.now())); } };
}
function downloadBackup(b) {
const url = URL.createObjectURL(new Blob([b.text], { type: 'application/json' }));
const a = document.createElement('a');
a.href = url; a.download = b.name + '.json';
a.click();
setTimeout(() => URL.revokeObjectURL(url), 1000);
}
window.exportBackupJSON = async function() {
if (!(await verifySensitiveAction('إنشاء نسخة احتياطية'))) return;
const b = buildBackup(); downloadBackup(b); b.done();
showToast('تم تصدير: ' + b.name, 'success');
};
window.pickBackupFile = async function() {
  const input = document.getElementById('importBackupInput');
  if (!window.showOpenFilePicker) return input.click();
  try {
    const [h] = await window.showOpenFilePicker({ startIn: 'downloads', types: [{ description: 'نسخة احتياطية', accept: { 'application/json': ['.json', '.txt'] } }] });
    importBackupJSON({ target: { files: [await h.getFile()], value: '' } });
  } catch (e) { if (e.name !== 'AbortError') input.click(); }
};
let gToken = null, gExpires = 0;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error('لا يوجد اتصال بالإنترنت')); };
    document.head.appendChild(s);
  });
}
if (navigator.onLine) loadGis().catch(() => {});
function clientId() {
  let id = localStorage.getItem('g_client_id');
  if (!id) {
    id = (prompt('أدخل معرّف العميل (OAuth Client ID) من Google Cloud. يُطلب مرة واحدة:') || '').trim();
    if (id) localStorage.setItem('g_client_id', id);
  }
  return id;
}
async function driveToken(choose) {
  if (!choose && gToken && Date.now() < gExpires) return gToken;
  const id = clientId(); if (!id) throw new Error('لم يتم إدخال معرّف العميل');
  await loadGis();
  const email = choose ? '' : localStorage.getItem('g_email') || '';
  return new Promise((ok, no) => {
    google.accounts.oauth2.initTokenClient({
      client_id: id, scope: 'https://www.googleapis.com/auth/drive.file',
      login_hint: email,
      callback: r => {
        if (r.error) return no(new Error(r.error));
        gToken = r.access_token; gExpires = Date.now() + (r.expires_in - 60) * 1000;
        localStorage.setItem('g_linked', '1');
        fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', { headers: { Authorization: 'Bearer ' + gToken } })
          .then(x => x.json()).then(a => { if (a.user?.emailAddress) localStorage.setItem('g_email', a.user.emailAddress); })
          .catch(() => {}).finally(() => ok(gToken));
      },
      error_callback: e => no(new Error(e.type || 'تعذر تسجيل الدخول'))
    }).requestAccessToken({ prompt: choose || !localStorage.getItem('g_linked') ? 'select_account' : '' });
  });
}
async function driveFetch(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + gToken } });
  if (!r.ok) { if (r.status === 401) gToken = null; throw new Error('خطأ من Drive: ' + r.status); }
  return r;
}
function el(tag, text, css, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (css) e.style.cssText = css; if (cls) e.className = cls; return e; }
async function uploadBackup() {
  const b = buildBackup(), form = new FormData();
  form.append('metadata', new Blob([JSON.stringify({ name: b.name + '.json', appProperties: { kind: 'irr-backup' } })], { type: 'application/json' }));
  form.append('file', new Blob([b.text], { type: 'application/json' }));
  await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', body: form });
  b.done(); showToast('تم رفع النسخة إلى Drive', 'success');
}
async function listBackups() {
  const q = encodeURIComponent("trashed=false and appProperties has { key='kind' and value='irr-backup' }");
  const r = await driveFetch('https://www.googleapis.com/drive/v3/files?pageSize=100&orderBy=createdTime desc&fields=files(id,name,createdTime,size)&q=' + q);
  return (await r.json()).files || [];
}
const fail = e => showToast('تعذر: ' + e.message, 'error');
function showDriveList(files) {
  document.getElementById('driveListModal')?.remove();
  const m = el('div', '', 'z-index:400', 'modal no-print active'), box = el('div', '', 'max-width:340px;gap:8px;max-height:85vh;overflow-y:auto', 'm-cnt');
  m.id = 'driveListModal'; box.dir = 'rtl'; m.appendChild(box);
  box.appendChild(el('strong', 'النسخ الاحتياطي مع جوجل درايف'));
  box.appendChild(el('small', localStorage.getItem('g_email') || '', 'color:#2563eb;direction:ltr'));
  files.forEach(f => {
    const row = el('button', '', 'display:block;width:100%;text-align:right;padding:10px;border:0;border-bottom:1px solid #ddd;background:none;font:inherit');
    row.type = 'button';
    row.append(el('div', f.name, 'font-weight:800;color:#0f172a'), el('small', new Date(f.createdTime).toLocaleString('en-GB') + ' — ' + Math.ceil(f.size / 1024) + 'kB', 'color:#64748b'));
    row.onclick = async () => {
      try {
        const text = await (await driveFetch('https://www.googleapis.com/drive/v3/files/' + f.id + '?alt=media')).text();
        if (restoreData(text, 'هل تريد استعادة النسخة: ' + f.name + '؟')) m.remove();
      } catch (e) { fail(e); }
    };
    box.appendChild(row);
  });
  box.appendChild(el('small', files.length ? 'عدد النسخ المرفوعة: ' + files.length : 'لا توجد نسخ مرفوعة'));
  const up = el('button', '⬆️ رفع نسخة جديدة', '', 'btn b-info');
  up.onclick = async () => { up.disabled = true; try { await driveToken(); await uploadBackup(); showDriveList(await listBackups()); } catch (e) { up.disabled = false; fail(e); } };
  const other = el('button', '👤 تغيير الحساب', '', 'btn b-canc');
  other.onclick = async () => { try { await driveToken(true); showDriveList(await listBackups()); } catch (e) { fail(e); } };
  const close = el('button', 'إغلاق', '', 'b-canc'); close.onclick = () => m.remove();
  box.append(up, other, close); document.body.appendChild(m);
}
window.backupToDrive = async function() {
  if (!(await verifySensitiveAction('النسخ إلى Google Drive'))) return;
  try {
    await driveToken();
    let files = await listBackups();
    if (!files.length && confirm('هل تريد حفظ نسخة احتياطية على جوجل درايف؟')) { await uploadBackup(); files = await listBackups(); }
    showDriveList(files);
  } catch (e) { fail(e); }
};
function restoreData(text, question) {
  let data;
  try { data = JSON.parse(text); if (!data || typeof data !== 'object' || Array.isArray(data)) throw 0; }
  catch (e) { showToast('ملف النسخة الاحتياطية غير صالح', 'error'); return false; }
  if (!confirm(question + '\nستُستبدل السجلات الحالية. لن تتغير الإعدادات أو كلمة المرور أو الترخيص.')) return false;
  ['partners','clients','irrigations','payments','expenses','staff','staffTx'].forEach(k => { if (Array.isArray(data[k])) DB.set(k, data[k]); });
  loadCfg(); rndClnt(); rndIrr(); rndRec(); rndExp(); rndPay(); updateDashboardKPIs();
  showToast('تم استعادة بيانات النسخة الاحتياطية', 'success');
  return true;
}
window.importBackupJSON = async function(event) {
  if (!(await verifySensitiveAction('استعادة نسخة احتياطية'))) { event.target.value = ''; return; }
  const file = event.target.files?.[0];
  if (!file) return;
  restoreData(await file.text(), 'هل تريد استعادة النسخة: ' + file.name + '؟');
  event.target.value = '';
};
window.dlIrrAll = async function() {
if (!(await verifySensitiveAction('مسح عمليات السقو'))) return;
if (!confirm('هل أنت متأكد من مسح كافة عمليات السقو؟ ستُحذف معها الأجرة المحتسبة منها للمدير والعامل.')) return;
DB.set('irrigations', []);
rndClnt(); rndIrr(); rndRec(); updateDashboardKPIs();
showToast('تم مسح عمليات السقو', 'warn');
};
window.dlPrtAll = async function() {
if (!(await verifySensitiveAction('مسح كافة الشركاء'))) return;
if(confirm('هل أنت متأكد من مسح كافة الشركاء؟')) {
DB.set('partners', []);
showToast('تم مسح كافة الشركاء', 'warn');
}
};
window.dlClntAll = async function() {
if (!(await verifySensitiveAction('مسح كافة العملاء'))) return;
if (!confirm('سيتم مسح كافة العملاء (عدا الشركاء) مع سقواتهم ودفعاتهم. هل أنت متأكد؟')) return;
const names = new Set(DB.get('partners', []).map(p => p.name.trim().toLowerCase()));
const all = DB.get('clients', []);
const keep = all.filter(c => names.has(c.name.trim().toLowerCase()));
const gone = new Set(all.filter(c => !keep.includes(c)).map(c => String(c.id)));
DB.set('clients', keep);
DB.set('irrigations', DB.get('irrigations', []).filter(i => !gone.has(String(i.clientId))));
DB.set('payments', DB.get('payments', []).filter(p => !gone.has(String(p.clientId))));
rndClnt(); rndIrr(); rndRec(); rndPay(); updateDashboardKPIs();
showToast('تم مسح العملاء وسجلاتهم', 'warn');
};
window.dlPayAll = async function() {
if (!(await verifySensitiveAction('مسح كافة المسلمات'))) return;
if (!confirm('هل أنت متأكد من مسح كافة المسلمات؟')) return;
DB.set('payments', DB.get('payments', []).filter(p => p.type !== 'deposit'));
rndPay(); rndClnt(); updateDashboardKPIs(); showToast('تم مسح المسلمات', 'warn');
};
window.dlExpAll = async function() {
if (!(await verifySensitiveAction('مسح كافة الخرج'))) return;
if (!confirm('هل أنت متأكد من مسح كافة الخرج؟')) return;
DB.set('expenses', []);
rndExp(); rndClnt(); updateDashboardKPIs(); showToast('تم مسح الخرج', 'warn');
};
window.rstSys = async function() {
if (!(await verifySensitiveAction('تهيئة النظام بالكامل'))) return;
if (!confirm('⚠️ تحذير شديد! سيتم حذف جميع العملاء والشركاء والتسقيات والدفعات والخرج وإعدادات المشروع نهائياً. لا يمكن التراجع عن هذه العملية. هل أنت متأكد؟')) return;
if (!confirm('تأكيد أخير: هل تريد بالفعل تهيئة النظام بالكامل؟')) return;
const licenseKeys = [];
for (let i=0; i<localStorage.length; i++) {
  const key = localStorage.key(i);
  if (key && key.startsWith('pump_license_')) licenseKeys.push([key, localStorage.getItem(key)]);
}
localStorage.clear();
licenseKeys.forEach(([key,value]) => localStorage.setItem(key,value));
showToast('تمت تهيئة النظام بالكامل مع الحفاظ على الترخيص', 'warn');
setTimeout(() => location.reload(), 500);
};
window.pickContactPhone = async function(inputId) {
if (!(navigator.contacts && navigator.contacts.select)) return showToast('استيراد جهات الاتصال غير مدعوم في هذا المتصفح', 'warn');
try {
const contacts = await navigator.contacts.select(['tel'], { multiple: false });
if (!contacts.length) return;
const numbers = (contacts[0].tel || []).map(t => forceEnglishNumbers(t).replace(/\D/g, '').replace(/^(00967|967)(?=7\d{8}$)/, ''));
const num = numbers.find(n => /^7\d{8}$/.test(n));
if (!num) return showToast('لا يوجد رقم صالح (9 أرقام يبدأ بـ 7) في جهة الاتصال', 'warn');
document.getElementById(inputId).value = num;
} catch (e) { showToast('تعذر الوصول إلى جهات الاتصال', 'error'); }
};
window.triggerAndroidPrint = function() {
if (typeof normalizeDomTextNumbers === 'function') normalizeDomTextNumbers(document.body);
window.print();
};
const domObserver = new MutationObserver((mutations) => {
mutations.forEach((m) => {
m.addedNodes.forEach((n) => {
if (n.nodeType === 1) normalizeDomTextNumbers(n);
else if (n.nodeType === 3 && /[٠-٩۰-۹]/.test(n.nodeValue)) n.nodeValue = forceEnglishNumbers(n.nodeValue);
});
});
});
domObserver.observe(document.documentElement, { childList: true, subtree: true });
;
window.addIrrFor = function(id){
  const c = DB.get('clients', []).find(x => x.id == id); if(!c) return;
  openIrrEntryModal();
  document.getElementById('irrClntId').value = c.id;
  document.getElementById('irrDsp').innerText = c.name;
  calcIrr();
};
window.opnClntAct = function(id){
  const c = DB.get('clients', []).find(x => x.id == id); if(!c) return;
  const m = document.getElementById('clntActModal');
  document.getElementById('clntActNam').textContent = c.name;
  document.getElementById('clntActEdit').onclick = () => { m.classList.remove('active'); edtClnt(id); };
  document.getElementById('clntActDel').onclick = () => { m.classList.remove('active'); openDeleteOptions(id); };
  m.classList.add('active');
};
;
(function(){
  const base = window.rndClnt;
  const modal = document.getElementById('clntSortModal');
  let mode = '';
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'clntSortBtn'; btn.textContent = '⇅';
  btn.title = 'فرز'; btn.setAttribute('aria-label', 'فرز القائمة');
  btn.onclick = () => modal.classList.add('active');
  document.querySelector('#addClientScreen button[onclick="triggerAndroidPrint()"]').after(btn);
  window.rndClnt = function(){
    base();
    const box = document.getElementById('clntCnt'); if(!box) return;
    const names = new Map(DB.get('clients', []).map(c => [String(c.id), c.name]));
    let rows = Array.from(box.querySelectorAll('.l-item')).map(el => {
      const id = el.dataset.id;
      return { el, name: names.get(id) || '', bal: (el.querySelector('.cl-bal')?.textContent || '0').replace(/,/g,'') * 1 };
    });
    if(!rows.length) return;
    const amt = r => Math.abs(r.bal);
    const byName = (a,b) => a.name.localeCompare(b.name, 'ar');
    const pct = new Map(DB.get('partners', []).map(p => [p.name.trim().toLowerCase(), parseFloat(p.sharePercent) || 0]));
    const key = r => r.name.trim().toLowerCase();
    const partners = rows.filter(r => pct.has(key(r))).sort((a,b) => pct.get(key(b)) - pct.get(key(a)));
    let others = rows.filter(r => !pct.has(key(r))).sort(byName);
    if(mode === 'for') others = others.filter(r => r.bal < 0).sort((a,b) => amt(b) - amt(a));
    if(mode === 'against') others = others.filter(r => r.bal > 0).sort((a,b) => amt(b) - amt(a));
    if(mode === 'max') others.sort((a,b) => amt(b) - amt(a));
    if(mode === 'min') others.sort((a,b) => (!a.bal - !b.bal) || amt(a) - amt(b));
    if(mode === 'za') others.sort((a,b) => byName(b,a));
    rows = [...partners, ...others];
    partners.forEach(r => r.el.classList.add('prt-card'));
    rows.forEach(r => { const v = r.el.querySelector('.cl-bal'); if(v) v.style.color = r.bal < 0 ? '#16a34a' : (r.bal > 0 ? '#dc2626' : ''); });
    const theirs = rows.reduce((s,r) => s + (r.bal < 0 ? -r.bal : 0), 0);
    const owed = rows.reduce((s,r) => s + (r.bal > 0 ? r.bal : 0), 0);
    box.replaceChildren(...rows.map(r => r.el));
    if(partners.length && others.length) partners[partners.length - 1].el.insertAdjacentHTML('afterend', '<div style="height:3px;background:#0284c7;border-radius:2px;margin:8px 0;"></div>');
    if(!rows.length) box.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:15px;">لا توجد نتائج مطابقة</div>';
    box.insertAdjacentHTML('beforeend', `<div class="clnt-sum">
      <div style="color:var(--succ)">إجمالي الذين لهم (${rows.filter(r=>r.bal<0).length})<b>${theirs.toLocaleString('en-US')}</b></div>
      <div style="color:var(--danger)">إجمالي الذين عليهم (${rows.filter(r=>r.bal>0).length})<b>${owed.toLocaleString('en-US')}</b></div>
    </div>`);
  };
  modal.querySelectorAll('[data-s]').forEach(o => o.onclick = () => {
    mode = o.dataset.s;
    modal.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === o));
    btn.classList.toggle('on', !!mode);
    modal.classList.remove('active');
    window.rndClnt();
  });
  window.addEventListener('load', () => window.rndClnt());
})();
;
document.body.appendChild(document.getElementById('irrEntryModal'));
;
window.opnClntForm = function(){
  if(!document.getElementById('addClientScreen').classList.contains('active')) goSch('addClientScreen');
  rstClnt();
  document.getElementById('clntFormModal').classList.add('active');
};
window.clsClntForm = function(){
  rstClnt();
  document.getElementById('clntFormModal').classList.remove('active');
};
;
(function(){
  const choice = document.getElementById('addChoiceModal');
  const modal = document.getElementById('payEntryModal');
  const form = document.getElementById('payId').closest('.no-print');
  const mark = document.createComment('payForm');
  form.before(mark);
  const homeStyle = form.getAttribute('style');
  new MutationObserver(() => {
    if(modal.classList.contains('active') || mark.nextSibling === form) return;
    form.setAttribute('style', homeStyle);
    mark.after(form);
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  const baseRst = window.rstPay;
  window.rstPay = function(){ baseRst(); modal.classList.remove('active'); };
  function openPayFor(c){
    rstPay();
    document.querySelector('input[name="pTyp"][value="deposit"]').checked = true;
    document.getElementById('payClntId').value = c.id;
    document.getElementById('payClntDsp').innerText = c.name;
    upSum(c.id);
    form.removeAttribute('style');
    document.getElementById('payEntryBody').appendChild(form);
    modal.classList.add('active');
  }
  window.editPayInModal = function(id){
    rstPay(); edtPay(id);
    form.removeAttribute('style');
    document.getElementById('payEntryBody').appendChild(form);
    modal.classList.add('active');
  };
  window.openPayBlank = function(){
    rstPay();
    document.querySelector('input[name="pTyp"][value="deposit"]').checked = true;
    form.removeAttribute('style');
    document.getElementById('payEntryBody').appendChild(form);
    modal.classList.add('active');
  };
  window.opnAddChoice = function(id){
    const c = DB.get('clients', []).find(x => x.id == id); if(!c) return;
    document.getElementById('addChoiceNam').textContent = c.name;
    document.getElementById('addChoiceIrr').onclick = () => { choice.classList.remove('active'); addIrrFor(id); };
    document.getElementById('addChoicePay').onclick = () => { choice.classList.remove('active'); openPayFor(c); };
    choice.classList.add('active');
  };
})();
;
window.openDeleteOptions = function(id){
  const c = DB.get('clients', []).find(x => x.id == id); if(!c) return;
  const m = document.getElementById('delOptModal');
  document.getElementById('delOptName').textContent = c.name;
  m.querySelectorAll('[data-del]').forEach(btn => btn.onclick = () => {
    const what = btn.dataset.del;
    m.classList.remove('active');
    if(what === 'account') return delClnt(id);
    const pr = DB.get('partners', []).find(p => p.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    const keys = [String(c.id)]; if(pr) keys.push('partner_' + pr.id);
    const mine = p => keys.includes(String(p.clientId)) || (pr && String(p.partnerId) === String(pr.id));
    const label = {all:'جميع سجلات', irr:'سجلات السقو الخاصة بـ', pay:'سجلات المسلمات الخاصة بـ', wd:'سجلات السحبيات الخاصة بـ'}[what];
    if(!confirm(`تأكيد الحذف: هل تريد حذف ${label} ${c.name}؟\nلا يمكن التراجع عن الحذف.` + (pr && (what === 'all' || what === 'irr') ? '\nتنبيه: العميل شريك، وحذف السقو يغيّر دخل المشروع ونصيب الشركاء.' : ''))) return;
    if(what === 'all' || what === 'irr') DB.set('irrigations', DB.get('irrigations', []).filter(i => !keys.includes(String(i.clientId))));
    if(what === 'all') DB.set('payments', DB.get('payments', []).filter(p => !mine(p)));
    if(what === 'pay') DB.set('payments', DB.get('payments', []).filter(p => !(mine(p) && p.type === 'deposit')));
    if(what === 'wd') DB.set('payments', DB.get('payments', []).filter(p => !(mine(p) && p.type === 'withdraw')));
    [window.rndClnt, window.rndIrr, window.rndPay, window.updateDashboardKPIs].forEach(f => { if(typeof f === 'function') f(); });
    showToast('تم الحذف', 'warn');
  });
  m.classList.add('active');
};
;
(function(){
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const num = n => dropFraction(n).toLocaleString('en-US');
  const signed = n => '\u200E' + num(n);
  let cid = null, data = null;
  const monthName = d => `${d.slice(0,4)}/${d.slice(5,7)}`;
  function periodView(){
    const from = $('ldgF').value || getCurrentMonthBounds().start, to = $('ldgT').value || getCurrentMonthBounds().end;
    const all = data.ops.filter(o => o.date).reverse();
    let prev = getClientPrevMoneySigned(data.c);
    all.filter(o => o.date < from).forEach(o => prev += o.debit ? o.amt : -o.amt);
    const shares = all.filter(o => o.share && o.date.slice(0,7) >= from.slice(0,7) && o.date.slice(0,7) <= to.slice(0,7));
    const moves = all.filter(o => !o.share && o.date >= from && o.date <= to);
    const side = prev > 0 ? ' عليكم' : (prev < 0 ? ' لكم' : '');
    const before = from.endsWith('-01') ? `شهر ${monthName(from)}` : `تاريخ ${fmtDate(from)}`;
    let bal = prev, deb = Math.max(prev,0), crd = Math.max(-prev,0);
    const rows = [...shares, ...moves].map(o => {
      if(o.debit){ bal += o.amt; deb += o.amt; } else { bal -= o.amt; crd += o.amt; }
      return {...o, bal};
    });
    rows.unshift({date:'', time:'', debit:prev > 0, amt:Math.abs(prev), text:`رصيد سابق${side} من قبل ${before}`, bal:prev});
    return {rows, deb, crd, bal};
  }
  function collect(id){
    const c = DB.get('clients', []).find(x => x.id == id); if(!c) return null;
    const pr = DB.get('partners', []).find(p => p.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    const keys = [String(c.id)]; if(pr) keys.push('partner_' + pr.id);
    const ops = [];
    DB.get('irrigations', []).filter(i => keys.includes(String(i.clientId))).forEach(i => {
      const word = i.optionType === 'freeTank' ? 'خزان' : 'سقو';
      ops.push({kind:'irr', sent:i.sent, id:i.id, date:i.date || '', time:i.startTime || '', debit:true, amt:parseFloat(i.cost) || 0,
        text:`${word} من ${fmt12(i.startTime)} إلى ${fmt12(i.endTime)}، مستهلك ${fmtHrs(getRecordHoursDecimal(i))}`});
    });
    DB.get('payments', []).filter(p => keys.includes(String(p.clientId)) || (pr && String(p.partnerId) === String(pr.id))).forEach(p => {
      const kind = p.paymentKind || (p.fuel > 0 && p.amount > 0 ? 'both' : (p.fuel > 0 ? 'diesel' : 'money'));
      const debit = p.type === 'withdraw';
      let text = p.notes || (debit ? 'سحب' : 'مسلّم');
      if(isDieselEnabled() && kind !== 'money' && p.fuel > 0) text += ` (ديزل ${p.fuel})`;
      const t = Number(p.id) > 1e12 ? new Date(Number(p.id)).toTimeString().slice(0,5) : '';
      ops.push({kind:'pay', sent:p.sent, id:p.id, date:p.date || '', time:t, debit, amt:kind === 'diesel' ? 0 : (parseFloat(p.amount) || 0), text});
    });
    if(pr && typeof calcPrtSt === 'function') {
      const months = new Set([...DB.get('irrigations', []), ...DB.get('expenses', [])].map(x => (x.date || '').slice(0,7)).filter(Boolean));
      const now = getCurrentMonthBounds().monthStr;
      months.forEach(m => {
        const share = calcPrtSt(pr, m, null, null).totSh || 0;
        if(!share || m > now) return;
        const [y, mo] = m.split('-');
        const end = `${m}-${String(new Date(y, mo, 0).getDate()).padStart(2,'0')}`;
        ops.push({share:true, id:0, date:end, time:'', debit:share < 0, amt:Math.abs(share), text:`${share < 0 ? 'نصيبك من خسارة' : 'نصيبك من صافي شغل'} شهر ${monthName(m)}`});
      });
    }
    ops.sort((a,b) => a.date.localeCompare(b.date) || !!a.share - !!b.share || (a.time ? irrDayOrder(a.time) : -1) - (b.time ? irrDayOrder(b.time) : -1) || a.id - b.id);
    const prev = getClientPrevMoneySigned(c);
    let bal = prev, deb = Math.max(prev,0), crd = Math.max(-prev,0);
    ops.forEach(o => { if(o.debit){ bal += o.amt; deb += o.amt; } else { bal -= o.amt; crd += o.amt; } o.bal = bal; });
    if(prev) ops.unshift({date:'', time:'', debit:prev > 0, amt:Math.abs(prev), text:'رصيد سابق', bal:prev});
    return {c, pr, ops:ops.reverse(), deb, crd, bal};
  }
  window.ledgerBalance = (id, upto) => {
    const d = collect(id); if(!upto) return d.bal;
    const irs = new Map(DB.get('irrigations', []).map(i => [String(i.id), i]));
    return d.ops.filter(o => o.date && inUpto(upto, o.date, o.kind === 'irr' ? irs.get(String(o.id)) : null, o.kind === 'pay' ? o : null))
      .reduce((t, o) => t + (o.debit ? o.amt : -o.amt), getClientPrevMoneySigned(d.c));
  };
  const netText = b => b > 0 ? `عليه: ${num(b)}` : (b < 0 ? `له: ${num(-b)}` : 'متزن');
  function render(){
    data = collect(cid); if(!data) return closeLedger();
    $('ldgNam').textContent = data.c.name;
    const view = periodView(); data.view = view.rows;
    $('ldgBody').innerHTML = view.rows.map((o,n) => `<div class="ldg-row${o.share ? ' sh' : ''}" data-n="${n}"><span>${o.date ? fmtDate(o.date) : '—'}</span><b>${num(o.amt)}</b><span>${esc(o.text)} ${o.sent ? SENT_MARK : ''}</span><span class="${o.debit ? 'ldg-dn' : 'ldg-up'}">${o.debit ? '▼' : '▲'}</span><span dir="ltr">${num(o.bal)}</span></div>`).join('');
    $('ldgDeb').textContent = 'عليه: ' + num(view.deb);
    $('ldgCrd').textContent = 'له: ' + num(view.crd);
    $('ldgNet').textContent = 'الرصيد ' + netText(view.bal);
  }
  window.openLedger = id => { cid = id; const month = getCurrentMonthBounds();
    $('ldgF').value = $('ldgFrom').value = month.start;
    $('ldgT').value = $('ldgTo').value = month.end; $('ldg').classList.add('on'); render(); };
  window.ledgerFilter = () => { $('ldgFrom').value = $('ldgF').value; $('ldgTo').value = $('ldgT').value; render(); };
  window.closeLedger = () => $('ldg').classList.remove('on');
  $('ldgBody').onclick = e => {
    const row = e.target.closest('.ldg-row'); if(!row) return;
    const o = data.view[row.dataset.n]; if(!o.kind) return;
    const m = $('ldgOpModal');
    $('ldgOpEdit').onclick = () => { m.classList.remove('active'); o.kind === 'irr' ? edtIrr(o.id) : editPayInModal(o.id); };
    let send = $('ldgOpSend');
    if(!send){ send = document.createElement('button'); send.id = 'ldgOpSend'; send.className = 'btn b-prim'; send.textContent = '📤 إرسال للعميل'; $('ldgOpEdit').before(send); }
        send.onclick = () => { m.classList.remove('active'); o.kind === 'irr' ? sendIrrRecord(o.id) : sendPayRecord(o.id); };
    $('ldgOpDel').onclick = () => { m.classList.remove('active'); o.kind === 'irr' ? delIrr(o.id) : delPay(o.id); render(); };
    m.classList.add('active');
  };
  ['irrEntryModal','payEntryModal','irrSuccessModal','paySuccessModal'].forEach(i => new MutationObserver(() => {
    if($('ldg').classList.contains('on') && !$(i).classList.contains('active')) render();
  }).observe($(i), {attributes:true, attributeFilter:['class']}));
  function partnerFoot(pr, from, to){
    const st = calcPrtSt(pr, null, from, to), cfg = DB.get('sys_config', {}) || {};
    const period = from.slice(0,7) === to.slice(0,7)
      ? `لشهر ${from.slice(0,4)}/${from.slice(5,7)}`
      : `للفترة من ${from.split('-').reverse().join('-')} إلى ${to.split('-').reverse().join('-')}`;
    const rate = (parseFloat(cfg.hourPrice) || 0) - (parseFloat(cfg.laborRate) || 0);
    const hours = fmtHrs(st.totalPumpHours);
    const value = st.totPrj - st.totalLaborCost;
    const match = Math.abs(dropFraction(st.totalPumpHours * rate) - value) <= 1;
    const work = match ? `${hours} ساعة × ${num(rate)}` : `${hours} ساعة (حسب المبالغ المسجلة)`;
    const loss = st.netProjectIncome < 0;
    return `<div class="pf"><div>ملخص شغل المضخة ${period}</div>
<div>ساعات الشغل = ${work} = ${num(value)} ر.ي</div>
<div>مبلغ الخرج = ${num(st.totExp)} ر.ي</div>
<div class="net${loss ? ' loss' : ''}">${loss ? 'خسارة' : 'الصافي'} بعد خصم الخرج = ${num(Math.abs(st.netProjectIncome))} ر.ي</div></div>`;
  }
  function buildDoc(){
    render();
    const cfg = DB.get('sys_config', {}) || {};
    const month = getCurrentMonthBounds();
    const from = $('ldgFrom').value || month.start, to = $('ldgTo').value || month.end;
    $('ldgFrom').value = from; $('ldgTo').value = to;
    const day = d => d.split('-').reverse().join('-');
    const all = data.ops.filter(o => o.date).reverse();
    let prev = getClientPrevMoneySigned(data.c);
    all.filter(o => o.date < from).forEach(o => prev += o.debit ? o.amt : -o.amt);
    let bal = prev, deb = 0, crd = 0;
    const before = new Date(from + 'T12:00:00'); before.setDate(before.getDate() - 1);
    const row = (date, text, d, c, r, cls = '') => `<tr class="${cls}"><td>${date}</td><td class="t">${text}</td><td>${d}</td><td>${c}</td><td dir="ltr">${r}</td></tr>`;
    let rows = prev ? row(day(before.toISOString().slice(0,10)), 'رصيد سابق', prev > 0 ? num(prev) : '', prev < 0 ? num(-prev) : '', num(prev)) : '';
    all.filter(o => o.date >= from && o.date <= to).forEach(o => {
      if(o.debit){ bal += o.amt; deb += o.amt; } else { bal -= o.amt; crd += o.amt; }
      rows += row(day(o.date), (o.kind ? (o.debit ? 'عليكم ' : 'لكم ') : '') + esc(o.text), o.debit ? num(o.amt) : '', o.debit ? '' : num(o.amt), num(bal), o.share ? 'sh' : '');
    });
    data.period = {bal, from: day(from), to: day(to)};
    $('ldgDoc').innerHTML = `<div class="stm">
<div class="hd"><div><b>إدارة المشروع</b><br>${esc(cfg.ownerName || '')}<br>${esc(cfg.projectPhone || getAdminCredentials().phone || '')}</div><div class="logo"><svg width="48" height="56" viewBox="0 0 48 56"><path d="M24 2C24 2 6 24 6 36a18 18 0 0 0 36 0C42 24 24 2 24 2Z" fill="#0284c7"/><path d="M11 37q6.5-6 13 0t13 0M13 45q5.5-5 11 0t11 0" fill="none" stroke="#fff" stroke-width="3"/></svg>${(DB.get('sys_config',{})||{}).projectName || ''}</div><div>الرجاء سرعة سداد ما عليكم مع كامل التقدير والإحترام</div></div>
<div class="ttl">كشف حساب ${esc(data.c.name)}<br>من تاريخ: ${day(from)} &emsp; إلى تاريخ: ${day(to)}</div>
<table><thead><tr><th style="width:15%">التاريخ</th><th style="width:52%">التفاصيل</th><th style="width:11%">عليه</th><th style="width:11%">له</th><th style="width:11%">الرصيد</th></tr></thead><tbody>${rows}
<tr><th colspan="2" class="t">إجمالي العمليات خلال الفترة</th><th>${num(deb)}</th><th>${num(crd)}</th><th></th></tr>
<tr><th colspan="2" class="t">رصيد سابق</th><th>${prev > 0 ? num(prev) : ''}</th><th>${prev < 0 ? num(-prev) : ''}</th><th></th></tr>
<tr><th colspan="2" class="t">الرصيد الإجمالي - ${bal > 0 ? 'عليه' : (bal < 0 ? 'له' : 'متزن')}</th><th colspan="3">${num(Math.abs(bal))}</th></tr></tbody></table>
${data.pr ? partnerFoot(data.pr, from, to) : `<p>* مراجعة هذه الفاتورة خلال 24 ساعة من استلامها فقط، وأي مبلغ مسلم من المسقي ولا يطالب بسند من إدارة المشروع فإن الإدارة غير مسؤولة</p>`}</div>`;
  }
  const fileName = () => `${data.c.name} من ${data.period.from} إلى ${data.period.to}`.replace(/[\\/:*?"<>|#]/g, ' ') + '.pdf';
  async function pdf(html){
    if(!html){ buildDoc(); html = $('ldgDoc').innerHTML; }
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;width:718px';
    box.innerHTML = html;
    document.body.appendChild(box);
    const el = box.firstElementChild, top = el.getBoundingClientRect().top;
    const H = Math.ceil(el.getBoundingClientRect().height) + 24;
    const cuts = [...el.querySelectorAll('tr,.pf')].map(r => Math.floor(r.getBoundingClientRect().bottom - top));
    const css = [...document.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch(e) { return []; } })
      .filter(r => r.selectorText && r.selectorText.includes('.stm')).map(r => r.cssText).join('\n');
    const xml = new XMLSerializer().serializeToString(el);
    box.remove();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="718" height="${H}"><foreignObject width="718" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" dir="rtl"><style><![CDATA[${css}]]></style>${xml}</div></foreignObject></svg>`;
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const K = 2.5, pageH = Math.floor(718 * (842 - 40) / (595 - 40)), pages = [];
    for(let y = 0; y < H - 24; ){
      let end = H;
      if(H - y > pageH) end = Math.max(...cuts.filter(c => c > y && c <= y + pageH), 0) || y + pageH;
      const cv = document.createElement('canvas');
      cv.width = 718 * K; cv.height = Math.ceil((end - y) * K);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, -y * K, 718 * K, H * K);
      pages.push({w:cv.width, h:cv.height, jpg:atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1])});
      y = end;
    }
    return makePdf(pages);
  }
  window.htmlToPdf = pdf;
  function makePdf(pages){
    let out = '%PDF-1.4\n'; const offs = [];
    const obj = (n, body) => { offs[n] = out.length; out += `${n} 0 obj\n${body}\nendobj\n`; };
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((p,i) => `${3 + i*3} 0 R`).join(' ')}]>>`);
    pages.forEach((p, i) => {
      const n = 3 + i*3, w = 555, h = +(555 * p.h / p.w).toFixed(2);
      const draw = `q ${w} 0 0 ${h} 20 ${(822 - h).toFixed(2)} cm /I Do Q`;
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
      obj(n+1, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
      obj(n+2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>\nstream\n${p.jpg}\nendstream`);
    });
    const xref = out.length;
    out += `xref\n0 ${offs.length}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10,'0') + ' 00000 n \n').join('');
    out += `trailer\n<</Size ${offs.length}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], {type:'application/pdf'});
  }
  window.ledgerPreview = () => {
    buildDoc(); $('ldgPrev').classList.add('on');
    $('ldgDoc').style.zoom = Math.min(1, ($('ldgPaper').clientWidth - 16) / 718);
  };
  window.ledgerSave = async () => {
    try {
      const blob = await pdf();
      const name = fileName();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      const file = new File([blob], name, {type:'application/pdf'});
      const canFile = !!(navigator.canShare && navigator.canShare({files:[file]}));
      let phone = forceEnglishNumbers(String(data.c.phone || '')).replace(/\D/g, '').replace(/^00/, '');
      if(/^7\d{8}$/.test(phone)) phone = '967' + phone;
      const {bal, from, to} = data.period;
      const text = `كشف حساب: ${data.c.name}\nمن ${from} إلى ${to}\nالرصيد الإجمالي ${netText(bal)}`;
      const fileBtn = $('ldgSendFile'), chatBtn = $('ldgSendChat');
      fileBtn.style.display = canFile ? '' : 'none';
      fileBtn.onclick = () => navigator.share({files:[file]}).catch(() => {});
      chatBtn.style.display = phone ? '' : 'none';
      chatBtn.onclick = () => window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
      $('ldgSendNote').textContent = !phone ? 'لا يوجد رقم هاتف محفوظ لهذا العميل'
        : (canFile ? 'رقم العميل: ' + phone : 'أرفق الملف المحفوظ من داخل المحادثة');
      $('ldgSendModal').classList.add('active');
    } catch(e) { showToast('تعذر حفظ الملف', 'error'); }
  };
  window.ledgerShare = async () => {
    buildDoc();
    const {bal, from, to} = data.period;
    const text = `كشف حساب: ${data.c.name}\nمن ${from} إلى ${to}\nالرصيد الإجمالي ${netText(bal)}`;
    try {
      if(navigator.canShare){
        const file = new File([await pdf()], fileName(), {type:'application/pdf'});
        if(navigator.canShare({files:[file]})) return await navigator.share({files:[file]});
      }
    } catch(e) { if(e.name === 'AbortError') return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };
})();
;
(function(){
  const $ = id => document.getElementById(id);
  const screen = $('partnersScreen');
  const n = v => dropFraction(v).toLocaleString('en-US');
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const dmy = d => d.split('-').reverse().join('-');
  let title = '';
  function draw(){
    const month = getCurrentMonthBounds();
    const from = $('shF').value || month.start, to = $('shT').value || month.end;
    $('shF').value = from; $('shT').value = to;
    $('shSend').style.display = 'none';
    const list = DB.get('partners', []).slice().sort((a,b) => b.sharePercent - a.sharePercent);
    const cfg = DB.get('sys_config', {}) || {};
    const st = calcPrtSt(list[0] || {id:0, name:'', sharePercent:0}, null, from, to);
    const rate = (parseFloat(cfg.hourPrice) || 0) - (parseFloat(cfg.laborRate) || 0);
    const value = st.totPrj - st.totalLaborCost, hours = fmtHrs(st.totalPumpHours);
    const match = Math.abs(dropFraction(st.totalPumpHours * rate) - value) <= 1;
    const bar = $('mainTopBar');
    const fixed = bar && /sticky|fixed/.test(getComputedStyle(bar).position);
    const head = fixed ? bar.offsetHeight : 0, dates = $('shF').parentElement;
    dates.style.top = head + 'px';
    $('shSum').style.setProperty('--shTop', (head + dates.offsetHeight) + 'px');
    title = from.slice(0,7) === to.slice(0,7) ? `ملخص شغل شهر ${from.slice(0,4)}/${from.slice(5,7)}` : `ملخص شغل الفترة من ${dmy(from)} إلى ${dmy(to)}`;
    let total = 0;
    const tithe = Math.max(st.netProjectIncome, 0);
    const rows = list.map(p => {
      const share = calcPrtSt(p, null, from, to).totSh; total += share;
      return `<tr><td>${esc(p.name)} (${p.sharePercent}%)</td><td>${share < 0 ? 'خسارة ' : ''}${n(Math.abs(share))}</td></tr>`;
    }).join('');
    const loss = st.netProjectIncome < 0;
    $('shSum').innerHTML = `<div class="stm" style="width:100%"><div class="sum"><h2>${title}</h2>
<div>الساعات = <span class="hrs">( ${hours} )</span> ${match ? `× ${n(rate)}` : '(حسب المبالغ المسجلة)'} = ${n(value)} ر.ي</div>
<div class="khl">الخرج = ${n(st.totExp)} ر.ي<span class="net" style="margin-right:30px;">${loss ? 'الخسارة' : 'الصافي'} = ${n(Math.abs(st.netProjectIncome))} ر.ي</span></div>
<div class="ushr"><span>العشر = ${n(tithe / 10)} ر.ي</span><span>نصف العشر = ${n(tithe / 20)} ر.ي</span><span>ربع العشر = ${n(tithe / 40)} ر.ي</span></div>
<table><thead><tr><th style="width:66.66%">اسم الشريك ونسبته</th><th style="width:33.34%">النصيب</th></tr></thead><tbody>${rows}
<tr><th>مجموع الأنصبة</th><th>${total < 0 ? 'خسارة ' : ''}${n(Math.abs(total))}</th></tr></tbody></table>
<div class="sig">المدير / ${esc(cfg.ownerName || '')}</div></div></div>`;
  }
  $('shF').onchange = $('shT').onchange = draw;
  new MutationObserver(() => {
    const active = screen.classList.contains('active');
    if(active && !screen.dataset.open){ $('shF').value = $('shT').value = ''; draw(); }
    screen.dataset.open = active ? '1' : '';
  }).observe(screen, {attributes:true, attributeFilter:['class']});
  const sheet = () => $('shSum').innerHTML.replace('style="width:100%"', '');
  $('shPrint').onclick = () => {
    draw();
    $('shDoc').innerHTML = sheet();
    $('shPrev').classList.add('on');
    $('shDoc').style.zoom = Math.min(1, ($('shPrev').clientWidth - 16) / 718);
  };
  $('shClose').onclick = () => $('shPrev').classList.remove('on');
  $('shDo').onclick = async () => {
    try {
      const html = sheet();
      const blob = await htmlToPdf(html), name = title.replace(/\//g, '-') + '.pdf';
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = name;
      document.body.appendChild(link); link.click(); link.remove();
      const file = new File([blob], name, {type:'application/pdf'});
      if(navigator.canShare && navigator.canShare({files:[file]})){
        $('shSend').style.display = '';
        $('shClose').click();
        $('shSend').onclick = () => navigator.share({files:[file]}).catch(() => {});
      }
      showToast('تم حفظ الملف', 'success');
    } catch(e) { showToast('تعذر حفظ الملف', 'error'); }
  };
})();
;
(function(){
  const list = document.getElementById('clntCnt');
  let timer = null, long = false, x = 0, y = 0;
  const cardOf = e => e.target.closest('.cl-add') ? null : e.target.closest('.clnt-card');
  const cancel = () => clearTimeout(timer);
  const open = card => { if(long) return; cancel(); long = true; opnClntAct(Number(card.dataset.id)); };
  list.addEventListener('pointerdown', e => {
    cancel(); long = false;
    const card = cardOf(e); if(!card) return;
    x = e.clientX; y = e.clientY;
    timer = setTimeout(() => open(card), 550);
  });
  list.addEventListener('pointermove', e => { if(Math.hypot(e.clientX - x, e.clientY - y) > 10) cancel(); });
  ['pointerup','pointercancel','pointerleave'].forEach(t => list.addEventListener(t, cancel));
  list.addEventListener('contextmenu', e => { const card = cardOf(e); if(card){ e.preventDefault(); open(card); } });
  list.addEventListener('click', e => { if(long){ e.stopPropagation(); e.preventDefault(); long = false; } }, true);
})();
(function(){
  const $ = id => document.getElementById(id);
  const save = window.svClnt, edit = window.edtClnt;
  window.svClnt = function(){
    const adding = !$('clntId').value;
    const count = DB.get('clients', []).length;
    save();
    if(adding && DB.get('clients', []).length > count){
      $('clntFormModal').classList.add('active');
      $('clntNam').focus();
    }
  };
  window.edtClnt = function(id){
    rstClnt(); edit(id);
    const c = DB.get('clients', []).find(v => v.id == id); if(!c) return;
    const pr = DB.get('partners', []).find(p => p.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    if(pr){ $('clntTyp').value = 'partner'; $('clntPct').value = pr.sharePercent; }
    togClntTyp();
  };
})();
;
(function(){
  const $ = id => document.getElementById(id);
  const modal = $('payEntryModal');
  const focusAmount = () => {
    if(!modal.classList.contains('active')) return;
    if($('paySuccessModal').classList.contains('active')) return;
    $('pAmt').focus();
    if(document.activeElement !== $('pAmt')) setTimeout(() => $('pAmt').focus(), 320);
  };
  const done = $('paySuccessModal');
  document.body.appendChild(done);
  new MutationObserver(() => {
    if(done.classList.contains('active')) document.activeElement.blur(); else focusAmount();
  }).observe(done, {attributes:true, attributeFilter:['class']});
  const note = $('pNot');
  const grow = () => {
    note.style.setProperty('height', '42px', 'important');
    if(note.scrollHeight) note.style.setProperty('height', Math.max(42, note.scrollHeight + 2) + 'px', 'important');
  };
  note.addEventListener('input', grow);
  new MutationObserver(grow).observe(modal, {attributes:true, attributeFilter:['class']});
  const open = window.opnAddChoice;
  window.opnAddChoice = function(id){
    open(id);
    const pay = $('addChoicePay'), go = pay.onclick;
    pay.onclick = e => { go.call(pay, e); focusAmount(); };
  };
  const save = window.svPay;
  window.svPay = function(){
    if(!modal.classList.contains('active') || $('payId').value) return save();
    const cid = $('payClntId').value, name = $('payClntDsp').innerText, date = $('payDat').value;
    const type = document.querySelector('input[name="pTyp"]:checked').value;
    const count = DB.get('payments', []).length;
    save();
    if(DB.get('payments', []).length > count){
      modal.classList.add('active');
      $('payClntId').value = cid; $('payClntDsp').innerText = name; $('payDat').value = date;
      document.querySelector(`input[name="pTyp"][value="${type}"]`).checked = true;
      $('pAmt').value = ''; $('pNot').value = ''; grow();
      focusAmount();
    }
  };
})();
;
(function(){
  const screens = ['homeScreen','addIrrigationScreen','addClientScreen'].map(id => document.getElementById(id));
  ['clntFab','irrFab','payFab'].forEach(id => document.body.appendChild(document.getElementById(id)));
  const sync = () => document.body.classList.toggle('show-fabs', screens.some(s => s.classList.contains('active')));
  screens.forEach(s => new MutationObserver(sync).observe(s, {attributes:true, attributeFilter:['class']}));
  sync();
})();
;
document.getElementById('clntFormModal').addEventListener('click', e => {
  if(e.target.id === 'clntFormModal') clsClntForm();
});
;
function irrRange(){
  const from = document.getElementById('irF'), to = document.getElementById('irT');
  if(!from.value || !to.value) setIrrMode('day');
  return {from:from.value, to:to.value};
}
function setIrrMode(mode){
  const d = new Date(), two = n => String(n).padStart(2,'0');
  const y = d.getFullYear(), m = two(d.getMonth() + 1), today = `${y}-${m}-${two(d.getDate())}`;
  const ranges = {day:[today, today], month:[`${y}-${m}-01`, `${y}-${m}-${two(new Date(y, d.getMonth() + 1, 0).getDate())}`], year:[`${y}-01-01`, `${y}-12-31`]};
  document.getElementById('irF').value = ranges[mode][0];
  document.getElementById('irT').value = ranges[mode][1];
  document.querySelectorAll('#irModes button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
}
(function(){
  const $ = id => document.getElementById(id);
  const screen = $('addIrrigationScreen');
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const dmy = d => d.split('-').reverse().join('-');
  document.querySelectorAll('#irModes button').forEach(b => b.onclick = () => { setIrrMode(b.dataset.m); rndIrr(); });
  $('irF').onchange = $('irT').onchange = () => {
    document.querySelectorAll('#irModes button').forEach(b => b.classList.remove('on'));
    rndIrr();
  };
  new MutationObserver(() => {
    const active = screen.classList.contains('active');
    if(active && !screen.dataset.open){ setIrrMode('day'); rndIrr(); }
    screen.dataset.open = active ? '1' : '';
  }).observe(screen, {attributes:true, attributeFilter:['class']});
  function sheet(){
    const {from, to} = irrRange();
    const q = ($('srchIrr').value || '').trim().toLowerCase();
    const list = DB.get('irrigations', []).filter(i => (i.date || '') >= from && (i.date || '') <= to)
      .filter(i => !q || getEntityDisplayNameById(i.clientId, i.clientName).toLowerCase().includes(q) || (i.date || '').includes(q) || fmtDate(i.date || '').toLowerCase().includes(q))
      .sort((a,b) => (a.date || '').localeCompare(b.date || '') || irrDayOrder(a.startTime) - irrDayOrder(b.startTime));
    let hrs = 0, sum = 0;
    const gaps = !q && irrShowGaps() ? irrGaps(list) : null;
    const gapRow = g => g ? `<tr><td colspan="${from === to ? 5 : 6}" class="gp">${irrGapText(g)}</td></tr>` : '';
    const rows = list.map(i => {
      const h = getRecordHoursDecimal(i), c = parseFloat(i.cost) || 0; hrs += h; sum += c;
      return gapRow(gaps?.before.get(i.id)) + `<tr><td class="t">${esc(getEntityDisplayNameById(i.clientId, i.clientName))}</td>${from === to ? '' : `<td>${dmy(i.date)}</td>`}<td>${fmt12(i.startTime)}</td><td>${fmt12(i.endTime)}</td><td class="hr">${fmtHrs(h)}</td><td>${c.toLocaleString('en-US')}</td></tr>` + gapRow(gaps?.after.get(i.id));
    }).join('');
    const slash = d => d.split('-').join('/');
    const [y, m] = from.split('-');
    const lastDay = `${y}-${m}-${String(new Date(y, m, 0).getDate()).padStart(2,'0')}`;
    let title;
    if(from === to) title = `سجل سقو يوم ${new Date(from + 'T12:00:00').toLocaleDateString('ar', {weekday:'long'})} بتاريخ ${slash(from)}`;
    else if(from === `${y}-${m}-01` && to === lastDay) title = `سجل سقو شهر ${Number(m)} لعام ${y}`;
    else if(from === `${y}-01-01` && to === `${y}-12-31`) title = `سجل سقو عام ${y}م<br>من تاريخ ${slash(from)} إلى تاريخ ${slash(to)}`;
    else title = `سجل سقو من تاريخ ${slash(from)} إلى تاريخ ${slash(to)}`;
    const owner = (DB.get('sys_config', {}) || {}).ownerName || '';
    const one = from === to;
    let note = '';
    if(one && !q){
      let busy = 0, end = 0;
      list.forEach(i => {
        if(!i.startTime || !i.endTime) return;
        const s = irrDayOrder(i.startTime), e = Math.min(1440, s + (irrDayOrder(i.endTime) - s + 1440) % 1440);
        if(e > end){ busy += e - Math.max(s, end); end = e; }
      });
      const off = (1440 - busy) / 60, day = new Date(from + 'T12:00:00').toLocaleDateString('ar', {weekday:'long'});
      note = `<div class="note"><span>ملاحظة / ساعات الشغل = ${fmtHrs(hrs)}</span><span>ساعات الانطفاء = ${fmtHrs(off)}</span><span>إجمالي = ${fmtHrs(hrs + off)}</span></div>`;
    }
    return `<div class="stm irr${one ? ' day' : ''}"><div class="brand"><svg width="48" height="56" viewBox="0 0 48 56"><path d="M24 2C24 2 6 24 6 36a18 18 0 0 0 36 0C42 24 24 2 24 2Z" fill="#0284c7"/><path d="M11 37q6.5-6 13 0t13 0M13 45q5.5-5 11 0t11 0" fill="none" stroke="#fff" stroke-width="3"/></svg>${(DB.get('sys_config',{})||{}).projectName || ''}</div>
<div class="ttl">${title}${q ? '<br>' + esc($('srchIrr').value.trim()) : ''}</div>
<table><thead><tr>${one ? '<th style="width:36%">الاسم</th><th style="width:18%">البداية</th><th style="width:18%">النهاية</th><th style="width:13%">الوقت</th><th style="width:15%">القيمة</th>' : '<th style="width:34%">الاسم</th><th style="width:17%">التاريخ</th><th style="width:12%">البداية</th><th style="width:12%">النهاية</th><th style="width:13%">الوقت</th><th style="width:12%">القيمة</th>'}</tr></thead><tbody>${rows}
<tr><th colspan="${from === to ? 3 : 4}" class="t">الإجمالي</th><th>${fmtHrs(hrs)}</th><th>${sum.toLocaleString('en-US')}</th></tr></tbody></table>
<div class="mgr">مدير المشروع / ${esc(owner)}</div>${note}</div>`;
  }
  $('irPrint').onclick = () => {
    $('irDoc').innerHTML = sheet();
    $('irrPrev').classList.add('on');
    $('irDoc').style.zoom = Math.min(1, ($('irrPrev').clientWidth - 16) / 718);
  };
  $('irClose').onclick = () => $('irrPrev').classList.remove('on');
  $('irDo').onclick = async () => {
    try {
      const {from, to} = irrRange(), name = `سجل السقو من ${dmy(from)} إلى ${dmy(to)}.pdf`;
      const blob = await htmlToPdf(sheet());
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = name;
      document.body.appendChild(link); link.click(); link.remove();
      showToast('تم حفظ الملف', 'success');
      const file = new File([blob], name, {type:'application/pdf'});
      if(navigator.canShare && navigator.canShare({files:[file]})) await navigator.share({files:[file]});
    } catch(e) { if(e.name !== 'AbortError') showToast('تعذر حفظ الملف', 'error'); }
  };
})();
;
(function(){
  const inp = document.getElementById('srchIrr'), wrap = inp.parentElement;
  const sug = document.createElement('div'); sug.id = 'irSug';
  wrap.style.position = 'relative'; wrap.appendChild(sug);
  inp.placeholder = '🔍 اكتب اسم العميل...'; inp.autocomplete = 'off';
  const close = () => sug.style.display = 'none';
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    const names = q ? [...new Set(DB.get('clients', []).map(c => c.name))]
      .filter(n => n.toLowerCase().includes(q)).sort((a,b) => a.localeCompare(b, 'ar')) : [];
    sug.replaceChildren(...names.map(n => {
      const d = document.createElement('div'); d.textContent = n;
      d.onclick = () => { inp.value = n; close(); inp.blur(); rndIrr(); };
      return d;
    }));
    sug.style.display = names.length ? 'block' : 'none';
  });
  document.addEventListener('click', e => { if(!wrap.contains(e.target)) close(); });
  const fit = () => {
    const h = document.getElementById('irT').offsetHeight;
    if(h) document.getElementById('irPrint').style.setProperty('height', h + 'px', 'important');
  };
  new MutationObserver(() => { close(); fit(); }).observe(document.getElementById('addIrrigationScreen'), {attributes:true, attributeFilter:['class']});
})();
;
(function(){
  const inp = document.getElementById('srchIrr');
  const holder = document.createElement('div'); holder.style.position = 'relative';
  inp.before(holder); holder.appendChild(inp);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'irClear'; btn.textContent = '✕'; btn.setAttribute('aria-label', 'مسح البحث');
  btn.onclick = () => { inp.value = ''; document.getElementById('irSug').style.display = 'none'; rndIrr(); };
  holder.appendChild(btn);
})();
;
(function(){
  const $ = id => document.getElementById(id);
  function nameBox(spanId, target, ids, after){
    const span = $(spanId), trg = span.closest('.sel-trg'), empty = span.textContent.trim();
    const box = document.createElement('div'); box.className = 'nbox';
    box.innerHTML = '<input type="text" autocomplete="off"><button type="button" aria-label="مسح الاسم">✕</button><div class="nsug"></div>';
    const [inp, btn, sug] = box.children;
    inp.id = spanId + 'Inp'; inp.placeholder = '🔍 اكتب اسم العميل...';
    trg.before(box); trg.style.display = 'none';
    const close = () => sug.style.display = 'none';
    const reset = () => ids.forEach(i => $(i).value = '');
    const sync = () => {
      const t = span.textContent.trim();
      inp.value = (t === empty || t.startsWith('اختر')) ? '' : t; close();
    };
    new MutationObserver(sync).observe(span, {childList:true, characterData:true, subtree:true});
    sync();
    inp.addEventListener('input', () => {
      reset();
      const q = inp.value.trim().toLowerCase();
      const list = q ? getUnifiedEntitiesList().filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)))
        .sort((a,b) => a.name.localeCompare(b.name, 'ar')) : [];
      sug.replaceChildren(...list.map(c => {
        const d = document.createElement('div'); d.textContent = c.name;
        d.onclick = () => { mTarget = target; slcMod(String(c.id), c.name); inp.value = c.name; close(); after(); };
        return d;
      }));
      sug.style.display = list.length ? 'block' : 'none';
    });
    btn.onclick = () => { reset(); span.textContent = empty; inp.value = ''; close(); inp.focus(); };
    document.addEventListener('click', e => { if(!box.contains(e.target)) close(); });
  }
  nameBox('irrDsp', 'irrigation', ['irrClntId'], () => { document.activeElement.blur(); });
  nameBox('payClntDsp', 'payment', ['payClntId','payPrtId'], () => $('pAmt').focus());
})();
;
(function(){
  const $ = id => document.getElementById(id);
  const modal = $('expModal'), name = $('expNam'), ops = $('expOpModal');
  const grow = () => {
    name.style.setProperty('height', '42px', 'important');
    if(name.scrollHeight) name.style.setProperty('height', Math.max(42, name.scrollHeight + 2) + 'px', 'important');
  };
  const open = () => { modal.classList.add('active'); grow(); $('expAmt').focus(); };
  const close = () => { modal.classList.remove('active'); rstExp(); };
  name.addEventListener('input', grow);
  $('expFab').onclick = () => { rstExp(); open(); };
  $('expCancel').onclick = close;
  modal.addEventListener('click', e => { if(e.target === modal) close(); });
  ops.addEventListener('click', e => { if(e.target === ops) ops.classList.remove('active'); });
  const save = window.svExp;
  window.svExp = function(){
    const editing = !!$('expId').value, date = $('expDat').value;
    save();
    if($('expNam').value || $('expAmt').value) return;
    if(editing) modal.classList.remove('active');
    else { $('expDat').value = date; grow(); $('expAmt').focus(); }
  };
  $('expCnt').addEventListener('click', e => {
    const row = e.target.closest('.exp-row'); if(!row) return;
    const x = DB.get('expenses', []).find(v => v.id == row.dataset.id); if(!x) return;
    $('expOpName').textContent = x.name;
    $('expOpEdit').onclick = () => { ops.classList.remove('active'); edtExp(x.id); open(); };
    $('expOpDel').onclick = () => { ops.classList.remove('active'); delExp(x.id); };
    ops.classList.add('active');
  });
  const screen = $('expensesScreen');
  new MutationObserver(() => {
    const active = screen.classList.contains('active');
    if(active && !screen.dataset.open){ $('exF').value = $('exT').value = ''; rndExp(); }
    screen.dataset.open = active ? '1' : '';
  }).observe(screen, {attributes:true, attributeFilter:['class']});
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const dmy = d => d.split('-').reverse().join('-');
  function sheet(){
    const list = expList().slice().reverse();
    const sum = list.reduce((t,x) => t + (parseFloat(x.amount) || 0), 0);
    const owner = (DB.get('sys_config', {}) || {}).ownerName || '';
    return `<div class="stm irr"><div class="brand"><svg width="48" height="56" viewBox="0 0 48 56"><path d="M24 2C24 2 6 24 6 36a18 18 0 0 0 36 0C42 24 24 2 24 2Z" fill="#0284c7"/><path d="M11 37q6.5-6 13 0t13 0M13 45q5.5-5 11 0t11 0" fill="none" stroke="#fff" stroke-width="3"/></svg>${(DB.get('sys_config',{})||{}).projectName || ''}</div><div class="ttl">سجل خرج المشروع<br>من تاريخ ${dmy($('exF').value)} إلى تاريخ ${dmy($('exT').value)}</div>
<table><thead><tr><th style="width:22%">التاريخ</th><th style="width:18%">المبلغ</th><th style="width:60%">بيان الخرج</th></tr></thead><tbody>${list.map(x => `<tr><td>${dmy(x.date || '')}</td><td>${(parseFloat(x.amount) || 0).toLocaleString('en-US')}</td><td class="t">${esc(x.name)}</td></tr>`).join('')}
<tr><th colspan="2">${sum.toLocaleString('en-US')} ر.ي</th><th class="t">إجمالي الخرج</th></tr></tbody></table><div class="mgr">مدير المشروع / ${esc(owner)}</div></div>`;
  }
  $('exPrint').onclick = () => {
    $('exDoc').innerHTML = sheet();
    $('expPrev').classList.add('on');
    $('exDoc').style.zoom = Math.min(1, ($('expPrev').clientWidth - 16) / 718);
  };
  $('exClose').onclick = () => $('expPrev').classList.remove('on');
  $('exDo').onclick = async () => {
    try {
      const file = `خرج المشروع من ${dmy($('exF').value)} إلى ${dmy($('exT').value)}.pdf`;
      const blob = await htmlToPdf(sheet());
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = file;
      document.body.appendChild(link); link.click(); link.remove();
      showToast('تم حفظ الملف', 'success');
      const f = new File([blob], file, {type:'application/pdf'});
      if(navigator.canShare && navigator.canShare({files:[f]})) await navigator.share({files:[f]});
    } catch(e) { if(e.name !== 'AbortError') showToast('تعذر حفظ الملف', 'error'); }
  };
})();
;
document.querySelectorAll('#dashModes button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#dashModes button').forEach(x => x.classList.toggle('on', x === b));
  updateDashboardKPIs();
});
;
(function(){
const $ = id => document.getElementById(id);
const num = v => dropFraction(v).toLocaleString('en-US');
const dmy = d => d.split('-').reverse().join('-');
const val = id => parseFloat(forceEnglishNumbers($(id).value)) || 0;
const people = () => DB.get('staff', []);
const txs = () => DB.get('staffTx', []);
let pid = null, rows = [], editing = null;
function ops(p){
  const hours = {};
  DB.get('irrigations', []).forEach(i => { if(i.date >= p.start) hours[i.date] = (hours[i.date] || 0) + getRecordHoursDecimal(i); });
  const mine = txs().filter(t => t.personId === p.id);
  const list = mine.filter(t => !t.wageDate).map(t => ({date:t.date, amt:t.amt, note:t.note || (t.amt > 0 ? 'إضافة له' : 'مبلغ عليه'), tx:t}));
  Object.keys(hours).forEach(d => {
    const fix = mine.find(t => t.wageDate === d);
    if(fix && fix.removed) return;
    const rate = p.rates.filter(r => r.from <= d).pop() || p.rates[0];
    list.push({date:d, wage:true, tx:fix, amt:fix ? fix.amt : dropFraction(hours[d] * rate.rate), note:fix && fix.note ? fix.note : `أجرة ${fmtHrs(hours[d])} ساعة × ${num(rate.rate)}`});
  });
  return list.sort((a,b) => a.date.localeCompare(b.date) || !!b.wage - !!a.wage);
}
const balance = p => ops(p).reduce((s,o) => s + o.amt, p.prev);
const tag = b => `<b class="${b < 0 ? 'sf-red' : (b > 0 ? 'sf-grn' : '')}">${num(Math.abs(b))} ${b < 0 ? 'عليه' : (b > 0 ? 'له' : '')}</b>`;
function drawList(){
  $('sfList').innerHTML = people().map(p => `<div class="sf-card" data-id="${p.id}"><button type="button" class="add">+</button><div><strong>${p.name}</strong><small>أجرة الساعة: ${num(p.rates[p.rates.length-1].rate)}</small></div>${tag(balance(p))}</div>`).join('') || '<p style="text-align:center;color:var(--muted)">اضغط + لإضافة المدير أو العامل</p>';
}
function view(){
  const p = people().find(x => x.id === pid);
  const from = $('sfF').value, to = $('sfT').value, all = ops(p);
  const open = all.filter(o => o.date < from).reduce((s,o) => s + o.amt, p.prev);
  const list = all.filter(o => o.date >= from && o.date <= to);
  let lah = Math.max(open,0), alayh = Math.max(-open,0);
  list.forEach(o => o.amt > 0 ? lah += o.amt : alayh -= o.amt);
  return {p, from, to, open, list, lah, alayh, bal:lah - alayh};
}
function ledgerDisplayItems(v){
  const dayCount = Math.round((new Date(v.to+'T12:00:00') - new Date(v.from+'T12:00:00')) / 86400000) + 1;
  if(dayCount <= 1) return v.list.map((o,i) => ({...o, sourceIndex:i, displayDate:dmy(o.date), clickable:true}));
  const buckets = new Map(), out = [];
  v.list.forEach((o,i) => {
    if(!o.wage){ out.push({...o, sourceIndex:i, displayDate:dmy(o.date), clickable:true}); return; }
    const month = o.date.slice(0,7);
    if(!buckets.has(month)) buckets.set(month,{month, date:month+'-01', amt:0, hours:0, count:0});
    const b = buckets.get(month); b.amt += o.amt;
    const hm = String(o.note || '').match(/أجرة\s*([0-9٠-٩:٫.]+)\s*ساعة/);
    if(hm) {
      const raw = hm[1].replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.');
      const parts = raw.split(':').map(Number);
      b.hours += parts.length > 1 ? (parts[0] + parts[1]/60) : (Number(raw)||0);
    }
    b.count++;
  });
  buckets.forEach(b => {
    const [yy,mm] = b.month.split('-').map(Number);
    const monthStart = `${b.month}-01`;
    const monthEnd = `${b.month}-${String(new Date(yy,mm,0).getDate()).padStart(2,'0')}`;
    const fullMonth = v.from <= monthStart && v.to >= monthEnd;
    out.push({
      wage:true, amt:dropFraction(b.amt), date:b.date, sourceIndex:null, clickable:false,
      displayDate:`${b.month.slice(5,7)}/${b.month.slice(0,4)}`,
      note:`أجرة ساعات ${fullMonth ? 'الشهر' : 'الفترة'} (${fmtHrs(b.hours)} ساعة)`
    });
  });
  return out.sort((a,b)=>a.date.localeCompare(b.date) || (a.wage ? 1 : -1));
}
function drawLedger(){
  if(!people().some(x => x.id === pid)) return goSch('staffScreen', false);
  const v = view(); rows = v.list;
  const row = (cls, i, d, t, amt, clickable=true) => `<div class="sf-row ${cls}" ${clickable && i !== '' ? `data-i="${i}"` : ''}><span>${d}</span><span>${t}</span><span class="sf-grn">${amt > 0 ? num(amt) : ''}</span><span class="sf-red">${amt < 0 ? num(-amt) : ''}</span></div>`;
  $('sfName').textContent = v.p.name;
  $('sfRows').innerHTML = row('open', '', dmy(v.from), 'رصيد سابق', v.open, false) + ledgerDisplayItems(v).map(o => row(o.wage ? 'wage' : '', o.sourceIndex == null ? '' : o.sourceIndex, o.displayDate, o.note, o.amt, o.clickable)).join('');
  $('sfTot').innerHTML = `<div><span>له: ${num(v.lah)}</span><span>عليه: ${num(v.alayh)}</span></div>الرصيد: ${num(Math.abs(v.bal))} ${v.bal < 0 ? 'عليه' : (v.bal > 0 ? 'له' : 'متزن')}`;
}
function openLedgerFor(id){
  pid = id; const m = getCurrentMonthBounds();
  $('sfF').value = m.start; $('sfT').value = m.end;
  goSch('staffLedger'); drawLedger();
}
const close = () => { $('sfPersonModal').classList.remove('active'); $('sfOpModal').classList.remove('active'); };
const refresh = () => { drawList(); if($('staffLedger').classList.contains('active')) drawLedger(); };
function personForm(p){
  editing = p || null;
  $('sfNam').value = p ? p.name : ''; $('sfPhn').value = p ? p.phone : '';
  $('sfRate').value = p ? p.rates[p.rates.length-1].rate : '';
  $('sfPrevAmt').value = p && p.prev ? Math.abs(p.prev) : '';
  $('sfPrevDir').value = p && p.prev < 0 ? 'against' : 'for';
  $('sfStart').value = p ? p.start : getTodayIsoStr();
  $('sfDelP').style.display = p ? '' : 'none';
  $('sfPersonModal').classList.add('active');
}
function opForm(o){
  editing = o || null;
  $('sfOpTitle').textContent = people().find(x => x.id === pid).name;
  $('sfAmt').value = o ? Math.abs(o.amt) : '';
  $('sfDir').value = o && o.amt > 0 ? 'for' : 'against';
  $('sfDate').value = o ? o.date : getTodayIsoStr();
  $('sfDate').disabled = !!(o && o.wage);
  $('sfNote').value = o ? o.note : '';
  $('sfDelO').style.display = o ? '' : 'none';
  $('sfOpModal').classList.add('active');
  $('sfAmt').focus();
}
$('sfSaveP').onclick = () => {
  const name = cleanText($('sfNam').value.trim()), rate = val('sfRate'), start = $('sfStart').value || getTodayIsoStr();
  if(!name || rate < 0 || !$('sfRate').value) return showToast('أدخل الاسم وأجرة الساعة', 'error');
  const list = people();
  if(list.some(x => x.name === name && (!editing || x.id !== editing.id))) return showToast('الاسم موجود مسبقاً', 'error');
  let rates = editing ? editing.rates.slice() : [{from:'', rate}];
  if(editing && rates[rates.length-1].rate !== rate) rates = rates.filter(r => r.from !== getTodayIsoStr()).concat({from:getTodayIsoStr(), rate});
  if(!rates.length) rates = [{from:'', rate}];
  const rec = {id:editing ? editing.id : Date.now(), name, phone:normalizePhone($('sfPhn').value), rates, start, prev:Math.abs(val('sfPrevAmt')) * ($('sfPrevDir').value === 'for' ? 1 : -1)};
  DB.set('staff', editing ? list.map(x => x.id === rec.id ? rec : x) : list.concat(rec));
  close(); refresh(); showToast('تم الحفظ', 'success');
};
$('sfDelP').onclick = async () => {
  if(!(await verifySensitiveAction('حذف الاسم'))) return;
  if(!confirm(`حذف ${editing.name} وكل عملياته؟`)) return;
  DB.set('staff', people().filter(x => x.id !== editing.id));
  DB.set('staffTx', txs().filter(t => t.personId !== editing.id));
  close(); goSch('staffScreen'); drawList();
};
$('sfSaveO').onclick = () => {
  const a = Math.abs(val('sfAmt')); if(!a) return showToast('أدخل المبلغ', 'error');
  const amt = $('sfDir').value === 'for' ? a : -a, note = cleanText($('sfNote').value.trim());
  const old = editing && editing.tx;
  const rec = {id:old ? old.id : Date.now(), personId:pid, amt, note, date:$('sfDate').value || getTodayIsoStr()};
  if(editing && editing.wage){ rec.wageDate = editing.date; rec.date = editing.date; if(note === editing.note && !(old && old.note)) rec.note = ''; }
  DB.set('staffTx', txs().filter(t => t.id !== rec.id).concat(rec));
  close(); refresh(); showToast('تم الحفظ', 'success');
};
$('sfDelO').onclick = () => {
  if(!confirm('حذف هذه العملية؟')) return;
  const old = editing.tx; let list = txs().filter(t => !old || t.id !== old.id);
  if(editing.wage) list = list.concat({id:Date.now(), personId:pid, wageDate:editing.date, date:editing.date, amt:0, removed:true});
  DB.set('staffTx', list); close(); refresh();
};
document.querySelectorAll('#sfPersonModal [data-x],#sfOpModal [data-x]').forEach(b => b.onclick = close);
$('staffBtn').onclick = () => { goSch('staffScreen'); drawList(); };
$('staffFab').onclick = () => personForm();
$('sfList').onclick = e => {
  const c = e.target.closest('.sf-card'); if(!c) return;
  const id = Number(c.dataset.id);
  if(e.target.closest('.add')){ pid = id; opForm(); } else openLedgerFor(id);
};
$('sfRows').onclick = e => { const r = e.target.closest('.sf-row'); if(r && r.dataset.i !== '') opForm(rows[r.dataset.i]); };
$('sfBack').onclick = () => { goSch('staffScreen'); drawList(); };
$('sfEditP').onclick = () => personForm(people().find(x => x.id === pid));
$('sfF').onchange = $('sfT').onchange = drawLedger;
new MutationObserver(() => { if($('staffScreen').classList.contains('active')) drawList(); }).observe($('staffScreen'), {attributes:true, attributeFilter:['class']});
function sheet(){
  const v = view(); let bal = v.open;
  const row = (d, t, amt, b) => `<tr><td>${d}</td><td class="t">${t}</td><td>${amt > 0 ? num(amt) : ''}</td><td>${amt < 0 ? num(-amt) : ''}</td><td dir="ltr">${num(b)}</td></tr>`;
  return `<div class="stm wk"><div class="ttl">${(DB.get('sys_config',{})||{}).projectName || ''}<br>كشف أجرة ${v.p.name}<br>من ${dmy(v.from)} إلى ${dmy(v.to)}</div>
<table><thead><tr><th style="width:20%">التاريخ</th><th style="width:38%">التفاصيل</th><th style="width:14%">له</th><th style="width:14%">عليه</th><th style="width:14%">الرصيد</th></tr></thead><tbody>${row(dmy(v.from), 'رصيد سابق', v.open, v.open)}${ledgerDisplayItems(v).map(o => { bal += o.amt; return row(o.displayDate, o.note, o.amt, bal); }).join('')}
<tr><th colspan="2" class="t">الإجمالي - الرصيد ${v.bal < 0 ? 'عليه' : 'له'} ${num(Math.abs(v.bal))}</th><th>${num(v.lah)}</th><th>${num(v.alayh)}</th><th></th></tr></tbody></table></div>`;
}
$('sfPrint').onclick = () => { $('sfDoc').innerHTML = sheet(); $('sfPrev').classList.add('on'); $('sfDoc').style.zoom = Math.min(1, ($('sfPrev').clientWidth - 16) / 718); };
$('sfClose').onclick = () => $('sfPrev').classList.remove('on');
$('sfDo').onclick = async () => {
  try {
    const v = view(), name = `أجرة ${v.p.name} من ${dmy(v.from)} إلى ${dmy(v.to)}.pdf`;
    const blob = await htmlToPdf(sheet());
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    showToast('تم حفظ الملف', 'success');
    const f = new File([blob], name, {type:'application/pdf'});
    if(navigator.canShare && navigator.canShare({files:[f]})) await navigator.share({files:[f]});
  } catch(e) { if(e.name !== 'AbortError') showToast('تعذر حفظ الملف', 'error'); }
};
})();
;
(function(){
 'use strict';
 const PREFIX='pump_license_';
 function getSerial(){
   let serial=localStorage.getItem(PREFIX+'device_serial');
   if(!serial){
     const bytes=new Uint8Array(8);
     if(window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
     else for(let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
     serial='PMP-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
     localStorage.setItem(PREFIX+'device_serial',serial);
   }
   return serial;
 }
 function hashKey(serial,expiry){
   const raw=serial+'-'+expiry; let hash=0;
   for(let i=0;i<raw.length;i++){hash=((hash<<5)-hash)+raw.charCodeAt(i);hash|=0;}
   return 'LIC-'+Math.abs(hash).toString(36).toUpperCase()+'-'+expiry;
 }
 function parseExpiry(key){
   const m=key.match(/^LIC-([A-Z0-9]+)-(\d{12})$/);
   if(!m) return null;
   const expiry=m[2];
   const date=new Date(Number(expiry.slice(0,4)),Number(expiry.slice(4,6))-1,Number(expiry.slice(6,8)),Number(expiry.slice(8,10)),Number(expiry.slice(10,12)));
   if(!Number.isFinite(date.getTime())) return null;
   return {hash:m[1],expiry,date};
 }
 const gate=document.getElementById('licenseGate');
 const serial=getSerial();
 document.getElementById('lgSerial').textContent=serial;
 const now=()=>Date.now();
 let trialStart=Number(localStorage.getItem(PREFIX+'trial_start'));
 if(!trialStart){trialStart=now();localStorage.setItem(PREFIX+'trial_start',String(trialStart));}
 const trialEnd=trialStart+10*24*60*60*1000;
 const welcome=document.getElementById('licenseWelcome');
 let welcomeTimer=null;
 function showWelcome(expiry){
   const remaining=Math.max(0,expiry-now());
   const days=Math.floor(remaining/86400000),hours=Math.floor((remaining%86400000)/3600000),minutes=Math.floor((remaining%3600000)/60000);
   let period=[];if(days)period.push(days+' يوم');if(hours)period.push(hours+' ساعة');if(minutes||!period.length)period.push(minutes+' دقيقة');
   document.getElementById('licenseWelcomeText').textContent='مرحباً بك! تم تفعيل البرنامج بنجاح. مدة الترخيص حتى الانتهاء: '+period.join(' و ')+'.';
   welcome.style.display='block';clearTimeout(welcomeTimer);
   setTimeout(()=>{
     const dismissWelcome=()=>{ if(welcome.style.display==='block'){welcome.style.display='none';document.removeEventListener('pointerdown',dismissWelcome,true);document.removeEventListener('keydown',dismissWelcome,true);} };
     document.addEventListener('pointerdown',dismissWelcome,true);
     document.addEventListener('keydown',dismissWelcome,true);
   },250);
 }
 function formatRemaining(ms){
   ms=Math.max(0,ms);const total=Math.floor(ms/1000);
   const d=Math.floor(total/86400),h=Math.floor((total%86400)/3600),m=Math.floor((total%3600)/60),sec=total%60;
   return (d?d+' يوم ':'')+[h,m,sec].map(v=>String(v).padStart(2,'0')).join(':');
 }
 function showGate(message){
   document.getElementById('lgMessage').textContent=message;
   gate.style.display='flex';welcome.style.display='none';
   document.body.style.overflow='hidden';
 }
 function validStored(){
   const key=localStorage.getItem(PREFIX+'license_key')||'';
   const parsed=parseExpiry(key);
   if(!parsed || key!==hashKey(serial,parsed.expiry)) return false;
   const storedExpiry=Number(localStorage.getItem(PREFIX+'license_expiry'));
   return storedExpiry===parsed.date.getTime() && now()<storedExpiry;
 }
 function lockIfNeeded(){
   if(validStored()){
     const expiry=Number(localStorage.getItem(PREFIX+'license_expiry'));
     gate.style.display='none';document.body.style.overflow='';
     welcome.style.display='none';
     return;
   }
   welcome.style.display='none';
   if(now()<trialEnd){gate.style.display='none';document.body.style.overflow='';return;}
   showGate('انتهت الفترة التجريبية المجانية (3 دقائق). أرسل سيريال جهازك للحصول على مفتاح الترخيص ثم أدخله أدناه.');
 }
 document.getElementById('lgCopy').addEventListener('click',async function(){
   try{await navigator.clipboard.writeText(serial);this.textContent='✓ تم النسخ';}
   catch(e){const t=document.createElement('textarea');t.value=serial;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();this.textContent='✓ تم النسخ';}
   setTimeout(()=>this.textContent='📋 نسخ السيريال',1800);
 });
 document.getElementById('lgWhatsApp').addEventListener('click',function(){
   const msg='السلام عليكم، أريد تفعيل نظام إدارة التسقية.\nسيريال الجهاز: '+serial;
   window.open('https://wa.me/967784615116?text='+encodeURIComponent(msg),'_blank');
 });
 document.getElementById('lgActivate').addEventListener('click',function(){
   const key=document.getElementById('lgKey').value.trim().toUpperCase();
   const parsed=parseExpiry(key);
   if(!parsed || key!==hashKey(serial,parsed.expiry)){
     document.getElementById('lgError').textContent='مفتاح غير صحيح أو غير مخصص لهذا الجهاز.';return;
   }
   if(parsed.date.getTime()<=now()){
     document.getElementById('lgError').textContent='انتهت صلاحية هذا المفتاح.';return;
   }
   if(localStorage.getItem(PREFIX+'license_key')!==key) localStorage.setItem(PREFIX+'license_activated',String(now()));
   localStorage.setItem(PREFIX+'license_key',key);
   localStorage.setItem(PREFIX+'license_expiry',String(parsed.date.getTime()));
   document.getElementById('lgError').textContent='';
   lockIfNeeded();showWelcome(parsed.date.getTime());
 });
 document.getElementById('lgKey').addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('lgActivate').click();});
 function showInfo(){
   const box=document.getElementById('licInfo');
   const fmt=t=>{const d=new Date(t),p=v=>String(v).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());};
   const ok=validStored();
   const start=ok?Number(localStorage.getItem(PREFIX+'license_activated')):trialStart;
   const end=ok?Number(localStorage.getItem(PREFIX+'license_expiry')):trialEnd;
   box.innerHTML='الحالة: '+(ok?'مرخّص':(now()<trialEnd?'فترة تجريبية':'منتهي'))
     +'<br>تاريخ التفعيل: '+(start?fmt(start):'غير مسجل')
     +'<br>تاريخ الانتهاء: '+fmt(end)
     +(start?'<br>المدة الممنوحة: <bdi>'+formatRemaining(end-start)+'</bdi>':'')
     +'<br>المتبقي: <bdi>'+formatRemaining(end-now())+'</bdi>';
 }
 lockIfNeeded();showInfo();setInterval(()=>{lockIfNeeded();showInfo();},1000);
})();
;
(function(){
  const timeModal = document.getElementById('customTimeModal');
  if (timeModal && timeModal.parentElement !== document.body) document.body.appendChild(timeModal);
  const rows=[{id:'irrSt',h:'customHour',m:'customMinute',btn:'customAM'},
              {id:'irrEn',h:'customHour2',m:'customMinute2',btn:'customAM2'}];
  let periods=['AM','AM'];
  const $ = id => document.getElementById(id);
  function to12(value){
    if(!value || !/^\d{2}:\d{2}$/.test(value)) return {hour:6,minute:0,period:'AM'};
    const [h,m]=value.split(':').map(Number);
    return {hour:(h%12)||12,minute:m,period:h>=12?'PM':'AM'};
  }
  function display(value){
    if(!value || !/^\d{2}:\d{2}$/.test(value)) return '--:--';
    const [h,m]=value.split(':').map(Number);
    return String((h%12)||12).padStart(2,'0')+':'+String(m).padStart(2,'0')+(h>=12?' م':' ص');
  }
  window.openCustomTimePicker=function(id){
    rows.forEach((r,k)=>{
      const v=$(r.id).value, ok=/^\d{2}:\d{2}$/.test(v), t=ok?to12(v):null;
      $(r.h).value=ok?String(t.hour):'';
      $(r.m).value=ok?String(t.minute).padStart(2,'0'):'';
      periods[k]=ok?t.period:'AM';
    });
    updatePeriodButtons(); $('customTimeError').textContent='';
    $('customTimeTitle').textContent='ضبط وقت السقو';
    $('customTimeModal').classList.add('active'); $('customTimeModal').setAttribute('aria-hidden','false');
    const first=$(id==='irrEn'?'customHour2':'customHour');
    requestAnimationFrame(()=>{ first.focus(); first.select(); });
  };
  window.toggleCustomPeriod=function(k){periods[k]=periods[k]==='AM'?'PM':'AM';updatePeriodButtons();};
  function updatePeriodButtons(){
    rows.forEach((r,k)=>{
      $(r.btn).textContent=periods[k]==='AM'?'ص':'م';
      $(r.btn).setAttribute('aria-label',periods[k]==='AM'?'صباحاً، اضغط للتحويل إلى مساءً':'مساءً، اضغط للتحويل إلى صباحاً');
    });
  }
  window.closeCustomTimePicker=function(){
    $('customTimeModal').classList.remove('active'); $('customTimeModal').setAttribute('aria-hidden','true');
  };
  window.confirmCustomTime=function(){
    const err=(msg,el)=>{$('customTimeError').textContent=msg;$(el).focus();};
    const values=[];
    for(let k=0;k<rows.length;k++){
      const r=rows[k], hv=$(r.h).value, mv=$(r.m).value;
      if(hv===''&&mv===''){values[k]=null;continue;}
      const h=Number(hv), m=Number(mv);
      if(!Number.isInteger(h)||h<1||h>12) return err('أدخل الساعة من 1 إلى 12.',r.h);
      if(!Number.isInteger(m)||m<0||m>59) return err('أدخل الدقائق من 00 إلى 59.',r.m);
      values[k]=String(h%12+(periods[k]==='PM'?12:0)).padStart(2,'0')+':'+String(m).padStart(2,'0');
    }
    if(!values[0]&&!values[1]) return err('أدخل وقت البداية.','customHour');
    rows.forEach((r,k)=>{if(values[k]){$(r.id).value=values[k];$(r.id+'Btn').textContent=display(values[k]);}});
    closeCustomTimePicker(); if(typeof window.calcIrr==='function') window.calcIrr();
  };
  const order=['customHour','customMinute','customHour2','customMinute2'];
  order.slice(0,3).forEach((id,k)=>$(id).addEventListener('input',e=>{if(e.target.value.length>=2)$(order[k+1]).focus();}));
  function syncButtons(){['irrSt','irrEn'].forEach(id=>{const input=$(id),button=$(id+'Btn');if(input&&button)button.textContent=display(input.value);});}
  window.syncIrrTimeButtons=syncButtons;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('customTimeModal').classList.contains('active'))closeCustomTimePicker();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncButtons);else syncButtons();
  const observer=new MutationObserver(syncButtons);
  observer.observe($('irrEntryModal'),{attributes:true,attributeFilter:['style','class']});
})();