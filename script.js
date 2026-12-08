// Mobile Navigation Drawer Toggle
const bar = document.getElementById("bar");
const closeBtn = document.getElementById("close");
const nav = document.getElementById("navbar");

if (bar && nav) {
  bar.addEventListener("click", () => {
    nav.classList.add("active");
  });
}

if (closeBtn && nav) {
  closeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    nav.classList.remove("active");
  });
}

// Cart Storage & INR Formatting Helpers
const CART_KEY = "bloomcraft_cart_v1";
let discountRate = 0;

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (err) {
    // Ignore storage quota errors
  }
  updateCartBadge(cart);
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatINRWhole(amount) {
  const num = Math.round(Number(amount) || 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

function updateCartBadge(cart = getCart()) {
  const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
  document.querySelectorAll(".cart-count").forEach((badge) => {
    badge.textContent = totalQty;
  });
}

// Add to Cart from Product Cards & Open Single Product on Card Click
function addItemToCart(newItem) {
  const cart = getCart();
  const existing = cart.find((item) => item.id === newItem.id);
  if (existing) {
    existing.qty += newItem.qty || 1;
  } else {
    cart.push({
      id: newItem.id,
      name: newItem.name,
      price: Number(newItem.price) || 0,
      img: newItem.img,
      qty: newItem.qty || 1
    });
  }
  saveCart(cart);
}

document.querySelectorAll(".pro a[data-id]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const item = {
      id: btn.dataset.id,
      name: btn.dataset.name,
      price: Number(btn.dataset.price),
      img: btn.dataset.img,
      qty: 1
    };
    addItemToCart(item);
    alert(`Added "${item.name}" to your bouquet cart!`);
  });
});

document.querySelectorAll(".pro").forEach((card) => {
  const cartLink = card.querySelector("a[data-id]");
  if (!cartLink) return;

  card.addEventListener("click", (e) => {
    if (e.target.closest("a[data-id]")) return;
    const id = cartLink.dataset.id;
    if (id) {
      window.location.href = `sproduct.html?id=${encodeURIComponent(id)}`;
    }
  });
});

// Cart Page Rendering, Quantity, Remove & Coupon (cart.html)
function updateCartSummary(cart) {
  const subtotalEl = document.getElementById("cart-subtotal");
  const discountEl = document.getElementById("cart-discount");
  const totalEl = document.getElementById("cart-total");

  const subtotal = cart.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1),
    0
  );
  const discountAmt = subtotal * discountRate;
  const finalTotal = Math.max(0, subtotal - discountAmt);

  if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
  if (discountEl) discountEl.textContent = `-${formatINR(discountAmt)}`;
  if (totalEl) totalEl.textContent = formatINR(finalTotal);
}

function renderCartPage() {
  const tbody = document.getElementById("cart-table-body");
  if (!tbody) return;

  const cart = getCart();
  tbody.innerHTML = "";

  if (cart.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding: 28px; text-align: center; color: #465b52;">
          Your bouquet cart is empty. <a href="shop.html" style="color: #088178; font-weight: 600;">Browse flowers</a>
        </td>
      </tr>
    `;
    updateCartSummary([]);
    return;
  }

  cart.forEach((item, index) => {
    const qty = Math.max(1, parseInt(item.qty, 10) || 1);
    const lineSubtotal = (Number(item.price) || 0) * qty;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <button type="button" class="remove-item" data-index="${index}" aria-label="Remove item" style="background:none;border:none;color:#c0392b;cursor:pointer;font-size:16px;">
          ✕
        </button>
      </td>
      <td><img src="${item.img}" alt="${item.name}" /></td>
      <td>${item.name}</td>
      <td>${formatINRWhole(item.price)}</td>
      <td>
        <input type="number" min="1" value="${qty}" class="cart-qty-input" data-index="${index}" aria-label="Quantity for ${item.name}" />
      </td>
      <td>${formatINRWhole(lineSubtotal)}</td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".remove-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.index, 10);
      const updated = getCart().filter((_, i) => i !== idx);
      saveCart(updated);
      renderCartPage();
    });
  });

  tbody.querySelectorAll(".cart-qty-input").forEach((input) => {
    input.addEventListener("change", () => {
      const idx = parseInt(input.dataset.index, 10);
      const nextQty = Math.max(1, parseInt(input.value, 10) || 1);
      input.value = nextQty;
      const updated = getCart();
      if (updated[idx]) {
        updated[idx].qty = nextQty;
        saveCart(updated);
        renderCartPage();
      }
    });
  });

  updateCartSummary(cart);
}

// Coupon Code Handler (BLOOM20 -> 20% off)
const applyCouponBtn = document.getElementById("apply-coupon-btn");
if (applyCouponBtn) {
  applyCouponBtn.addEventListener("click", () => {
    const codeInput = document.getElementById("coupon-input");
    const msgEl = document.getElementById("coupon-msg");
    const entered = (codeInput?.value || "").trim().toUpperCase();

    if (entered === "BLOOM20") {
      discountRate = 0.2;
      if (msgEl) {
        msgEl.style.color = "#088178";
        msgEl.textContent = "Coupon BLOOM20 applied: 20% discount active!";
      }
    } else {
      discountRate = 0;
      if (msgEl) {
        msgEl.style.color = "#c0392b";
        msgEl.textContent = "Invalid code. Try BLOOM20 for 20% off.";
      }
    }
    updateCartSummary(getCart());
  });
}

// Payment Method Fields Toggle & Checkout Handler (cart.html)
const paymentRadios = document.querySelectorAll('input[name="payment-method"]');
const upiBox = document.getElementById("upi-box");
const cardBox = document.getElementById("card-box");
const bankBox = document.getElementById("bank-box");

if (paymentRadios.length > 0) {
  paymentRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (upiBox) upiBox.style.display = radio.value === "UPI" ? "block" : "none";
      if (cardBox) cardBox.style.display = radio.value === "Card" ? "block" : "none";
      if (bankBox) bankBox.style.display = radio.value === "NetBanking" ? "block" : "none";
    });
  });
}

const checkoutBtn = document.getElementById("checkout-btn");
if (checkoutBtn) {
  checkoutBtn.addEventListener("click", () => {
    const cart = getCart();
    if (cart.length === 0) {
      alert("Please add at least one bouquet before checking out.");
      return;
    }

    const selectedMethod =
      document.querySelector('input[name="payment-method"]:checked')?.value || "COD";

    if (selectedMethod === "UPI") {
      const upiId = document.getElementById("upi-id")?.value.trim();
      if (!upiId || !upiId.includes("@")) {
        alert("Please enter a valid UPI ID (e.g., name@okaxis).");
        return;
      }
    } else if (selectedMethod === "Card") {
      const cardNum = document.getElementById("card-number")?.value.replace(/\s+/g, "");
      const expiry = document.getElementById("card-expiry")?.value.trim();
      const cvv = document.getElementById("card-cvv")?.value.trim();
      if (!cardNum || cardNum.length < 12 || !/^\d{2}\/\d{2}$/.test(expiry) || cvv.length < 3) {
        alert("Please enter valid card details (Card Number, MM/YY, and CVV).");
        return;
      }
    } else if (selectedMethod === "NetBanking") {
      const bank = document.getElementById("bank-select")?.value;
      if (!bank) {
        alert("Please select your bank for Net Banking.");
        return;
      }
    }

    const totalText = document.getElementById("cart-total")?.textContent || "₹0.00";
    alert(
      `Order confirmed for ${totalText} via ${selectedMethod}! Your fresh BloomCraft flowers are being prepared.`
    );
    saveCart([]);
    discountRate = 0;
    const couponInput = document.getElementById("coupon-input");
    if (couponInput) couponInput.value = "";
    const msgEl = document.getElementById("coupon-msg");
    if (msgEl) msgEl.textContent = "";
    renderCartPage();
  });
}

// Single Product Detail Gallery & Query Selection (sproduct.html)
const mainImg = document.getElementById("MainImg");
const smallImgs = document.querySelectorAll(".small-img");

if (mainImg && smallImgs.length > 0) {
  smallImgs.forEach((thumb) => {
    thumb.addEventListener("click", () => {
      mainImg.src = thumb.src;
    });
  });

  const catalogMap = {
    fl1: { name: "Crimson Velvet Roses Bouquet", price: 1199, img: "./img/flowers/fl1.png" },
    fl2: { name: "Sunlit Peony & Eucalyptus", price: 1499, img: "./img/flowers/fl2.png" },
    fl3: { name: "Pastel Tulip Meadow", price: 1099, img: "./img/flowers/fl3.png" },
    fl4: { name: "Blush Hydrangea Arrangement", price: 1399, img: "./img/flowers/fl4.png" },
    fl5: { name: "Golden Sunflower Bunch", price: 899, img: "./img/flowers/fl5.png" },
    fl6: { name: "Ivory Lily & Sage Bundle", price: 1599, img: "./img/flowers/fl6.png" },
    fl7: { name: "Lavender & Dried Wildflowers", price: 999, img: "./img/flowers/fl7.png" },
    fl8: { name: "Coral Ranunculus Posy", price: 1299, img: "./img/flowers/fl8.png" },
    fl9: { name: "Apricot Carnation & Rose Mix", price: 1149, img: "./img/flowers/fl9.png" },
    fl10: { name: "White Orchid Ceramic Pot", price: 1799, img: "./img/flowers/fl10.png" },
    fl11: { name: "Wild Chamomile & Daisy Bunch", price: 799, img: "./img/flowers/fl11.png" },
    fl12: { name: "Burgundy Dahlia Bouquet", price: 1549, img: "./img/flowers/fl12.png" }
  };

  const params = new URLSearchParams(window.location.search);
  const selectedId = params.get("id") || "fl1";
  const currentItem = catalogMap[selectedId] || catalogMap.fl1;

  const titleEl = document.getElementById("spro-title");
  const priceEl = document.getElementById("spro-price");
  if (titleEl) titleEl.textContent = currentItem.name;
  if (priceEl) priceEl.textContent = formatINRWhole(currentItem.price);
  mainImg.src = currentItem.img;

  const sproAddBtn = document.getElementById("spro-add-btn");
  if (sproAddBtn) {
    sproAddBtn.addEventListener("click", () => {
      const qtyInput = document.getElementById("spro-qty");
      const optionSelect = document.getElementById("spro-option");
      const qty = Math.max(1, parseInt(qtyInput?.value, 10) || 1);
      const wrapOption = optionSelect?.value || "";
      const fullName = wrapOption ? `${currentItem.name} (${wrapOption})` : currentItem.name;
      const itemKey = wrapOption
        ? `${selectedId}_${wrapOption.replace(/\s+/g, "_")}`
        : selectedId;

      addItemToCart({
        id: itemKey,
        name: fullName,
        price: currentItem.price,
        img: currentItem.img,
        qty
      });
      alert(`Added ${qty} × "${fullName}" to your bouquet cart!`);
    });
  }
}

// Newsletter Sign Up Handler
const newsletterBtn = document.getElementById("newsletter-btn");
if (newsletterBtn) {
  newsletterBtn.addEventListener("click", () => {
    const emailInput = document.getElementById("newsletter-email");
    const emailVal = (emailInput?.value || "").trim();
    if (!emailVal || !emailVal.includes("@")) {
      alert("Please enter a valid email address for flower alerts.");
      return;
    }
    alert(`Subscribed ${emailVal} to BloomCraft fresh harvest alerts!`);
    if (emailInput) emailInput.value = "";
  });
}

// Contact Form Handler (contact.html)
const contactForm = document.getElementById("contact-form");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const senderName = document.getElementById("contact-name")?.value.trim() || "there";
    alert(`Thank you, ${senderName}! Your message has been received by BloomCraft.`);
    contactForm.reset();
  });
}

// Initial Sync on Load
updateCartBadge();
renderCartPage();