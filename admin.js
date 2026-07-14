// ===== لوحة تحكم 7 MILLE =====
const db = window.supabase.createClient(window.SB_URL, window.SB_ANON_KEY);

const CAT_LABELS = {
  men: 'رجالية', women: 'نسائية', unisex: 'مشتركة',
  oud: 'عود وبخور', musk: 'مسك', gift: 'هدايا'
};

const $ = (id) => document.getElementById(id);
let mode = 'login';       // login | signup
let editingId = null;     // uuid being edited or null

// ---------- helpers ----------
function showMsg(el, text, kind) {
  el.textContent = text;
  el.className = 'msg ' + (kind || '');
}
function num(v) { const n = parseFloat(v); return isNaN(n) ? null : n; }

// ---------- auth UI ----------
$('tabLogin').onclick = () => setMode('login');
$('tabSignup').onclick = () => setMode('signup');
function setMode(m) {
  mode = m;
  $('tabLogin').classList.toggle('active', m === 'login');
  $('tabSignup').classList.toggle('active', m === 'signup');
  $('authBtn').textContent = m === 'login' ? 'دخول' : 'إنشاء حساب المدير';
  showMsg($('authMsg'), '', '');
}

$('authBtn').onclick = async () => {
  const email = $('email').value.trim();
  const password = $('password').value;
  if (!email || !password) { showMsg($('authMsg'), 'أدخل البريد وكلمة المرور', 'err'); return; }
  $('authBtn').disabled = true;
  try {
    let res;
    if (mode === 'signup') {
      res = await db.auth.signUp({ email, password });
    } else {
      res = await db.auth.signInWithPassword({ email, password });
    }
    if (res.error) { showMsg($('authMsg'), translateErr(res.error.message), 'err'); return; }
    if (!res.data.session) {
      // في حال طُلب تأكيد البريد
      showMsg($('authMsg'), 'تم إنشاء الحساب. سجّل الدخول الآن.', 'ok');
      setMode('login');
      return;
    }
    await afterLogin();
  } catch (e) {
    showMsg($('authMsg'), 'حدث خطأ غير متوقع', 'err');
  } finally {
    $('authBtn').disabled = false;
  }
};

$('logoutBtn').onclick = async () => { await db.auth.signOut(); location.reload(); };

function translateErr(m) {
  if (/Invalid login/i.test(m)) return 'بيانات الدخول غير صحيحة';
  if (/already registered/i.test(m)) return 'هذا البريد مسجّل مسبقاً، سجّل الدخول';
  if (/at least 6/i.test(m) || /Password should/i.test(m)) return 'كلمة المرور قصيرة (6 أحرف على الأقل)';
  return m;
}

// ---------- role / bootstrap ----------
async function isAdmin() {
  const { data: userData } = await db.auth.getUser();
  const uid = userData?.user?.id;
  if (!uid) return false;
  const { data } = await db.from('user_roles').select('role').eq('user_id', uid).eq('role', 'admin').maybeSingle();
  return !!data;
}

async function afterLogin() {
  let admin = await isAdmin();
  if (!admin) {
    // أول مستخدم يصبح المدير تلقائياً
    const { data } = await db.rpc('claim_admin');
    if (data === true) admin = true; else admin = await isAdmin();
  }
  if (!admin) {
    showMsg($('authMsg'), 'هذا الحساب ليس لديه صلاحية الإدارة. تواصل مع مدير الموقع.', 'err');
    await db.auth.signOut();
    return;
  }
  $('authView').classList.add('hidden');
  $('dashView').classList.remove('hidden');
  $('logoutBtn').classList.remove('hidden');
  await loadRows();
}

// ---------- products ----------
async function loadRows() {
  const { data, error } = await db.from('products').select('*')
    .order('sort_order', { ascending: true }).order('created_at', { ascending: true });
  if (error) { console.error(error); return; }
  $('count').textContent = `(${data.length})`;
  $('rows').innerHTML = data.map(p => `
    <tr>
      <td><img src="${p.img || ''}" alt=""/></td>
      <td class="pname">${escapeHtml(p.name)}<div style="font-size:12px;color:#6b7280">${escapeHtml(p.brand || '')}</div></td>
      <td class="hide-sm">${CAT_LABELS[p.cat] || p.cat}</td>
      <td>${p.price} ر.س${p.old_price ? `<div style="font-size:11px;color:#6b7280;text-decoration:line-through">${p.old_price}</div>` : ''}</td>
      <td class="hide-sm">${p.best ? '<span class="badge">مميز</span>' : '—'}</td>
      <td>
        <div class="tbl-actions">
          <button class="btn btn-primary btn-sm" data-edit='${p.id}'>تعديل</button>
          <button class="btn btn-danger btn-sm" data-del='${p.id}'>حذف</button>
        </div>
      </td>
    </tr>`).join('');
  $('rows').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => startEdit(data.find(x => x.id === b.dataset.edit)));
  $('rows').querySelectorAll('[data-del]').forEach(b => b.onclick = () => delProduct(b.dataset.del, data.find(x => x.id === b.dataset.del)));
}

function escapeHtml(s) { return (s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function fillForm(p) {
  $('f_name').value = p?.name || '';
  $('f_brand').value = p?.brand || '';
  $('f_cat').value = p?.cat || 'men';
  $('f_img').value = p?.img || '';
  $('f_price').value = p?.price ?? '';
  $('f_old').value = p?.old_price ?? '';
  $('f_rating').value = p?.rating ?? 5;
  $('f_tag').value = p?.tag || '';
  $('f_sort').value = p?.sort_order ?? 0;
  $('f_best').checked = !!p?.best;
}

function startEdit(p) {
  editingId = p.id;
  fillForm(p);
  $('formTitle').textContent = 'تعديل المنتج';
  $('cancelBtn').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('cancelBtn').onclick = resetForm;
function resetForm() {
  editingId = null;
  fillForm(null);
  $('formTitle').textContent = 'إضافة منتج جديد';
  $('cancelBtn').classList.add('hidden');
  showMsg($('formMsg'), '', '');
}

$('saveBtn').onclick = async () => {
  const payload = {
    name: $('f_name').value.trim(),
    brand: $('f_brand').value.trim(),
    cat: $('f_cat').value,
    img: $('f_img').value.trim(),
    price: num($('f_price').value) ?? 0,
    old_price: num($('f_old').value),
    rating: parseInt($('f_rating').value) || 5,
    tag: $('f_tag').value.trim() || null,
    sort_order: parseInt($('f_sort').value) || 0,
    best: $('f_best').checked
  };
  if (!payload.name) { showMsg($('formMsg'), 'اسم المنتج مطلوب', 'err'); return; }
  $('saveBtn').disabled = true;
  try {
    let error;
    if (editingId) {
      ({ error } = await db.from('products').update(payload).eq('id', editingId));
    } else {
      ({ error } = await db.from('products').insert(payload));
    }
    if (error) { showMsg($('formMsg'), 'تعذّر الحفظ: ' + error.message, 'err'); return; }
    showMsg($('formMsg'), editingId ? 'تم تحديث المنتج ✓' : 'تمت إضافة المنتج ✓', 'ok');
    resetForm();
    await loadRows();
  } finally {
    $('saveBtn').disabled = false;
  }
};

async function delProduct(id, p) {
  if (!confirm(`حذف المنتج: ${p?.name || ''}؟`)) return;
  const { error } = await db.from('products').delete().eq('id', id);
  if (error) { alert('تعذّر الحذف: ' + error.message); return; }
  await loadRows();
}

// ---------- init ----------
(async function init() {
  setMode('login');
  const { data } = await db.auth.getSession();
  if (data.session) {
    await afterLogin();
  }
})();
