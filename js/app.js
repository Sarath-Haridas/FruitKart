// FruitKart Application Entry Orchestrator
window.addEventListener("error", (e) => {
  const mainContent = document.getElementById("main-content");
  if (mainContent) {
    mainContent.innerHTML = `
      <div style="padding: 2rem; background-color: #fef2f2; border: 1px solid #fee2e2; border-radius: 8px; color: #991b1b; max-width: 500px; margin: 2rem auto; font-family: sans-serif; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
        <h3 style="margin-top: 0; font-size: 1.15rem; font-weight: 700;">Application Error</h3>
        <p style="font-size: 0.9rem; margin: 0.5rem 0 1rem 0;">FruitKart failed to initialize. Please check the browser console for details.</p>
        <code style="display: block; font-family: monospace; font-size: 0.8rem; background-color: #fff; padding: 0.75rem; border-radius: 4px; border: 1px solid #fecaca; overflow-x: auto; white-space: pre-wrap; word-break: break-all;">
          ${e.message}<br>at ${e.filename}:${e.lineno}:${e.colno}
        </code>
        <button onclick="localStorage.clear(); sessionStorage.clear(); location.reload();" style="margin-top: 1rem; padding: 0.5rem 1rem; background-color: #991b1b; color: white; border: none; border-radius: 4px; font-weight: 600; cursor: pointer;">
          Reset App Data & Reload
        </button>
      </div>
    `;
  }
});

import { state } from "./state.js";
import { renderStorefront } from "./components/Storefront.js";
import { renderCart } from "./components/Cart.js";
import { renderAdminDashboard } from "./components/AdminDashboard.js";

// --- Global Toast Notification Helper ---
window.showToast = function(title, message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  
  const iconName = type === "success" ? "check-circle" : "alert-circle";
  
  toast.innerHTML = `
    <div class="toast-icon">
      <i data-lucide="${iconName}"></i>
    </div>
    <div class="toast-content">
      <h4>${title}</h4>
      <p>${message}</p>
    </div>
  `;

  container.appendChild(toast);
  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }

  // Fade out and remove
  setTimeout(() => {
    toast.style.animation = "fadeOut 0.4s forwards";
    setTimeout(() => {
      if (toast.parentNode === container) {
        container.removeChild(toast);
      }
    }, 400);
  }, 3500);
};

// --- View Router & Coordinator ---
function updateView() {
  const mainContent = document.getElementById("main-content");
  if (!mainContent) return;

  const btnStore = document.getElementById("btn-store");
  const btnAdmin = document.getElementById("btn-admin");
  
  const isAdminAuth = sessionStorage.getItem("fk_admin_auth") === "true";

  // Control visibility of top-nav admin button
  if (btnAdmin) {
    btnAdmin.style.display = isAdminAuth ? "flex" : "none";
  }

  // Routing Guard: Redirect to storefront if accessing admin unauthenticated
  if (state.currentView === "admin" && !isAdminAuth) {
    state.currentView = "store";
    window.showToast("Access Denied", "Please authenticate at the footer first.", "error");
  }

  // Sync Nav Class
  if (state.currentView === "store") {
    btnStore.classList.add("active");
    if (btnAdmin) btnAdmin.classList.remove("active");
    renderStorefront(mainContent);
  } else if (state.currentView === "admin") {
    btnStore.classList.remove("active");
    if (btnAdmin) btnAdmin.classList.add("active");
    renderAdminDashboard(mainContent);
  }

  // Update Header Cart Badge
  const badge = document.getElementById("cart-badge-count");
  if (badge) {
    badge.innerText = state.getCartItemsCount();
  }
}

// --- Cart Slide-over Panel Handlers ---
function setupCartPanel() {
  const cartTrigger = document.getElementById("btn-cart-trigger");
  const cartClose = document.getElementById("btn-cart-close");
  const cartBackdrop = document.getElementById("cart-backdrop");
  const cartPanel = document.getElementById("cart-panel");

  const openCart = () => {
    cartPanel.classList.add("open");
    document.body.classList.add("body-modal-open");
    renderCart();
  };

  const closeCart = () => {
    cartPanel.classList.remove("open");
    document.body.classList.remove("body-modal-open");
  };

  if (cartTrigger) cartTrigger.addEventListener("click", openCart);
  if (cartClose) cartClose.addEventListener("click", closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener("click", closeCart);
}

// --- Generic Modal Backdrop Closers ---
function setupModalClosers() {
  // Detail Modal
  const detailModal = document.getElementById("detail-modal");
  const btnDetailClose = document.getElementById("btn-detail-close");
  const detailBackdrop = document.getElementById("detail-backdrop");

  const closeDetail = () => {
    detailModal.classList.remove("open");
    document.body.classList.remove("body-modal-open");
  };
  if (btnDetailClose) btnDetailClose.addEventListener("click", closeDetail);
  if (detailBackdrop) detailBackdrop.addEventListener("click", closeDetail);

  // Payment Modal
  const paymentModal = document.getElementById("payment-modal");
  const btnPaymentClose = document.getElementById("btn-payment-close");
  const paymentBackdrop = document.getElementById("payment-backdrop");

  const closePayment = () => {
    if (confirm("Are you sure you want to cancel payment? Your cart will remain saved.")) {
      paymentModal.classList.remove("open");
      document.body.classList.remove("body-modal-open");
    }
  };
  if (btnPaymentClose) btnPaymentClose.addEventListener("click", closePayment);
  if (paymentBackdrop) paymentBackdrop.addEventListener("click", closePayment);
}

// --- POC Admin Authentication Controls ---
function setupAdminAuth() {
  const portalLink = document.getElementById("btn-admin-portal");
  const passcodeModal = document.getElementById("passcode-modal");
  const passcodeClose = document.getElementById("btn-passcode-close");
  const passcodeBackdrop = document.getElementById("passcode-backdrop");
  const passcodeForm = document.getElementById("passcode-form");
  const passcodeInput = document.getElementById("passcode-input");

  const openPortal = () => {
    const isAdminAuth = sessionStorage.getItem("fk_admin_auth") === "true";
    if (isAdminAuth) {
      state.currentView = "admin";
      state.saveState();
    } else {
      passcodeInput.value = "";
      passcodeModal.classList.add("open");
      passcodeInput.focus();
    }
  };

  const closePortalModal = () => {
    passcodeModal.classList.remove("open");
  };

  if (portalLink) portalLink.addEventListener("click", openPortal);
  if (passcodeClose) passcodeClose.addEventListener("click", closePortalModal);
  if (passcodeBackdrop) passcodeBackdrop.addEventListener("click", closePortalModal);

  if (passcodeForm) {
    passcodeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const pin = passcodeInput.value;
      
      // Access Code validation: "glimfruit"
      if (pin === "glimfruit") {
        sessionStorage.setItem("fk_admin_auth", "true");
        closePortalModal();
        window.showToast("Authenticated", "Welcome to operations dashboard.", "success");
        state.currentView = "admin";
        state.saveState();
      } else {
        window.showToast("Access Denied", "Incorrect passcode. Please try again.", "error");
        passcodeInput.value = "";
        passcodeInput.focus();
      }
    });
  }
}

// --- App Initialization Boot ---
document.addEventListener("DOMContentLoaded", () => {
  // Setup standard controls
  setupCartPanel();
  setupModalClosers();
  setupAdminAuth();

  // Navigation Links
  const navLinks = document.querySelectorAll(".main-nav button");
  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      const view = link.dataset.view;
      state.currentView = view;
      state.saveState(); // Trigger reactive render
    });
  });

  // Watch State Changes reactively
  window.addEventListener("fk-state-change", () => {
    updateView();
    // If cart is open, update it
    const cartPanel = document.getElementById("fk-cart-panel") || document.getElementById("cart-panel");
    if (cartPanel && cartPanel.classList.contains("open")) {
      renderCart();
    }
  });

  // First View Render
  updateView();
  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }
});
