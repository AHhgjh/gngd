// ========== DATA (الماركات ثابتة) ==========
const BRAND_DOMAINS = {
  "Versace":"versace.com","YSL":"ysl.com","Gucci":"gucci.com","Tom Ford":"tomford.com",
  "Dior":"dior.com","Chanel":"chanel.com","Burberry":"burberry.com","Cartier":"cartier.com",
  "Hugo Boss":"hugoboss.com","Guerlain":"guerlain.com","Calvin Klein":"calvinklein.com",
  "Giorgio Armani":"armani.com","Creed":"creedboutique.com","Amouage":"amouage.com",
  "Rasasi":"rasasi.com","Ajmal":"ajmalperfume.com","Lattafa":"lattafaperfumes.com",
  "Bvlgari":"bulgari.com","Dolce and Gabbana":"dolcegabbana.com","Givenchy":"givenchy.com",
  "Carolina Herrera":"carolinaherrera.com","Narciso Rodriguez":"narcisorodriguez.com",
  "Chopard":"chopard.com","Roberto Cavalli":"robertocavalli.com","Jaguar":"jaguar.com",
  "Mont Blanc":"montblanc.com","Bentley":"bentleymotors.com","Estee Lauder":"esteelauder.com",
  "Elie Saab":"eliesaab.com","Jean Paul Gaultier":"jeanpaulgaultier.com",
  "Boucheron":"boucheron.com","Dunhill":"dunhill.com","Chloe":"chloe.com",
  "Franck Olivier":"franckolivier.com","Mancera":"mancera.com","Lalique":"lalique.com",
  "Aigner":"aignermunich.com","Azzaro":"azzaro.com","Coach":"coach.com","Hermes":"hermes.com",
  "Prada":"prada.com","Thierry Mugler":"mugler.com","Juicy Couture":"juicycouture.com","Avon":"avon.com"
};

function brandDomain(name){
  if(!name) return null;
  const k = String(name).trim();
  const f = Object.keys(BRAND_DOMAINS).find(x => x.toLowerCase() === k.toLowerCase());
  return f ? BRAND_DOMAINS[f] : `${k.toLowerCase().replace(/[^a-z0-9]/g,'')}.com`;
}
function brandLogoSrcs(name){
  const d = brandDomain(name); if(!d) return [];
  return [
    `https://img.logo.dev/${d}?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ&size=200&format=png&retina=true`,
    `https://logo.clearbit.com/${d}`,
    `https://www.google.com/s2/favicons?domain=${d}&sz=128`
  ];
}
function brandLogo(name){ const s = brandLogoSrcs(name); return s[0] || ''; }
function brandLogoAttrs(name){
  const s = brandLogoSrcs(name); if(!s.length) return '';
  return `src="${s[0]}" data-fallbacks='${JSON.stringify(s.slice(1))}' onerror="brandImgFallback(this)"`;
}

const BRANDS = [
  "Versace","YSL","Gucci","Tom Ford","Dior","Chanel",
  "Burberry","Cartier","Hugo Boss","Guerlain","Calvin Klein","Giorgio Armani",
  "Creed","Amouage","Rasasi","Ajmal","Lattafa","Bvlgari"
].map(name => ({ name, logo: brandLogo(name) }));

// Global fallback walker
window.brandImgFallback = function(img){
  try{
    const list = JSON.parse(img.getAttribute('data-fallbacks') || '[]');
    const next = list.shift();
    if(next){ img.setAttribute('data-fallbacks', JSON.stringify(list)); img.src = next; }
    else { img.style.display = 'none'; }
  }catch(e){ img.style.display = 'none'; }
};

const CAT_LABELS = {
  all: 'جميع المنتجات',
  men: 'عطور رجالية',
  women: 'عطور نسائية',
  unisex: 'عطور مشتركة',
  oud: 'العود والبخور',
  musk: 'المسك',
  gift: 'مجموعات الهدايا'
};

let PRODUCTS = [];
let currentCat = 'all';

// ========== Supabase ==========
const db = window.supabase.createClient(window.SB_URL, window.SB_ANON_KEY);

async function loadProducts() {
  const { data, error } = await db
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) { console.error('loadProducts', error); return; }
  PRODUCTS = (data || []).map(r => ({
    id: r.id, name: r.name, brand: r.brand, cat: r.cat, img: r.img,
    price: Number(r.price),
    old: r.old_price != null ? Number(r.old_price) : null,
    rating: r.rating || 5, tag: r.tag, best: !!r.best
  }));
}

// ========== STATE ==========
const cart = JSON.parse(localStorage.getItem('cart7') || '[]');
const wish = JSON.parse(localStorage.getItem('wish7') || '[]');
const save = () => {
  localStorage.setItem('cart7', JSON.stringify(cart));
  localStorage.setItem('wish7', JSON.stringify(wish));
};

// ========== ICONS ==========
const ICONS = {
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.5-9.5-9C.8 8.6 3 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 4 0 6.2 4.6 4.5 8-2.5 4.5-9.5 9-9.5 9z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-9.5-9C.8 8.6 3 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 4 0 6.2 4.6 4.5 8-2.5 4.5-9.5 9-9.5 9z"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.5 12h11l2-8H6"/><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6l-12 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 8l4 4 6-8 6 8 4-4v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tw: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 3h3l-7.5 8.6L22 21h-6.4l-5-6.3L4.8 21H2l8-9.2L2 3h6.5l4.5 6L18 3z"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 22v-8h3l1-4h-4V7.5c0-1 .5-2 2-2h2V2s-2-.3-3.6-.3C11 1.7 9 3.7 9 6.7V10H6v4h3v8h4z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 5L2 22l5.1-1.3c1.4.8 3.1 1.3 4.9 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2z"/></svg>'
};

function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ========== RENDER ==========
function productCard(p) {
  const logo = brandLogo(p.brand);
  const inWish = wish.includes(p.id);
  return `
    <div class="prod-card">
      <button class="wish-heart ${inWish ? 'active' : ''}" data-wish="${p.id}" aria-label="wish">${inWish ? ICONS.heartFill : ICONS.heart}</button>
      ${p.tag ? `<span class="prod-tag">${escapeHtml(p.tag)}</span>` : ''}
      <div class="prod-brand-box">
        <div class="prod-brand-logo-wrap">
          ${p.brand ? `<img class="prod-brand-logo" ${brandLogoAttrs(p.brand)} alt="${escapeHtml(p.brand)}" loading="lazy"/>` : ''}
        </div>
        <span class="prod-brand-name">${escapeHtml((p.brand || '').toUpperCase())}</span>
      </div>
      <div class="prod-thumb"><img src="${escapeHtml(p.img || '')}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.style.opacity=.3"/></div>
      <h4 class="prod-name">${escapeHtml(p.name)}</h4>
      <div class="prod-price">${p.price} ر.س${p.old ? ` <span class="old">${p.old}</span>` : ''}</div>
      <button class="add-btn" data-add="${p.id}">${ICONS.cart}<span>أضف للسلة</span></button>
    </div>`;
}

function renderBest() {
  const el = document.getElementById('bestStrip');
  if (!el) return;
  const list = PRODUCTS.filter(p => p.best);
  if (!list.length) {
    el.innerHTML = '<div class="empty" style="padding:24px">لا توجد منتجات مميزة حالياً</div>';
    return;
  }
  el.innerHTML = list.map((p, i) => {
    const logo = brandLogo(p.brand);
    return `
      <div class="strip-item">
        <div class="rank">#${i + 1}</div>
        <div class="thumb"><img src="${escapeHtml(p.img || '')}" alt="${escapeHtml(p.name)}" loading="lazy"/></div>
        <div class="strip-brand">
          ${p.brand ? `<img class="strip-brand-logo" ${brandLogoAttrs(p.brand)} alt=""/>` : ''}
          <span>${escapeHtml(p.brand || '')}</span>
        </div>
        <h4>${escapeHtml(p.name)}</h4>
        <div class="price">${p.price} ر.س${p.old ? ` <span class="old">${p.old}</span>` : ''}</div>
        <button class="add-btn strip-add" data-add="${p.id}">${ICONS.cart}<span>أضف للسلة</span></button>
      </div>`;
  }).join('');
  bindProductEvents();
}

function renderCatalog() {
  const el = document.getElementById('catalogGrid');
  if (!el) return;
  const list = currentCat === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.cat === currentCat);
  const titleEl = document.getElementById('catalogTitle');
  const cntEl = document.getElementById('catalogCount');
  if (titleEl) titleEl.textContent = CAT_LABELS[currentCat] || 'المنتجات';
  if (cntEl) cntEl.textContent = list.length ? `(${list.length} منتج)` : '';
  if (!list.length) {
    el.innerHTML = '<div class="empty" style="padding:40px;grid-column:1/-1;text-align:center">لا توجد منتجات في هذا القسم بعد</div>';
    return;
  }
  el.innerHTML = list.map(productCard).join('');
  bindProductEvents();
}

function renderBrands() {
  const el = document.getElementById('brandsGrid');
  if (!el) return;
  el.innerHTML = BRANDS.map(b => `
    <div class="brand-card" title="${b.name}" data-brand="${b.name}">
      <img ${brandLogoAttrs(b.name)} alt="${b.name}" loading="lazy"/>
      <span class="brand-name">${b.name}</span>
    </div>
  `).join('');
}

function renderCart() {
  const el = document.getElementById('cartItems');
  if (!el) return;
  const valid = cart.filter(ci => PRODUCTS.find(x => x.id === ci.id));
  if (!valid.length) { el.innerHTML = '<div class="empty">السلة فارغة</div>'; document.getElementById('cartTotal').textContent = '0'; document.getElementById('cartCount').textContent = '0'; return; }
  let total = 0;
  el.innerHTML = valid.map(ci => {
    const p = PRODUCTS.find(x => x.id === ci.id);
    total += p.price * ci.qty;
    return `<div class="cart-item">
      <div class="ci-img"><img src="${p.img || ''}" alt=""/></div>
      <div class="ci-info">
        <h4>${escapeHtml(p.name)}</h4>
        <div class="ci-meta">${escapeHtml(p.brand || '')} · الكمية: ${ci.qty}</div>
        <div class="ci-price">${p.price * ci.qty} ر.س</div>
      </div>
      <button class="rm" data-rm="${p.id}" aria-label="remove">${ICONS.trash}</button>
    </div>`;
  }).join('');
  document.getElementById('cartTotal').textContent = total;
  document.getElementById('cartCount').textContent = cart.reduce((s, c) => s + c.qty, 0);
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const i = cart.findIndex(c => c.id == b.dataset.rm); cart.splice(i, 1); save(); renderCart(); });
}

function renderWish() {
  const el = document.getElementById('wishItems');
  if (!el) return;
  const valid = wish.filter(id => PRODUCTS.find(x => x.id === id));
  document.getElementById('wishCount').textContent = valid.length;
  if (!valid.length) { el.innerHTML = '<div class="empty">قائمة الرغبات فارغة</div>'; return; }
  el.innerHTML = valid.map(id => {
    const p = PRODUCTS.find(x => x.id === id);
    return `<div class="cart-item">
      <div class="ci-img"><img src="${p.img || ''}" alt=""/></div>
      <div class="ci-info"><h4>${escapeHtml(p.name)}</h4><div class="ci-meta">${escapeHtml(p.brand || '')}</div><div class="ci-price">${p.price} ر.س</div></div>
      <button class="rm" data-uw="${p.id}" aria-label="remove">${ICONS.close}</button>
    </div>`;
  }).join('');
  el.querySelectorAll('[data-uw]').forEach(b => b.onclick = () => { const i = wish.indexOf(b.dataset.uw); wish.splice(i, 1); save(); renderWish(); renderCatalog(); });
}

function injectIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => {
    const k = el.dataset.icon; if (ICONS[k]) el.innerHTML = ICONS[k];
  });
}

// ========== EVENTS ==========
function bindProductEvents() {
  document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const id = b.dataset.add;
    const ex = cart.find(c => c.id === id);
    if (ex) ex.qty++; else cart.push({ id, qty: 1 });
    save(); renderCart();
    const orig = b.innerHTML;
    b.innerHTML = '<span>✓ تمت الإضافة</span>';
    setTimeout(() => b.innerHTML = orig, 1200);
  });
  document.querySelectorAll('[data-wish]').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const id = b.dataset.wish;
    const i = wish.indexOf(id);
    if (i > -1) wish.splice(i, 1); else wish.push(id);
    save(); renderWish(); renderCatalog();
  });
}

// Category navigation — the missing piece
function setCategory(cat) {
  currentCat = cat || 'all';
  document.querySelectorAll('.mainnav a[data-cat]').forEach(a => a.classList.toggle('active', a.dataset.cat === currentCat));
  renderCatalog();
  const el = document.getElementById('catalog');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function bindCategoryLinks() {
  document.querySelectorAll('[data-cat]').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      setCategory(a.dataset.cat);
      closeAll();
    });
  });
}

// Drawers / modals
function openDrawer(id) { document.getElementById(id).classList.add('open'); document.getElementById('backdrop').classList.add('open'); }
function closeAll() { document.querySelectorAll('.drawer,.modal,.mobile-nav').forEach(d => d.classList.remove('open')); document.getElementById('backdrop').classList.remove('open'); }
window.closeAll = closeAll;

// Info pages
const PAGES = {
  about: { title: 'من نحن', body: `<p>7 MILLE (سبعة ملي) هي وجهتك السعودية الأولى للعطور العالمية الفاخرة.</p>` },
  contact: { title: 'تواصل معنا', body: `<p><b>واتساب:</b> +966 55 000 0000<br><b>البريد:</b> care@7mille.sa</p>` },
  faq: { title: 'الأسئلة الشائعة', body: `<p>جميع منتجاتنا أصلية 100%.</p>` },
  blog: { title: 'المدونة', body: `<p>قريباً...</p>` },
  shipping: { title: 'الشحن والتوصيل', body: `<p>شحن مجاني للطلبات فوق 300 ر.س.</p>` },
  returns: { title: 'الإرجاع', body: `<p>إرجاع خلال 14 يوماً.</p>` },
  privacy: { title: 'الخصوصية', body: `<p>نحترم خصوصيتك.</p>` },
  terms: { title: 'الشروط', body: `<p>الأسعار تشمل الضريبة.</p>` }
};

function bindStaticEvents() {
  document.getElementById('cartBtn').onclick = e => { e.preventDefault(); openDrawer('cartDrawer'); };
  document.getElementById('wishBtn').onclick = e => { e.preventDefault(); openDrawer('wishDrawer'); };
  document.getElementById('accountBtn').onclick = e => { e.preventDefault(); document.getElementById('accountModal').classList.add('open'); document.getElementById('backdrop').classList.add('open'); };
  const mobBtn = document.getElementById('mobileMenuBtn');
  if (mobBtn) mobBtn.onclick = () => { document.querySelector('.mobile-nav').classList.add('open'); document.getElementById('backdrop').classList.add('open'); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeAll);
  document.getElementById('backdrop').onclick = closeAll;

  document.querySelectorAll('[data-page]').forEach(a => {
    a.onclick = e => {
      e.preventDefault();
      const p = PAGES[a.dataset.page]; if (!p) return;
      document.getElementById('pageTitle').textContent = p.title;
      document.getElementById('pageBody').innerHTML = p.body;
      document.getElementById('pageModal').classList.add('open');
      document.getElementById('backdrop').classList.add('open');
    };
  });

  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    document.querySelector(`[data-panel="${t.dataset.tab}"]`).classList.add('active');
  });

  let isEn = false;
  const lt = document.getElementById('langToggle');
  if (lt) lt.onclick = () => {
    isEn = !isEn;
    document.documentElement.setAttribute('dir', isEn ? 'ltr' : 'rtl');
    document.documentElement.setAttribute('lang', isEn ? 'en' : 'ar');
    lt.textContent = isEn ? 'AR' : 'EN';
  };
}

// Init
async function init() {
  injectIcons();
  renderBrands();
  bindStaticEvents();
  bindCategoryLinks();
  await loadProducts();
  renderBest();
  renderCatalog();
  renderCart();
  renderWish();
}
init();
