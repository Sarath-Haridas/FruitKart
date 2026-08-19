// FruitKart Cart Panel Component
import { state } from "../state.js";
import { openUPIPaymentModal } from "./UPIPayment.js";

// Cached student details to auto-fill next time
let savedStudentInfo = JSON.parse(localStorage.getItem("fk_student_info")) || {
  name: "",
  rollNo: "",
  batch: "PGPM 2026",
  phone: ""
};

export function renderCart() {
  const cartContainer = document.getElementById("cart-items-container");
  const cartFooter = document.getElementById("cart-footer");
  
  const cartDetails = state.getCartDetails();
  const total = state.getCartTotal();
  const count = state.getCartItemsCount();
  
  // Update header badge count
  const badge = document.getElementById("cart-badge-count");
  if (badge) badge.innerText = count;

  if (cartDetails.length === 0) {
    cartContainer.innerHTML = `
      <div class="cart-empty-state">
        <i data-lucide="shopping-cart"></i>
        <h3>Your basket is empty</h3>
        <p>Browse the store and add fresh fruits to start your order!</p>
      </div>
    `;
    cartFooter.innerHTML = "";
    if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
      lucide.createIcons();
    }
    return;
  }

  // Render items list
  cartContainer.innerHTML = `
    <div class="cart-items-list" style="margin-bottom: 2rem;">
      ${cartDetails.map(item => `
        <div class="cart-item" data-id="${item.fruitId}">
          <img class="cart-item-img" src="${item.fruit?.img || ''}" alt="${item.fruit?.name || 'Fruit'}" 
               onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'400\\' viewBox=\\'0 0 400 400\\'><rect width=\\'400\\' height=\\'400\\' fill=\\'%23f1f5f9\\'/><text x=\\'50%\\' y=\\'50%\\' font-family=\\'sans-serif\\' font-size=\\'36\\' fill=\\'%2394a3b8\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'>No Image</text></svg>'">
          <div class="cart-item-details">
            <h4 class="cart-item-name">${item.fruit?.name || 'Unknown'}</h4>
            <div class="cart-item-price">₹${item.fruit?.price || 0} / ${item.fruit?.unit || ''}</div>
            
            <div class="cart-item-controls">
              <div class="quantity-picker">
                <button class="quantity-btn dec-qty" data-id="${item.fruitId}"><i data-lucide="minus"></i></button>
                <div class="quantity-value">${item.quantity}</div>
                <button class="quantity-btn inc-qty" data-id="${item.fruitId}"><i data-lucide="plus"></i></button>
              </div>
              
              <button class="cart-remove-btn delete-item" data-id="${item.fruitId}">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
          <div style="font-weight: 700; align-self: center; font-size: 0.95rem; margin-left: 0.5rem; color: var(--text-primary)">
            ₹${item.itemTotal}
          </div>
        </div>
      `).join('')}
    </div>

    <!-- Student Details Form -->
    <div class="checkout-form" style="border-top: 1px solid var(--border-color); padding-top: 1.5rem;">
      <h3 style="font-family: var(--font-heading); font-size: 1.05rem; font-weight: 700; margin-bottom: 1rem; color: var(--text-primary);">
        Student Delivery Info
      </h3>
      <form id="student-checkout-form">
        <div class="form-group">
          <label for="student-name">Full Name</label>
          <input type="text" id="student-name" class="form-input" placeholder="e.g. Rahul Sharma" value="${savedStudentInfo.name}" required>
        </div>
        <div class="form-group">
          <label for="student-roll">Roll Number</label>
          <input type="text" id="student-roll" class="form-input" placeholder="e.g. 2026-MBA-102" value="${savedStudentInfo.rollNo}" required>
        </div>
        <div class="split-form-row">
          <div class="form-group">
            <label for="student-batch">Batch</label>
            <select id="student-batch" class="form-select" required>
              <option value="PGPM 2026" ${savedStudentInfo.batch === 'PGPM 2026' ? 'selected' : ''}>PGPM 2026</option>
              <option value="PGPM 2027" ${savedStudentInfo.batch === 'PGPM 2027' ? 'selected' : ''}>PGPM 2027</option>
              <option value="PGDM 2026" ${savedStudentInfo.batch === 'PGDM 2026' ? 'selected' : ''}>PGDM 2026</option>
              <option value="PGDM 2027" ${savedStudentInfo.batch === 'PGDM 2027' ? 'selected' : ''}>PGDM 2027</option>
              <option value="Executive MBA" ${savedStudentInfo.batch === 'Executive MBA' ? 'selected' : ''}>Executive MBA</option>
              <option value="Faculty/Staff" ${savedStudentInfo.batch === 'Faculty/Staff' ? 'selected' : ''}>Faculty/Staff</option>
            </select>
          </div>
          <div class="form-group">
            <label for="student-phone">Phone (WhatsApp)</label>
            <input type="tel" id="student-phone" class="form-input" placeholder="10-digit Mobile" pattern="[0-9]{10}" value="${savedStudentInfo.phone}" required>
          </div>
        </div>
      </form>
    </div>
  `;

  // Render footer
  cartFooter.innerHTML = `
    <div class="summary-row">
      <span>Subtotal</span>
      <span>₹${total}</span>
    </div>
    <div class="summary-row">
      <span>Delivery Fee (Campus)</span>
      <span style="color: var(--primary); font-weight: 600;">FREE</span>
    </div>
    <div class="summary-row total">
      <span>Total Amount</span>
      <span>₹${total}</span>
    </div>
    
    <button id="btn-checkout-submit" class="btn-block-action primary" style="margin-top: 1rem;">
      <i data-lucide="wallet"></i> Pay via UPI (₹${total})
    </button>
  `;

  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }
  setupCartListeners();
}

function setupCartListeners() {
  const panel = document.getElementById("cart-panel");
  const cartContainer = document.getElementById("cart-items-container");

  // Quantity Dec
  cartContainer.querySelectorAll(".dec-qty").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const item = state.cart.find(c => c.fruitId === id);
      if (item) {
        state.updateCartQuantity(id, item.quantity - 1);
      }
    });
  });

  // Quantity Inc
  cartContainer.querySelectorAll(".inc-qty").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const item = state.cart.find(c => c.fruitId === id);
      if (item) {
        state.updateCartQuantity(id, item.quantity + 1);
      }
    });
  });

  // Delete Item
  cartContainer.querySelectorAll(".delete-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      state.removeFromCart(id);
      window.showToast("Removed", "Item removed from basket.", "success");
    });
  });

  // Form input cache updater
  const nameInput = document.getElementById("student-name");
  const rollInput = document.getElementById("student-roll");
  const batchSelect = document.getElementById("student-batch");
  const phoneInput = document.getElementById("student-phone");

  const saveFormCache = () => {
    if (nameInput) savedStudentInfo.name = nameInput.value;
    if (rollInput) savedStudentInfo.rollNo = rollInput.value;
    if (batchSelect) savedStudentInfo.batch = batchSelect.value;
    if (phoneInput) savedStudentInfo.phone = phoneInput.value;
    localStorage.setItem("fk_student_info", JSON.stringify(savedStudentInfo));
  };

  [nameInput, rollInput, batchSelect, phoneInput].forEach(el => {
    if (el) el.addEventListener("change", saveFormCache);
  });

  // Checkout trigger button
  const checkoutBtn = document.getElementById("btn-checkout-submit");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", (e) => {
      // Validate form
      const name = nameInput.value.trim();
      const rollNo = rollInput.value.trim();
      const batch = batchSelect.value;
      const phone = phoneInput.value.trim();
      
      if (!name || !rollNo || !phone) {
        window.showToast("Form Incomplete", "Please fill in all student delivery details.", "error");
        return;
      }
      
      if (!/^[0-9]{10}$/.test(phone)) {
        window.showToast("Invalid Phone", "Please enter a valid 10-digit mobile number.", "error");
        return;
      }

      saveFormCache();
      
      // Close cart panel
      panel.classList.remove("open");
      
      // Open UPI Payment modal with student info
      openUPIPaymentModal({ name, rollNo, batch, phone });
    });
  }
}
