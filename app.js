(() => {
  'use strict';

  const UNIT_PRICE = 30;
  const SHIPPING_RATES = {
    standard: { label: 'Standard delivery', eta: 'Standard delivery · 3–5 business days', price: 6 },
    express: { label: 'Express delivery', eta: 'Express delivery · 1–2 business days', price: 14 },
  };

  const GALLERY_VIEWS = [
    { src: './assets/images/gallery-2.png', label: 'three-quarter right view' },
    { src: './assets/images/gallery-3.png', label: 'right profile view' },
    { src: './assets/images/gallery-4.png', label: 'far right profile view' },
    { src: './assets/images/gallery-5.png', label: 'back view' },
    { src: './assets/images/gallery-6.png', label: 'left profile view' },
    { src: './assets/images/gallery-7.png', label: 'three-quarter back view' },
    { src: './assets/images/gallery-8.png', label: 'three-quarter front view' },
    { src: './assets/images/gallery-1.png', label: 'front view' },
  ];

  const STORAGE_KEY = 'dogcafe:cart:v1';
  const MAX_QTY = 99;
  const VALID_PROMO_CODES = { SWEET10: 0.1, CAFE10: 0.1, ZALUPA: 1 };
  const promoMessage = (code) =>
    `${code} applied — ${Math.round(VALID_PROMO_CODES[code] * 100)}% sweet treat discount!`;

  const state = {
    galleryIndex: 7, // Start at 8/8 (front view) matching the Figma artboard
    spinTimer: null,
    bagQty: 0,
    discountRate: 0,
    discountCode: '',
    shippingMethod: 'standard',
    currentView: 'storefront', // 'storefront' | 'bag' | 'checkout' | 'confirmed'
  };

  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  // --- Cart persistence (localStorage, fails safe if storage is blocked) ---
  function loadCart() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const qty = Number.parseInt(saved.bagQty, 10);
      state.bagQty = Number.isFinite(qty) ? Math.min(MAX_QTY, Math.max(0, qty)) : 0;
      if (hasOwn(SHIPPING_RATES, saved.shippingMethod)) state.shippingMethod = saved.shippingMethod;
      // Re-validate the code instead of trusting a stored rate.
      if (state.bagQty > 0 && hasOwn(VALID_PROMO_CODES, saved.discountCode)) {
        state.discountCode = saved.discountCode;
        state.discountRate = VALID_PROMO_CODES[saved.discountCode];
      }
    } catch (err) {
      // Corrupt JSON or storage unavailable: start with an empty bag.
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bagQty: state.bagQty,
          shippingMethod: state.shippingMethod,
          discountCode: state.discountCode,
        })
      );
    } catch (err) {
      // Private mode / quota: the cart still works for this session.
    }
  }

  loadCart();

  // DOM References
  const bodyEl = document.body;
  const announcementText = document.getElementById('announcementText');
  const brandLogoLink = document.getElementById('brandLogoLink');
  const headerBagBtn = document.getElementById('headerBagBtn');
  const headerBagLabel = document.getElementById('headerBagLabel');
  const headerBottomStrip = document.getElementById('headerBottomStrip');
  const laceTopWrap = document.getElementById('laceTopWrap');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');

  const storefrontView = document.getElementById('storefrontView');
  const storeFlowView = document.getElementById('storeFlowView');
  const bagStepPanel = document.getElementById('bagStepPanel');
  const checkoutStepPanel = document.getElementById('checkoutStepPanel');
  const confirmedStepPanel = document.getElementById('confirmedStepPanel');

  // Gallery elements
  const galleryTouchStage = document.getElementById('galleryTouchStage');
  const galleryMainImg = document.getElementById('galleryMainImg');
  const galleryPrevBtn = document.getElementById('galleryPrevBtn');
  const galleryNextBtn = document.getElementById('galleryNextBtn');
  const galleryDots = document.getElementById('galleryDots');
  const galleryCaptionText = document.getElementById('galleryCaptionText');
  const spinDogBtn = document.getElementById('spinDogBtn');

  // Buy & Newsletter elements
  const addToBagBtn = document.getElementById('addToBagBtn');
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterEmail = document.getElementById('newsletterEmail');
  const newsletterFeedback = document.getElementById('newsletterFeedback');

  // Bag elements
  const bagSubtitle = document.getElementById('bagSubtitle');
  const bagEmptyState = document.getElementById('bagEmptyState');
  const bagContentGrid = document.getElementById('bagContentGrid');
  const emptyBackToShopBtn = document.getElementById('emptyBackToShopBtn');
  const qtyMinusBtn = document.getElementById('qtyMinusBtn');
  const qtyPlusBtn = document.getElementById('qtyPlusBtn');
  const bagQtyValue = document.getElementById('bagQtyValue');
  const removeItemBtn = document.getElementById('removeItemBtn');
  const bagItemSubtotal = document.getElementById('bagItemSubtotal');
  const giftNoteToggleBtn = document.getElementById('giftNoteToggleBtn');
  const giftNoteEditor = document.getElementById('giftNoteEditor');
  const keepExploringBtn = document.getElementById('keepExploringBtn');
  const summaryFriendCount = document.getElementById('summaryFriendCount');
  const summarySubtotal = document.getElementById('summarySubtotal');
  const summaryShipping = document.getElementById('summaryShipping');
  const bagDiscountRow = document.getElementById('bagDiscountRow');
  const bagDiscountCodeLabel = document.getElementById('bagDiscountCodeLabel');
  const bagDiscountAmount = document.getElementById('bagDiscountAmount');
  const summaryTotal = document.getElementById('summaryTotal');
  const goToCheckoutBtn = document.getElementById('goToCheckoutBtn');
  const bagPromoForm = document.getElementById('bagPromoForm');
  const bagPromoInput = document.getElementById('bagPromoInput');
  const bagPromoFeedback = document.getElementById('bagPromoFeedback');

  // Checkout elements
  const checkoutForm = document.getElementById('checkoutForm');
  const applePayBtn = document.getElementById('applePayBtn');
  const paypalBtn = document.getElementById('paypalBtn');
  const shipStandardCard = document.getElementById('shipStandardCard');
  const shipExpressCard = document.getElementById('shipExpressCard');
  const placeOrderBtn = document.getElementById('placeOrderBtn');
  const backToBagBtn = document.getElementById('backToBagBtn');
  const chkSummaryHeading = document.getElementById('chkSummaryHeading');
  const chkSummaryQty = document.getElementById('chkSummaryQty');
  const chkMiniMeta = document.getElementById('chkMiniMeta');
  const chkMiniPrice = document.getElementById('chkMiniPrice');
  const chkSubtotal = document.getElementById('chkSubtotal');
  const chkShippingLabel = document.getElementById('chkShippingLabel');
  const chkShipping = document.getElementById('chkShipping');
  const chkDiscountRow = document.getElementById('chkDiscountRow');
  const chkDiscountAmount = document.getElementById('chkDiscountAmount');
  const chkTotal = document.getElementById('chkTotal');
  const chkPromoForm = document.getElementById('chkPromoForm');
  const chkPromoInput = document.getElementById('chkPromoInput');
  const chkPromoFeedback = document.getElementById('chkPromoFeedback');
  const chkNeedHandLink = document.getElementById('chkNeedHandLink');

  // Confirmed elements
  const confirmedGreeting = document.getElementById('confirmedGreeting');
  const confirmedEmailNote = document.getElementById('confirmedEmailNote');
  const confirmedOrderRef = document.getElementById('confirmedOrderRef');
  const confItemLine = document.getElementById('confItemLine');
  const confItemPrice = document.getElementById('confItemPrice');
  const confShipLabel = document.getElementById('confShipLabel');
  const confShipPrice = document.getElementById('confShipPrice');
  const confPaidTotal = document.getElementById('confPaidTotal');
  const confAddressBlock = document.getElementById('confAddressBlock');
  const confShipEta = document.getElementById('confShipEta');
  const viewOrderSummaryBtn = document.getElementById('viewOrderSummaryBtn');
  const backToCafeBtn = document.getElementById('backToCafeBtn');

  const toastBanner = document.getElementById('toastBanner');
  let toastTimeout = null;

  // Promo messages are shown in both the bag and the checkout panels.
  function setPromoFeedback(message) {
    bagPromoFeedback.textContent = message;
    chkPromoFeedback.textContent = message;
  }

  // Easter egg: promo code SIXSEVEN sends "67" floating up across the whole page.
  function launchSixSeven() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    let layer = document.getElementById('sixsevenLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'sixsevenLayer';
      layer.className = 'sixseven-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    if (layer.childElementCount > 150) return true; // a burst is already running
    const colors = [
      'var(--accent-berry)',
      'var(--bg-hero-blue)',
      'var(--bg-announcement)',
      'var(--bg-gold)',
      'var(--bg-cream)',
    ];
    const small = window.innerWidth < 600;
    const count = small ? 36 : 60;
    for (let i = 0; i < count; i += 1) {
      const bit = document.createElement('span');
      bit.className = 'sixseven-bit';
      bit.textContent = '67';
      bit.style.setProperty('--x', `${(Math.random() * 90).toFixed(1)}%`);
      bit.style.setProperty('--size', `${((small ? 26 : 34) + Math.random() * (small ? 46 : 70)).toFixed(0)}px`);
      bit.style.setProperty('--dur', `${(2.6 + Math.random() * 2.2).toFixed(2)}s`);
      bit.style.setProperty('--delay', `${(Math.random() * 1.6).toFixed(2)}s`);
      bit.style.setProperty('--drift', `${((Math.random() - 0.5) * 180).toFixed(0)}px`);
      bit.style.setProperty('--rot-start', `${((Math.random() - 0.5) * 50).toFixed(0)}deg`);
      bit.style.setProperty('--rot-end', `${((Math.random() - 0.5) * 120).toFixed(0)}deg`);
      bit.style.setProperty('--c', colors[i % colors.length]);
      bit.addEventListener('animationend', () => bit.remove());
      layer.appendChild(bit);
    }
    return true;
  }

  function formatMoney(amount) {
    return `$${amount.toFixed(2)}`;
  }

  function showToast(message) {
    toastBanner.textContent = message;
    toastBanner.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastBanner.hidden = true;
    }, 2800);
  }

  // =========================================================
  // Gallery Turntable
  // =========================================================
  function renderGalleryDots() {
    galleryDots.innerHTML = '';
    GALLERY_VIEWS.forEach((view, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'gallery-dot' + (idx === state.galleryIndex ? ' is-active' : '');
      dot.setAttribute('aria-label', `Show ${view.label}`);
      dot.setAttribute('aria-selected', idx === state.galleryIndex ? 'true' : 'false');
      dot.setAttribute('role', 'tab');
      dot.addEventListener('click', () => {
        stopSpin();
        setGalleryIndex(idx);
      });
      galleryDots.appendChild(dot);
    });
  }

  function setGalleryIndex(newIndex) {
    const total = GALLERY_VIEWS.length;
    state.galleryIndex = ((newIndex % total) + total) % total;
    const current = GALLERY_VIEWS[state.galleryIndex];

    galleryMainImg.classList.add('is-switching');
    window.setTimeout(() => {
      galleryMainImg.src = current.src;
      galleryMainImg.alt = `Baked Flurry doll — ${current.label}`;
      galleryMainImg.classList.remove('is-switching');
    }, 90);

    galleryCaptionText.textContent = `swipe or tap to twirl · ${state.galleryIndex + 1}/${total}`;
    renderGalleryDots();
  }

  function startSpin() {
    if (state.spinTimer) return;
    spinDogBtn.classList.add('is-spinning');
    spinDogBtn.textContent = 'Pause spin';
    state.spinTimer = window.setInterval(() => {
      setGalleryIndex(state.galleryIndex + 1);
    }, 380);
  }

  function stopSpin() {
    if (!state.spinTimer) return;
    window.clearInterval(state.spinTimer);
    state.spinTimer = null;
    spinDogBtn.classList.remove('is-spinning');
    spinDogBtn.textContent = 'Spin the dog';
  }

  function toggleSpin() {
    if (state.spinTimer) {
      stopSpin();
    } else {
      setGalleryIndex(state.galleryIndex + 1);
      startSpin();
    }
  }

  galleryPrevBtn.addEventListener('click', () => {
    stopSpin();
    setGalleryIndex(state.galleryIndex - 1);
  });

  galleryNextBtn.addEventListener('click', () => {
    stopSpin();
    setGalleryIndex(state.galleryIndex + 1);
  });

  spinDogBtn.addEventListener('click', toggleSpin);

  // Keyboard & Pointer Swipe on Gallery Stage
  galleryTouchStage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopSpin();
      setGalleryIndex(state.galleryIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stopSpin();
      setGalleryIndex(state.galleryIndex + 1);
    }
  });

  let dragStartX = null;
  galleryTouchStage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragStartX = e.clientX;
  });

  galleryTouchStage.addEventListener('pointerup', (e) => {
    if (dragStartX === null) return; // pointerdown started on a button
    const deltaX = e.clientX - dragStartX;
    dragStartX = null;
    stopSpin();
    if (Math.abs(deltaX) > 28) {
      setGalleryIndex(deltaX < 0 ? state.galleryIndex + 1 : state.galleryIndex - 1);
    } else {
      setGalleryIndex(state.galleryIndex + 1);
    }
  });

  galleryTouchStage.addEventListener('pointercancel', () => {
    dragStartX = null;
  });

  // Preload gallery angles gently
  GALLERY_VIEWS.forEach((v) => {
    const preload = new Image();
    preload.src = v.src;
  });

  // =========================================================
  // Pricing & Cart Calculation
  // =========================================================
  function calculateTotals() {
    const subtotal = state.bagQty * UNIT_PRICE;
    const discount = subtotal * state.discountRate;
    // A 100% code makes the whole order free, delivery included.
    const freeOrder = state.discountRate >= 1;
    const shipping = state.bagQty > 0 && !freeOrder ? SHIPPING_RATES[state.shippingMethod].price : 0;
    const total = Math.max(0, subtotal - discount + shipping);
    return { subtotal, discount, shipping, total };
  }

  function updateCartUI() {
    // An empty bag has no discount; also keep quantity within sane bounds.
    state.bagQty = Math.min(MAX_QTY, Math.max(0, state.bagQty));
    if (state.bagQty === 0 && state.discountRate > 0) {
      state.discountRate = 0;
      state.discountCode = '';
      setPromoFeedback('');
      bagPromoInput.value = '';
      chkPromoInput.value = '';
    }
    saveCart();

    headerBagLabel.textContent = `Bag (${state.bagQty})`;
    const { subtotal, discount, shipping, total } = calculateTotals();

    const isEmpty = state.bagQty === 0;
    bagEmptyState.hidden = !isEmpty;
    bagContentGrid.hidden = isEmpty;

    const friendWord = state.bagQty === 1 ? 'friend' : 'friends';
    bagSubtitle.textContent = isEmpty
      ? 'Your shopping bag is currently empty.'
      : `${state.bagQty === 1 ? 'One' : state.bagQty} handmade ${friendWord}, ready for their next adventure.`;

    bagQtyValue.textContent = String(state.bagQty);
    bagItemSubtotal.textContent = formatMoney(subtotal);
    summaryFriendCount.textContent = `Subtotal · ${state.bagQty} ${friendWord}`;
    summarySubtotal.textContent = formatMoney(subtotal);
    summaryShipping.textContent = formatMoney(shipping);

    if (discount > 0) {
      bagDiscountRow.hidden = false;
      bagDiscountCodeLabel.textContent = state.discountCode;
      bagDiscountAmount.textContent = `−${formatMoney(discount)}`;
      chkDiscountRow.hidden = false;
      chkDiscountAmount.textContent = `−${formatMoney(discount)}`;
    } else {
      bagDiscountRow.hidden = true;
      chkDiscountRow.hidden = true;
    }

    summaryTotal.textContent = formatMoney(total);

    // Checkout summary sync
    chkSummaryHeading.textContent = state.bagQty === 1 ? 'Your little friend' : 'Your little friends';
    chkSummaryQty.textContent = String(state.bagQty);
    chkMiniMeta.textContent = `Cafe Brown · Qty ${state.bagQty}`;
    chkMiniPrice.textContent = formatMoney(subtotal);
    chkSubtotal.textContent = formatMoney(subtotal);
    chkShippingLabel.textContent = SHIPPING_RATES[state.shippingMethod].label;
    chkShipping.textContent = formatMoney(shipping);
    chkTotal.textContent = formatMoney(total);
    placeOrderBtn.textContent = `Pay ${formatMoney(total)} & place order  →`;
  }

  function applyPromoCode(rawCode) {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setPromoFeedback('Enter SWEET10 or CAFE10 for 10% off.');
      return;
    }
    if (code === 'SIXSEVEN') {
      // Not a discount: it only triggers the animation, so it works with an empty bag too.
      const played = launchSixSeven();
      setPromoFeedback(
        played ? 'SIXSEVEN! 6… 7! (No discount, just vibes.)' : 'SIXSEVEN! (Animation is off because reduced motion is on.)'
      );
      bagPromoInput.value = '';
      chkPromoInput.value = '';
      return;
    }
    if (state.bagQty === 0) {
      setPromoFeedback('Add a little friend to your bag first.');
      return;
    }
    if (hasOwn(VALID_PROMO_CODES, code)) {
      state.discountRate = VALID_PROMO_CODES[code];
      state.discountCode = code;
      bagPromoInput.value = code;
      chkPromoInput.value = code;
      setPromoFeedback(promoMessage(code));
      updateCartUI();
      showToast(`Treat code ${code} applied!`);
    } else {
      setPromoFeedback('Try SWEET10 for 10% off your little friend.');
    }
  }

  // =========================================================
  // View Navigation (Storefront vs Bag / Checkout / Confirmed)
  // =========================================================
  function switchView(viewName, scrollTargetId) {
    state.currentView = viewName;
    const isStore = viewName !== 'storefront';
    if (isStore) stopSpin(); // don't keep the turntable running off-screen

    bodyEl.classList.toggle('is-store-flow', isStore);
    storefrontView.hidden = isStore;
    storeFlowView.hidden = !isStore;
    headerBottomStrip.hidden = isStore;
    laceTopWrap.hidden = isStore;

    bagStepPanel.hidden = viewName !== 'bag';
    checkoutStepPanel.hidden = viewName !== 'checkout';
    confirmedStepPanel.hidden = viewName !== 'confirmed';

    announcementText.textContent = isStore
      ? 'Handmade with sugar, Coffee & lots of love'
      : 'made with sugar coffee & lots of love';

    updateCartUI();

    if (scrollTargetId) {
      const target = document.getElementById(scrollTargetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Nav links & mobile drawer
  mobileMenuBtn.addEventListener('click', () => {
    const nextOpen = mobileNavDrawer.hidden;
    mobileNavDrawer.hidden = !nextOpen;
    mobileMenuBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  // Close the mobile menu with Escape or a tap outside of it.
  function closeMobileMenu() {
    if (mobileNavDrawer.hidden) return;
    mobileNavDrawer.hidden = true;
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileMenu();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!mobileNavDrawer.contains(e.target) && !mobileMenuBtn.contains(e.target)) closeMobileMenu();
  });

  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      mobileNavDrawer.hidden = true;
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
      const sectionMap = { story: 'hero', shop: 'shop', mail: 'sweet-mail' };
      const targetId = sectionMap[link.dataset.nav] || 'hero';
      switchView('storefront', targetId);
    });
  });

  document.querySelectorAll('[data-back-cafe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sectionMap = { story: 'hero', shop: 'shop', mail: 'sweet-mail' };
      switchView('storefront', sectionMap[btn.dataset.backCafe]);
    });
  });

  brandLogoLink.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('storefront');
  });

  headerBagBtn.addEventListener('click', () => {
    switchView('bag');
  });

  document.getElementById('footerDeliveryLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('bag');
  });

  // Add to bag CTA
  addToBagBtn.addEventListener('click', () => {
    if (state.bagQty >= MAX_QTY) {
      showToast(`Max ${MAX_QTY} friends per order`);
      return;
    }
    state.bagQty += 1;
    updateCartUI();
    showToast(`Added Baked Flurry Doggy to your bag (${state.bagQty})`);
  });

  // Bag actions
  qtyMinusBtn.addEventListener('click', () => {
    state.bagQty = Math.max(0, state.bagQty - 1);
    updateCartUI();
  });

  qtyPlusBtn.addEventListener('click', () => {
    if (state.bagQty >= MAX_QTY) return;
    state.bagQty += 1;
    updateCartUI();
  });

  removeItemBtn.addEventListener('click', () => {
    state.bagQty = 0;
    updateCartUI();
  });

  giftNoteToggleBtn.addEventListener('click', () => {
    const isHidden = giftNoteEditor.hidden;
    giftNoteEditor.hidden = !isHidden;
    giftNoteToggleBtn.textContent = isHidden ? 'Hide gift note −' : 'Add a gift note +';
  });

  keepExploringBtn.addEventListener('click', () => switchView('storefront', 'shop'));
  emptyBackToShopBtn.addEventListener('click', () => switchView('storefront', 'shop'));

  goToCheckoutBtn.addEventListener('click', () => {
    if (state.bagQty === 0) return;
    switchView('checkout');
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.goto === 'checkout' && state.bagQty === 0) {
        showToast('Add a friend to your bag first!');
        return;
      }
      switchView(btn.dataset.goto);
    });
  });

  bagPromoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    applyPromoCode(bagPromoInput.value);
  });

  chkPromoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    applyPromoCode(chkPromoInput.value);
  });

  // Checkout Shipping Radio Selection
  document.querySelectorAll('input[name="shippingMethod"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      state.shippingMethod = radio.value;
      shipStandardCard.classList.toggle('is-selected', radio.value === 'standard');
      shipExpressCard.classList.toggle('is-selected', radio.value === 'express');
      updateCartUI();
    });
  });

  backToBagBtn.addEventListener('click', () => switchView('bag'));

  chkNeedHandLink.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('storefront', 'sweet-mail');
  });

  function generateOrderRef() {
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.floor(Math.random() * 36 * 36).toString(36).toUpperCase().padStart(2, '0');
    return `DD-${stamp}${rand}`;
  }

  function fieldValue(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function completeOrder(source) {
    if (state.bagQty === 0) {
      showToast('Add a friend to your bag first!');
      switchView('bag');
      return;
    }
    const qty = state.bagQty;
    const { subtotal, shipping, total } = calculateTotals();

    // Apple Pay / PayPal skip the form, so fields may be empty: don't invent data.
    const firstName = fieldValue('chkFirstName');
    const lastName = fieldValue('chkLastName');
    const email = fieldValue('chkEmail');
    const street = fieldValue('chkStreet');
    const apt = fieldValue('chkApt');
    const city = fieldValue('chkCity');
    const postcode = fieldValue('chkPostcode');
    const country = document.getElementById('chkCountry').value || '';
    const usedWallet = source === 'wallet';

    const friendLabel = qty === 1 ? 'little friend' : `${qty} little friends`;
    confirmedGreeting.textContent = firstName
      ? `Thank you, ${firstName}. Your ${friendLabel} can’t wait to meet you.`
      : `Thank you! Your ${friendLabel} can’t wait to meet you.`;
    confirmedEmailNote.textContent = email
      ? `A confirmation is on its way to ${email}.`
      : 'A confirmation is on its way to the email on your payment account.';

    const orderRef = generateOrderRef();
    confirmedOrderRef.textContent = '';
    const strong = document.createElement('strong');
    strong.textContent = `ORDER ${orderRef}`;
    confirmedOrderRef.append(strong, ` \u00a0·\u00a0 ${friendLabel} · ${formatMoney(total)}`);

    confItemLine.textContent = `Baked Flurry Doggy × ${qty}`;
    confItemPrice.textContent = formatMoney(subtotal);
    confShipLabel.textContent = SHIPPING_RATES[state.shippingMethod].label;
    confShipPrice.textContent = formatMoney(shipping);
    confPaidTotal.textContent = formatMoney(total);
    confShipEta.textContent = SHIPPING_RATES[state.shippingMethod].eta;

    const name = [firstName, lastName].filter(Boolean).join(' ');
    const lines = [
      name,
      apt ? [street, apt].filter(Boolean).join(', ') : street,
      [city, postcode].filter(Boolean).join(' '),
      country,
    ].filter(Boolean);
    if (lines.length === 0 && usedWallet) {
      lines.push('Shipping address from your wallet payment');
    }
    confAddressBlock.textContent = '';
    lines.forEach((line, idx) => {
      confAddressBlock.appendChild(document.createTextNode(line));
      if (idx < lines.length - 1) confAddressBlock.appendChild(document.createElement('br'));
    });

    state.bagQty = 0;
    state.discountRate = 0;
    state.discountCode = '';
    setPromoFeedback('');
    bagPromoInput.value = '';
    chkPromoInput.value = '';
    switchView('confirmed');
  }

  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!checkoutForm.checkValidity()) {
      checkoutForm.reportValidity();
      return;
    }
    completeOrder('form');
  });

  applePayBtn.addEventListener('click', () => completeOrder('wallet'));
  paypalBtn.addEventListener('click', () => completeOrder('wallet'));

  viewOrderSummaryBtn.addEventListener('click', () => {
    document.querySelector('.confirmed-details-card').scrollIntoView({ behavior: 'smooth' });
  });

  backToCafeBtn.addEventListener('click', () => switchView('storefront'));

  // Newsletter Submission
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = newsletterEmail.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      newsletterFeedback.textContent = 'Please pop in a valid email address so we can write back!';
      newsletterEmail.focus();
      return;
    }
    newsletterFeedback.textContent = `Welcome to the pen pal club, ${email}!`;
    newsletterEmail.value = '';
  });

  // Initial render
  document.querySelectorAll('input[name="shippingMethod"]').forEach((radio) => {
    radio.checked = radio.value === state.shippingMethod;
  });
  shipStandardCard.classList.toggle('is-selected', state.shippingMethod === 'standard');
  shipExpressCard.classList.toggle('is-selected', state.shippingMethod === 'express');
  if (state.discountCode) {
    bagPromoInput.value = state.discountCode;
    chkPromoInput.value = state.discountCode;
    setPromoFeedback(promoMessage(state.discountCode));
  }

  // Keep several open tabs in sync with the same cart.
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    state.bagQty = 0;
    state.discountRate = 0;
    state.discountCode = '';
    loadCart();
    updateCartUI();
  });

  renderGalleryDots();
  updateCartUI();
})();