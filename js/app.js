// ============================================
//  MARKETPLACE - MAIN APPLICATION LOGIC
// ============================================

// ---- STATE ----
const State = {
  cart: JSON.parse(localStorage.getItem('mp_cart') || '[]'),
  wishlist: JSON.parse(localStorage.getItem('mp_wishlist') || '[]'),
  activeCategory: 'all',
  currentPage: 'home',
  searchQuery: '',
  isDark: localStorage.getItem('mp_theme') === 'dark',
};

// ---- UTILITY ----
function formatRp(num) {
  return 'Rp ' + num.toLocaleString('id-ID');
}

function saveCart() {
  localStorage.setItem('mp_cart', JSON.stringify(State.cart));
}

function saveWishlist() {
  localStorage.setItem('mp_wishlist', JSON.stringify(State.wishlist));
}

function showToast(message, type = 'success') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
  const container = document.querySelector('.toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type]} toast-icon"></i><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => { toast.classList.add('show'); });
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

function createToastContainer() {
  const c = document.createElement('div');
  c.className = 'toast-container';
  document.body.appendChild(c);
  return c;
}

// ---- CART ----
function addToCart(item) {
  const existing = State.cart.find(c => c.id === item.id);
  if (existing) {
    existing.qty++;
  } else {
    State.cart.push({ ...item, qty: 1 });
  }
  saveCart();
  updateCartUI();
  showToast(`${item.name.substring(0, 28)}... ditambahkan ke keranjang!`, 'success');
}

function removeFromCart(id) {
  State.cart = State.cart.filter(c => c.id !== id);
  saveCart();
  updateCartUI();
  renderCartItems();
}

function updateQty(id, delta) {
  const item = State.cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(id);
    return;
  }
  saveCart();
  updateCartUI();
  renderCartItems();
}

function getCartCount() {
  return State.cart.reduce((sum, i) => sum + i.qty, 0);
}

function getCartTotal() {
  return State.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function updateCartUI() {
  const badges = document.querySelectorAll('.cart-count-badge');
  const count = getCartCount();
  badges.forEach(b => {
    b.textContent = count;
    b.style.display = count > 0 ? 'flex' : 'none';
  });
}

function renderCartItems() {
  const container = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  if (!container) return;

  if (State.cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-cart-shopping"></i>
        <p>Keranjang masih kosong</p>
        <small style="color:var(--text-muted)">Yuk mulai belanja!</small>
      </div>`;
    if (footerEl) footerEl.style.display = 'none';
    return;
  }

  if (footerEl) footerEl.style.display = 'block';

  const subtotal = getCartTotal();
  const ongkir = subtotal > 0 ? 15000 : 0;
  const total = subtotal + ongkir;

  container.innerHTML = State.cart.map(item => `
    <div class="cart-item" id="cartItem-${item.id}">
      <div class="cart-item-img">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatRp(item.price)}</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="updateQty(${item.id}, -1)"><i class="fas fa-minus"></i></button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty(${item.id}, 1)"><i class="fas fa-plus"></i></button>
        </div>
      </div>
      <i class="fas fa-trash cart-item-del" onclick="removeFromCart(${item.id})"></i>
    </div>
  `).join('');

  const subtotalEl = document.getElementById('cartSubtotal');
  const ongkirEl = document.getElementById('cartOngkir');
  const totalEl = document.getElementById('cartTotal');

  if (subtotalEl) subtotalEl.textContent = formatRp(subtotal);
  if (ongkirEl) ongkirEl.textContent = formatRp(ongkir);
  if (totalEl) totalEl.textContent = formatRp(total);
}

// ---- WISHLIST ----
function toggleWishlist(id) {
  const idx = State.wishlist.indexOf(id);
  const el = document.getElementById(`wl-${id}`);
  if (idx === -1) {
    State.wishlist.push(id);
    if (el) { el.classList.add('active'); el.innerHTML = '<i class="fas fa-heart"></i>'; }
    showToast('Ditambahkan ke wishlist ❤️', 'info');
  } else {
    State.wishlist.splice(idx, 1);
    if (el) { el.classList.remove('active'); el.innerHTML = '<i class="far fa-heart"></i>'; }
    showToast('Dihapus dari wishlist', 'warning');
  }
  saveWishlist();
}

// ---- THEME ----
function applyTheme() {
  if (State.isDark) {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
  document.querySelectorAll('.theme-toggle i').forEach(i => {
    i.className = State.isDark ? 'fas fa-sun' : 'fas fa-moon';
  });
}

function toggleTheme() {
  State.isDark = !State.isDark;
  localStorage.setItem('mp_theme', State.isDark ? 'dark' : 'light');
  applyTheme();
  showToast(State.isDark ? '🌙 Mode Gelap aktif' : '☀️ Mode Terang aktif', 'info');
}

// ---- CART SIDEBAR ----
function openCart() {
  document.getElementById('cartOverlay')?.classList.add('active');
  document.getElementById('cartSidebar')?.classList.add('active');
  renderCartItems();
}

function closeCart() {
  document.getElementById('cartOverlay')?.classList.remove('active');
  document.getElementById('cartSidebar')?.classList.remove('active');
}

// ---- RENDER PRODUCT CARD ----
function renderProductCard(p) {
  const isWished = State.wishlist.includes(p.id);
  const badgeHtml = p.badge ? `<span class="badge badge-${p.badge === 'hot' ? 'hot' : p.badge === 'new' ? 'new' : 'sale'}">${p.badge === 'hot' ? '🔥 Terlaris' : p.badge === 'new' ? '✨ Baru' : '🏷️ Sale'}</span>` : '';
  const discountHtml = p.discount ? `<span class="product-price-original">${formatRp(p.originalPrice)}</span><span class="product-discount">-${p.discount}%</span>` : '';

  // Produk UMKM: tampilkan gambar PNG + badge UMKM + tombol WhatsApp
  if (p.category === 'umkm') {
    return `
      <div class="product-card animate-fade-up" onclick="openProductModal(${p.id})">
        <div class="product-img-container" style="background:var(--bg-glass-light); position:relative; overflow:hidden">
          ${p.gambar
            ? `<img src="${p.gambar}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
            : ''}
          <span style="font-size:3.5rem;display:${p.gambar ? 'none' : 'flex'};align-items:center;justify-content:center;height:100%">${p.emoji}</span>
          <div class="product-badges">
            <span class="badge" style="background:var(--accent);color:#fff;font-size:0.65rem">🌿 UMKM</span>
            ${badgeHtml}
          </div>
          <button class="product-wishlist ${isWished ? 'active' : ''}" id="wl-${p.id}" onclick="event.stopPropagation(); toggleWishlist(${p.id})">
            <i class="${isWished ? 'fas' : 'far'} fa-heart"></i>
          </button>
        </div>
        <div class="product-info">
          <div class="product-shop">
            <i class="fas fa-store"></i> ${p.shop}
            <i class="fas fa-circle-check verified" title="Terverifikasi"></i>
            &nbsp;· ${p.location}
          </div>
          <div class="product-name">${p.name}</div>
          <div class="product-price-row">
            <span class="product-price">${formatRp(p.price)}</span>
            ${discountHtml}
          </div>
          <div class="product-meta">
            <div class="product-rating"><i class="fas fa-star"></i> ${p.rating} <span>(${p.sold} terjual)</span></div>
          </div>
          <a class="product-add-btn" href="${p.whatsapp}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;background:linear-gradient(135deg,#25D366,#128C7E)">
            <i class="fab fa-whatsapp"></i> Pesan via WhatsApp
          </a>
        </div>
      </div>
    `;
  }

  // Produk reguler (makanan, minuman, snack)
  return `
    <div class="product-card animate-fade-up" onclick="openProductModal(${p.id})">
      <div class="product-img-container">
        <span style="font-size:4.5rem">${p.emoji}</span>
        <div class="product-badges">${badgeHtml}</div>
        <button class="product-wishlist ${isWished ? 'active' : ''}" id="wl-${p.id}" onclick="event.stopPropagation(); toggleWishlist(${p.id})">
          <i class="${isWished ? 'fas' : 'far'} fa-heart"></i>
        </button>
      </div>
      <div class="product-info">
        <div class="product-shop">
          <i class="fas fa-store"></i> ${p.shop}
          <i class="fas fa-circle-check verified" title="Terverifikasi"></i>
          &nbsp;· ${p.location}
        </div>
        <div class="product-name">${p.name}</div>
        <div class="product-price-row">
          <span class="product-price">${formatRp(p.price)}</span>
          ${discountHtml}
        </div>
        <div class="product-meta">
          <div class="product-rating"><i class="fas fa-star"></i> ${p.rating} <span>(${(p.sold/100).toFixed(0)}rb terjual)</span></div>
        </div>
        <button class="product-add-btn" onclick="event.stopPropagation(); addToCart({id:${p.id}, name:'${p.name.replace(/'/g,"\\'")}', price:${p.price}, emoji:'${p.emoji}'})">
          <i class="fas fa-cart-plus"></i> Beli Sekarang
        </button>
      </div>
    </div>
  `;
}

// ---- RENDER SERVICE CARD ----
function renderServiceCard(s) {
  return `
    <div class="service-card animate-fade-up" onclick="openServiceModal(${s.id})">
      <div class="service-card-header">
        <div class="service-icon ${s.iconClass}">
          <i class="fas ${s.icon}"></i>
        </div>
        <div>
          <div class="service-card-title">${s.name}</div>
          <div class="service-card-category">📌 ${s.sub}</div>
        </div>
      </div>
      <div class="service-card-desc">${s.desc}</div>
      <div class="service-card-footer">
        <div class="service-price">
          ${formatRp(s.price)}
          <small>/ sekali jasa</small>
        </div>
        <button class="service-order-btn" onclick="event.stopPropagation(); addToCart({id:${s.id}, name:'${s.name.replace(/'/g,"\\'")}', price:${s.price}, emoji:'${s.emoji}'})">
          <i class="fas fa-bolt"></i> Pesan
        </button>
      </div>
    </div>
  `;
}

// ---- PRODUCT MODAL ----
function openProductModal(id) {
  const p = STORE_DATA.products.find(x => x.id === id);
  if (!p) return;
  const modal = document.getElementById('productModal');
  const isWished = State.wishlist.includes(p.id);
  if (modal) {
    // Gambar header: jika UMKM & punya gambar PNG, tampilkan; fallback emoji
    const imgHtml = (p.category === 'umkm' && p.gambar)
      ? `<div style="text-align:center; padding:16px 0">
           <img src="${p.gambar}" alt="${p.name}"
             style="max-width:100%; max-height:200px; object-fit:contain; border-radius:var(--radius-md)"
             onerror="this.style.display='none';document.getElementById('modal-emoji-${p.id}').style.display='block'">
           <span id="modal-emoji-${p.id}" style="font-size:6rem;display:none">${p.emoji}</span>
         </div>`
      : `<div style="text-align:center; padding: 20px 0; font-size:6rem">${p.emoji}</div>`;

    // Deskripsi produk (tersedia di UMKM, opsional di produk lain)
    const descHtml = p.desc
      ? `<p style="font-size:0.9rem; color:var(--text-secondary); line-height:1.7; margin-bottom:20px; padding:12px 14px; background:var(--bg-glass-light); border-radius:var(--radius-md)">${p.desc}</p>`
      : '';

    // Tombol aksi: UMKM → WhatsApp; reguler → cart + wishlist
    const actionHtml = p.category === 'umkm'
      ? `<div style="display:flex; gap:10px; margin-top:8px">
           <a class="product-add-btn" href="${p.whatsapp}" target="_blank" rel="noopener"
             style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;background:linear-gradient(135deg,#25D366,#128C7E)">
             <i class="fab fa-whatsapp"></i> Pesan via WhatsApp
           </a>
           <button onclick="toggleWishlist(${p.id})" style="padding:10px 16px; background:var(--bg-glass-light); border:1px solid var(--border); border-radius:var(--radius-md); color:${isWished ? 'var(--danger)' : 'var(--text-muted)'}; cursor:pointer; transition:var(--transition); font-size:1.1rem">
             <i class="${isWished ? 'fas' : 'far'} fa-heart"></i>
           </button>
         </div>`
      : `<div style="display:flex; gap:10px; margin-top:8px">
           <button class="product-add-btn" style="flex:1" onclick="addToCart({id:${p.id}, name:'${p.name.replace(/'/g,"\\'")}', price:${p.price}, emoji:'${p.emoji}'}); closeModal()">
             <i class="fas fa-cart-plus"></i> Tambah ke Keranjang
           </button>
           <button onclick="toggleWishlist(${p.id})" style="padding:10px 16px; background:var(--bg-glass-light); border:1px solid var(--border); border-radius:var(--radius-md); color:${isWished ? 'var(--danger)' : 'var(--text-muted)'}; cursor:pointer; transition:var(--transition); font-size:1.1rem">
             <i class="${isWished ? 'fas' : 'far'} fa-heart"></i>
           </button>
         </div>`;

    document.getElementById('modalBody').innerHTML = `
      ${imgHtml}
      <div style="padding: 0 0 8px">
        ${p.category === 'umkm' ? '<span class="badge" style="background:var(--accent);color:#fff;font-size:0.65rem">🌿 UMKM Lokal</span>' : ''}
        ${p.badge ? `<span class="badge badge-${p.badge === 'hot' ? 'hot' : p.badge === 'new' ? 'new' : 'sale'}">${p.badge === 'hot' ? '🔥 Terlaris' : p.badge === 'new' ? '✨ Baru' : '🏷️ Sale'}</span>` : ''}
      </div>
      <h3 style="font-size:1.2rem; font-weight:700; margin-bottom:8px">${p.name}</h3>
      <div style="color:var(--text-muted); font-size:0.85rem; margin-bottom:12px; display:flex; gap:8px; align-items:center">
        <span><i class="fas fa-store" style="color:var(--primary)"></i> ${p.shop}</span>
        <span>·</span>
        <span><i class="fas fa-location-dot" style="color:var(--primary)"></i> ${p.location}</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:16px">
        <span class="product-price" style="font-size:1.6rem">${formatRp(p.price)}</span>
        ${p.originalPrice ? `<span style="text-decoration:line-through; color:var(--text-muted)">${formatRp(p.originalPrice)}</span><span class="product-discount">-${p.discount}%</span>` : ''}
      </div>
      <div style="display:flex; gap:16px; margin-bottom:16px; font-size:0.85rem; color:var(--text-secondary)">
        <span><i class="fas fa-star" style="color:var(--warning)"></i> Rating: <strong>${p.rating}/5</strong></span>
        <span><i class="fas fa-shopping-bag" style="color:var(--primary)"></i> Terjual: <strong>${p.sold.toLocaleString()}</strong></span>
      </div>
      ${descHtml}
      ${actionHtml}
    `;
    document.getElementById('productModal').querySelector('.modal-header h3').textContent = p.name;
    openModal('productModal');
  }
}

// ---- SERVICE MODAL ----
function openServiceModal(id) {
  const s = STORE_DATA.services.find(x => x.id === id);
  if (!s) return;
  const modal = document.getElementById('productModal');
  if (modal) {
    document.getElementById('modalBody').innerHTML = `
      <div style="text-align:center; padding:20px 0; font-size:5rem">${s.emoji}</div>
      <div style="color:var(--primary); font-size:0.8rem; font-weight:600; margin-bottom:8px">📌 ${s.sub}</div>
      <h3 style="font-size:1.1rem; font-weight:700; margin-bottom:8px">${s.name}</h3>
      <div style="color:var(--text-muted); font-size:0.85rem; margin-bottom:16px"><i class="fas fa-store" style="color:var(--primary)"></i> ${s.shop}</div>
      <p style="font-size:0.9rem; color:var(--text-secondary); line-height:1.7; margin-bottom:20px">${s.desc}</p>
      <div style="display:flex; gap:16px; margin-bottom:20px; font-size:0.85rem">
        <span style="color:var(--text-secondary)"><i class="fas fa-star" style="color:var(--warning)"></i> ${s.rating}/5</span>
        <span style="color:var(--text-secondary)"><i class="fas fa-check-circle" style="color:var(--accent)"></i> ${s.sold} pesanan</span>
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:var(--bg-glass-light); border-radius:var(--radius-md); margin-bottom:16px">
        <span style="color:var(--text-secondary); font-size:0.85rem">Harga Jasa</span>
        <span class="product-price" style="font-size:1.3rem">${formatRp(s.price)}</span>
      </div>
      <button class="product-add-btn" onclick="addToCart({id:${s.id}, name:'${s.name.replace(/'/g,"\\'")}', price:${s.price}, emoji:'${s.emoji}'}); closeModal()">
        <i class="fas fa-bolt"></i> Pesan Sekarang
      </button>
    `;
    document.getElementById('productModal').querySelector('.modal-header h3').textContent = 'Detail Layanan';
    openModal('productModal');
  }
}

// ---- MODAL CONTROL ----
function openModal(id) {
  document.getElementById(id)?.closest('.modal-overlay')?.classList.add('active');
}

function closeModal() {
  document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
}

// ---- CATEGORY FILTER ----
function setCategory(cat) {
  State.activeCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll(`.cat-btn[data-cat="${cat}"]`).forEach(b => b.classList.add('active'));
  renderFilteredContent();
}

function renderFilteredContent() {
  const q = State.searchQuery.toLowerCase();
  let products = STORE_DATA.products;
  let services = STORE_DATA.services;

  if (State.activeCategory !== 'all') {
    if (State.activeCategory === 'jasa') {
      products = [];
    } else if (State.activeCategory === 'umkm') {
      products = [];
      services = [];
    } else {
      products = products.filter(p => p.category === State.activeCategory);
      services = [];
    }
  }

  if (q) {
    products = products.filter(p => p.name.toLowerCase().includes(q) || p.shop.toLowerCase().includes(q));
    services = services.filter(s => s.name.toLowerCase().includes(q) || s.sub.toLowerCase().includes(q));
  }

  const productGrid = document.getElementById('mainProductGrid');
  const serviceGrid = document.getElementById('mainServiceGrid');
  const productSection = document.getElementById('productSection');
  const serviceSection = document.getElementById('serviceSection');

  if (productGrid) {
    if (products.length > 0) {
      productGrid.innerHTML = products.map(renderProductCard).join('');
      if (productSection) productSection.style.display = '';
    } else {
      if (productSection) productSection.style.display = (State.activeCategory === 'jasa') ? 'none' : '';
      if (products.length === 0 && State.activeCategory !== 'jasa') {
        productGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)"><i class="fas fa-search" style="font-size:3rem;opacity:.3;display:block;margin-bottom:12px"></i>Produk tidak ditemukan</div>`;
      }
    }
  }

  if (serviceGrid) {
    if (State.activeCategory === 'all' || State.activeCategory === 'jasa') {
      if (serviceSection) serviceSection.style.display = '';
      serviceGrid.innerHTML = services.length
        ? services.map(renderServiceCard).join('')
        : `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)">Jasa tidak ditemukan</div>`;
    } else {
      if (serviceSection) serviceSection.style.display = 'none';
    }
  }

  // Scroll to UMKM section when category is umkm
  if (State.activeCategory === 'umkm') {
    const umkmSec = document.getElementById('umkmSection');
    if (umkmSec) setTimeout(() => umkmSec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }
}

// ---- SEARCH ----
function handleSearch(val) {
  State.searchQuery = val;
  renderFilteredContent();
  const suggestions = document.getElementById('searchSuggestions');
  if (suggestions) {
    if (val.length > 1) {
      const all = [...STORE_DATA.products.map(p => p.name), ...STORE_DATA.services.map(s => s.name)];
      const matches = all.filter(n => n.toLowerCase().includes(val.toLowerCase())).slice(0, 5);
      if (matches.length) {
        suggestions.innerHTML = matches.map(m => `<div class="suggestion-item" onclick="selectSuggestion('${m.replace(/'/g,"\\'")}')"><i class="fas fa-search"></i>${m}</div>`).join('');
        suggestions.style.display = 'block';
      } else {
        suggestions.style.display = 'none';
      }
    } else {
      suggestions.style.display = 'none';
    }
  }
}

function selectSuggestion(val) {
  const inputs = document.querySelectorAll('.search-input');
  inputs.forEach(i => i.value = val);
  handleSearch(val);
  document.getElementById('searchSuggestions').style.display = 'none';
}

// ---- CHECKOUT FLOW ----
function goToCheckout() {
  if (State.cart.length === 0) {
    showToast('Keranjang masih kosong!', 'warning');
    return;
  }
  window.location.href = 'checkout.html';
}

function initCheckoutPage() {
  const summaryContainer = document.getElementById('orderSummaryItems');
  const subtotalEl = document.getElementById('summarySubtotal');
  const ongkirEl = document.getElementById('summaryOngkir');
  const totalEl = document.getElementById('summaryTotal');

  if (!summaryContainer) return;

  if (State.cart.length === 0) {
    summaryContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; text-align:center; padding:16px">Keranjang kosong.</p>`;
    return;
  }

  const subtotal = getCartTotal();
  const ongkir = 15000;
  const total = subtotal + ongkir;

  summaryContainer.innerHTML = State.cart.map(item => `
    <div class="summary-item">
      <div class="summary-item-img">${item.emoji}</div>
      <div class="summary-item-info">
        <div class="summary-item-name">${item.name} <span style="color:var(--text-muted)">x${item.qty}</span></div>
        <div class="summary-item-price">${formatRp(item.price * item.qty)}</div>
      </div>
    </div>
  `).join('');

  if (subtotalEl) subtotalEl.textContent = formatRp(subtotal);
  if (ongkirEl) ongkirEl.textContent = formatRp(ongkir);
  if (totalEl) totalEl.textContent = formatRp(total);
}

function selectPayment(el) {
  document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
  el.classList.add('active');
}

function handleCheckoutSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const requiredFields = form.querySelectorAll('[required]');
  let valid = true;
  requiredFields.forEach(f => {
    if (!f.value.trim()) { valid = false; f.style.borderColor = 'var(--danger)'; }
    else { f.style.borderColor = ''; }
  });
  if (!valid) { showToast('Harap lengkapi semua data!', 'error'); return; }
  if (!document.querySelector('.payment-method.active')) {
    showToast('Pilih metode pembayaran terlebih dahulu!', 'warning'); return;
  }
  State.cart = [];
  saveCart();
  window.location.href = 'success.html';
}

// ---- AUTH ----
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.auth-tab[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.auth-form').forEach(f => {
    f.style.display = f.id === `${tab}Form` ? 'block' : 'none';
  });
}

// ---- UMKM FORM ----
function handleUmkmSubmit(e) {
  e.preventDefault();
  showToast('🎉 Pendaftaran berhasil! Tim kami akan menghubungi Anda.', 'success');
  e.target.reset();
  setTimeout(() => {
    document.getElementById('umkmSuccessMsg')?.scrollIntoView({ behavior: 'smooth' });
  }, 500);
}

// ---- HERO DOTS ----
function initHeroDots() {
  const dots = document.querySelectorAll('.hero-dot');
  let current = 0;
  if (!dots.length) return;
  dots[0].classList.add('active');
  setInterval(() => {
    dots[current].classList.remove('active');
    current = (current + 1) % dots.length;
    dots[current].classList.add('active');
  }, 3500);
}

// ---- MOBILE NAV ----
function toggleMobileSearch() {
  const bar = document.getElementById('mobileSearchBar');
  if (bar) bar.style.display = bar.style.display === 'none' ? 'block' : 'none';
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  updateCartUI();
  renderFilteredContent();
  initHeroDots();
  initCheckoutPage();

  // Close search suggestions on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar-search') && !e.target.closest('.mobile-search-bar')) {
      document.querySelectorAll('.search-suggestions').forEach(s => s.style.display = 'none');
    }
  });

  // Theme toggle
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', toggleTheme);
  });

  // Auth tabs
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
  });

  // Checkout form
  const checkoutForm = document.getElementById('checkoutForm');
  if (checkoutForm) checkoutForm.addEventListener('submit', handleCheckoutSubmit);

  // UMKM form
  const umkmForm = document.getElementById('umkmForm');
  if (umkmForm) umkmForm.addEventListener('submit', handleUmkmSubmit);

  // Cart overlay close
  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
});
