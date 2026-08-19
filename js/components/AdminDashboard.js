// FruitKart Admin Dashboard Component
import { state } from "../state.js";
import { renderStorefront } from "./Storefront.js";

let activeTab = "orders"; // "orders" or "inventory" or "settings"
let orderFilter = "all"; // "all" or "pending" or "paid" or "completed"
let orderSearch = "";
let editingFruitId = null; // null for add, fruitId for editing

export function renderAdminDashboard(container) {
  // Compute analytics summary
  const totalSales = state.orders
    .filter(o => o.status !== "pending")
    .reduce((sum, o) => sum + o.total, 0);
  const totalOrdersCount = state.orders.length;
  const pendingOrdersCount = state.orders.filter(o => o.status === "pending").length;

  container.innerHTML = `
    <div class="admin-layout">
      <!-- Dashboard Top Header / Info -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h2 style="font-family: var(--font-heading); font-size: 1.75rem; font-weight: 800; color: var(--text-primary);">
            FruitKart Operations Center
          </h2>
          <p style="font-size: 0.85rem; color: var(--text-secondary);">
            Manage orders, verify payments, track deliveries, and edit storefront fruit listings.
          </p>
        </div>
        <div style="background-color: var(--primary-light); color: var(--primary); padding: 0.5rem 1rem; border-radius: var(--radius-sm); font-size: 0.8rem; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.2)">
          POC UPI: ${state.settings.upiId}
        </div>
      </div>

      <!-- Summary Stat Cards -->
      <div class="admin-summary-cards">
        <div class="summary-card">
          <div class="summary-card-icon sales"><i data-lucide="indian-rupee"></i></div>
          <div class="summary-card-details">
            <span class="card-label">Total Verified Sales</span>
            <span class="card-value">₹${totalSales}</span>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-card-icon orders"><i data-lucide="clipboard-list"></i></div>
          <div class="summary-card-details">
            <span class="card-label">Total Orders</span>
            <span class="card-value">${totalOrdersCount}</span>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-card-icon pending"><i data-lucide="clock"></i></div>
          <div class="summary-card-details">
            <span class="card-label">Unverified Payments</span>
            <span class="card-value" style="color: var(--accent); font-weight: 800;">${pendingOrdersCount}</span>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="admin-tabs">
        <button class="admin-tab ${activeTab === 'orders' ? 'active' : ''}" data-tab="orders">
          <i data-lucide="shopping-bag" style="width: 16px; height: 16px; display: inline; vertical-align: text-bottom; margin-right: 0.25rem;"></i> Orders Management
        </button>
        <button class="admin-tab ${activeTab === 'inventory' ? 'active' : ''}" data-tab="inventory">
          <i data-lucide="package" style="width: 16px; height: 16px; display: inline; vertical-align: text-bottom; margin-right: 0.25rem;"></i> Storefront Inventory
        </button>
        <button class="admin-tab ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings">
          <i data-lucide="settings" style="width: 16px; height: 16px; display: inline; vertical-align: text-bottom; margin-right: 0.25rem;"></i> Settings
        </button>
      </div>

      <!-- Tab Content Area -->
      <div id="admin-tab-content">
        ${renderActiveTabContent()}
      </div>
    </div>
  `;

  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }
  setupDashboardListeners(container);
}

function renderActiveTabContent() {
  if (activeTab === "orders") {
    // Orders Filtering & Search
    const search = orderSearch.toLowerCase().trim();
    const filteredOrders = state.orders.filter(order => {
      const matchesFilter = orderFilter === "all" || order.status === orderFilter;
      const matchesSearch = 
        order.id.toLowerCase().includes(search) ||
        order.name.toLowerCase().includes(search) ||
        order.batch.toLowerCase().includes(search) ||
        order.utr.toLowerCase().includes(search) ||
        order.items.some(item => item.name.toLowerCase().includes(search));
      
      return matchesFilter && matchesSearch;
    });

    const today = new Date().toDateString();
    const autoConfirmedToday = state.orders.filter(o => new Date(o.date).toDateString() === today && o.paymentGateway && o.paymentGateway.includes('Auto-Confirmed'));
    const todayTotal = autoConfirmedToday.reduce((sum, o) => sum + o.total, 0).toFixed(2);
    const todayCount = autoConfirmedToday.length;

    return `
      <!-- Filters and CSV Exporter -->
      <div class="admin-controls" style="margin-bottom: 1.25rem;">
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; flex: 1;">
          <div class="search-box" style="max-width: 250px;">
            <i data-lucide="search"></i>
            <input type="text" id="order-search-input" placeholder="Search orders..." value="${orderSearch}">
          </div>
          
          <select id="order-status-filter" class="form-select" style="max-width: 160px; padding: 0.5rem 0.75rem;">
            <option value="all" ${orderFilter === 'all' ? 'selected' : ''}>All Orders</option>
            <option value="pending" ${orderFilter === 'pending' ? 'selected' : ''}>Pending Verification</option>
            <option value="paid" ${orderFilter === 'paid' ? 'selected' : ''}>Paid (Pending Delivery)</option>
            <option value="completed" ${orderFilter === 'completed' ? 'selected' : ''}>Delivered / Completed</option>
          </select>
        </div>

        <button id="btn-export-csv" class="btn-export">
          <i data-lucide="download"></i> Export to CSV (Vendor List)
        </button>
      </div>

      <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1px solid #bbf7d0; border-radius: var(--radius-lg); padding: 1.25rem; margin-bottom: 1.25rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div>
            <div style="font-weight: 700; font-size: 0.9rem; color: #166534; margin-bottom: 0.25rem;">📊 Daily Reconciliation</div>
            <div style="font-size: 0.8rem; color: #15803d;">Today's auto-confirmed total: <strong>₹${todayTotal}</strong> across <strong>${todayCount}</strong> orders</div>
            <div style="font-size: 0.75rem; color: #16a34a; margin-top: 0.15rem;">Check your GPay/PhonePe: received total should match ₹${todayTotal}</div>
          </div>
          <div style="display: flex; gap: 0.5rem;">
            <button id="btn-reconcile-match" class="btn-table-action confirm" style="padding: 0.5rem 1rem;">✓ Totals Match</button>
            <button id="btn-reconcile-mismatch" class="btn-table-action delete" style="padding: 0.5rem 1rem; color: var(--accent); border-color: rgba(239, 68, 68, 0.15);">✗ Mismatch</button>
          </div>
        </div>
      </div>

      <!-- Orders Table -->
      <div class="table-card">
        ${filteredOrders.length === 0 ? `
          <div style="text-align: center; padding: 4rem 1rem; color: var(--text-secondary);">
            <i data-lucide="info" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem;"></i>
            <p>No orders found matching the filter or search query.</p>
          </div>
        ` : `
          <div class="table-wrapper">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Student Info</th>
                  <th>Fruits Ordered</th>
                  <th>Total</th>
                  <th>Order Ref / Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredOrders.map(order => {
                  const formattedDate = new Date(order.date).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  return `
                    <tr data-id="${order.id}">
                      <td style="font-weight: 700;">
                        ${order.id}
                        <div style="font-size: 0.7rem; color: var(--text-muted); font-weight: normal; margin-top: 0.25rem;">
                          ${formattedDate}
                        </div>
                      </td>
                      <td>
                        <div class="student-info-cell">
                          <span class="student-name">${order.name}</span>
                          <span class="student-meta">${order.batch} | Roll: ${order.rollNo}</span>
                          <span class="student-meta" style="color: var(--primary); font-weight: 500;">Ph: ${order.phone}</span>
                        </div>
                      </td>
                      <td>
                        <div style="font-size: 0.8rem; line-height: 1.4;">
                          ${order.items.map(item => `
                            <div>• ${item.name} (${item.quantity} ${item.unit})</div>
                          `).join('')}
                        </div>
                      </td>
                      <td style="font-weight: 700; font-size: 0.95rem;">₹${order.total}</td>
                      <td>
                        <div style="font-family: monospace; font-size: 0.8rem; background-color: var(--bg-app); padding: 0.25rem 0.5rem; border-radius: var(--radius-sm); display: inline-block;">
                          ${order.utr}
                        </div>
                        ${order.uniqueAmount ? `<div style="font-size: 0.7rem; color: var(--primary); font-weight: 600; margin-top: 0.2rem;">₹${order.uniqueAmount.toFixed(2)}</div>` : ''}
                      </td>
                      <td>
                        <span class="status-badge ${order.status}">
                          ${order.status === 'paid' && order.paymentGateway && order.paymentGateway.includes('Auto-Confirmed')
                            ? '✓ Auto-Confirmed'
                            : (order.status === 'paid' && order.paymentGateway && order.paymentGateway.includes('Gateway')
                              ? '⚡ Auto-Verified (Gateway)'
                              : (order.status === 'pending' ? 'Pending Verify' : (order.status === 'completed' ? 'Delivered' : 'Paid')))}
                        </span>
                      </td>
                      <td>
                        <div class="order-actions">
                          ${order.status === 'pending' ? `
                            <button class="btn-table-action confirm btn-verify-order" data-id="${order.id}">
                              Verify Payment
                            </button>
                          ` : ''}
                          ${order.status === 'paid' ? `
                            <button class="btn-table-action complete btn-deliver-order" data-id="${order.id}">
                              Mark Delivered
                            </button>
                          ` : ''}
                          <button class="btn-table-action delete btn-delete-order" data-id="${order.id}" style="color: var(--accent); border-color: rgba(239, 68, 68, 0.15)">
                            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  if (activeTab === "inventory") {
    const fruits = state.fruits;
    const editingFruit = editingFruitId ? fruits.find(f => f.id === editingFruitId) : null;

    return `
      <div style="display: grid; grid-template-columns: 1fr; gap: 2rem; align-items: start;">
        <!-- Inventory Form (Add / Edit) -->
        <div style="background-color: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color); padding: 1.5rem; box-shadow: var(--shadow-sm);">
          <h3 style="font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700; margin-bottom: 1.25rem; color: var(--text-primary);">
            ${editingFruit ? `<i data-lucide="edit"></i> Edit Fruit: ${editingFruit.name}` : '<i data-lucide="plus-circle"></i> Add New Fruit to Catalog'}
          </h3>
          <form id="fruit-inventory-form">
            ${editingFruit ? `<input type="hidden" id="fruit-id" value="${editingFruit.id}">` : ''}
            <div class="split-form-row">
              <div class="form-group">
                <label for="fruit-name">Fruit Name</label>
                <input type="text" id="fruit-name" class="form-input" placeholder="e.g. Alphonso Mangoes" value="${editingFruit ? editingFruit.name : ''}" required>
              </div>
              <div class="form-group">
                <label for="fruit-category">Category</label>
                <select id="fruit-category" class="form-select" required>
                  <option value="Organic" ${editingFruit && editingFruit.category === 'Organic' ? 'selected' : ''}>Organic</option>
                  <option value="Local" ${editingFruit && editingFruit.category === 'Local' ? 'selected' : ''}>Local Farm</option>
                  <option value="Premium" ${editingFruit && editingFruit.category === 'Premium' ? 'selected' : ''}>Premium Import</option>
                  <option value="Exotic" ${editingFruit && editingFruit.category === 'Exotic' ? 'selected' : ''}>Exotic</option>
                </select>
              </div>
            </div>

            <div class="split-form-row">
              <div class="form-group">
                <label for="fruit-price">Price (₹)</label>
                <input type="number" id="fruit-price" class="form-input" placeholder="Price in Rs." min="1" value="${editingFruit ? editingFruit.price : ''}" required>
              </div>
              <div class="form-group">
                <label for="fruit-unit">Pricing Unit</label>
                <select id="fruit-unit" class="form-select" required>
                  <option value="kg" ${editingFruit && editingFruit.unit === 'kg' ? 'selected' : ''}>per kg</option>
                  <option value="dozen" ${editingFruit && editingFruit.unit === 'dozen' ? 'selected' : ''}>per dozen</option>
                  <option value="unit" ${editingFruit && editingFruit.unit === 'unit' ? 'selected' : ''}>per unit / piece</option>
                  <option value="box" ${editingFruit && editingFruit.unit === 'box' ? 'selected' : ''}>per box</option>
                </select>
              </div>
            </div>

            <div class="split-form-row">
              <div class="form-group">
                <label for="fruit-stock">Initial Stock</label>
                <input type="number" id="fruit-stock" class="form-input" placeholder="Available units" min="0" value="${editingFruit ? editingFruit.stock : ''}" required>
              </div>
              <div class="form-group">
                <label for="fruit-img">Image URL (Optional)</label>
                <input type="url" id="fruit-img" class="form-input" placeholder="https://..." value="${editingFruit ? editingFruit.img : ''}">
              </div>
            </div>

            <div class="form-group">
              <label for="fruit-source">Source Information</label>
              <input type="text" id="fruit-source" class="form-input" placeholder="e.g. Sourced from organic farms in Salem" value="${editingFruit ? editingFruit.source : ''}" required>
            </div>

            <div class="form-group">
              <label for="fruit-desc">Short Description</label>
              <textarea id="fruit-desc" class="form-textarea" rows="2" placeholder="Describe the fruit taste, quality and packaging..." required>${editingFruit ? editingFruit.desc : ''}</textarea>
            </div>

            <div style="display: flex; gap: 0.5rem; margin-top: 1.5rem; justify-content: flex-end;">
              ${editingFruit ? `
                <button type="button" id="btn-cancel-edit" class="btn-secondary-action" style="max-width: 120px;">Cancel</button>
              ` : ''}
              <button type="submit" class="btn-block-action primary" style="max-width: 200px;">
                <i data-lucide="check-square"></i> ${editingFruit ? 'Save Changes' : 'Add to Storefront'}
              </button>
            </div>
          </form>
        </div>

        <!-- Inventory List Details -->
        <div>
          <h3 style="font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700; margin-bottom: 1rem; color: var(--text-primary);">
            Current Store Catalog
          </h3>
          <div class="inventory-list">
            ${fruits.map(fruit => {
              const isOutOfStock = fruit.stock === 0;
              return `
                <div class="inventory-item" data-id="${fruit.id}">
                  <img class="inventory-item-img" src="${fruit.img}" alt="${fruit.name}" onerror="this.src='https://images.unsplash.com/photo-1610832958506-ee563361316f?auto=format&fit=crop&q=80&w=400'">
                  <div class="inventory-item-details">
                    <div class="inventory-item-name">
                      ${fruit.name} 
                      <span class="status-badge ${fruit.category.toLowerCase()}" style="font-size:0.6rem; padding:0.15rem 0.35rem; margin-left:0.25rem; border: 1px solid var(--border-color)">
                        ${fruit.category}
                      </span>
                    </div>
                    <div class="inventory-item-meta">
                      Price: <strong>₹${fruit.price}/${fruit.unit}</strong> | 
                      Stock: <span style="font-weight: 700; color: ${isOutOfStock ? 'var(--accent)' : 'var(--primary)'}">${fruit.stock} ${fruit.unit}</span>
                    </div>
                    <div class="inventory-item-meta" style="font-size:0.75rem; color: var(--text-muted); margin-top:0.25rem;">
                      ${fruit.source}
                    </div>
                  </div>
                  
                  <div class="inventory-actions">
                    <button class="btn-table-action btn-edit-fruit" data-id="${fruit.id}"><i data-lucide="pencil"></i> Edit</button>
                    <button class="btn-table-action btn-delete-fruit" data-id="${fruit.id}" style="color:var(--accent)"><i data-lucide="trash-2"></i></button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  if (activeTab === "settings") {
    return `
      <div style="background-color: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color); padding: 2rem; box-shadow: var(--shadow-sm); max-width: 550px;">
        <h3 style="font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700; margin-bottom: 1.25rem; color: var(--text-primary);">
          FruitKart Operations Configuration
        </h3>
        
        <form id="ops-settings-form">
          <div class="form-group">
            <label for="settings-upi">POC UPI ID (Destination for payments)</label>
            <input type="text" id="settings-upi" class="form-input" value="${state.settings.upiId}" required placeholder="e.g. name@upi">
            <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">
              Critical: Verify that this UPI address is active. All dynamic payment URLs and QR codes generate using this ID.
            </p>
          </div>
          
          <div class="form-group">
            <label for="settings-name">POC Display Name (Receiver Name)</label>
            <input type="text" id="settings-name" class="form-input" value="${state.settings.pocName}" required placeholder="e.g. Operations Coordinator Name">
          </div>
          
          <div class="form-group">
            <label for="settings-college">Initiative Campus / College</label>
            <input type="text" id="settings-college" class="form-input" value="${state.settings.collegeName}" required>
          </div>

          <div class="form-group" style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px dashed var(--border-color);">
            <label for="settings-razorpay-key">Razorpay Key ID</label>
            <input type="text" id="settings-razorpay-key" class="form-input" value="${state.settings.razorpayKeyId || ''}" placeholder="e.g. rzp_test_xxxx or rzp_live_xxxx">
            <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">
              Get this from <strong>Razorpay Dashboard → Settings → API Keys</strong>. Use <code>rzp_test_</code> keys for testing, <code>rzp_live_</code> for real payments.
            </p>
          </div>

          <div style="margin-top: 1rem;">
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: var(--radius-md); padding: 1rem;">
              <div style="font-weight: 700; font-size: 0.85rem; color: #166534; margin-bottom: 0.35rem;">💡 Payment System: Razorpay + UPI Direct Fallback</div>
              <p style="font-size: 0.8rem; color: #15803d; line-height: 1.5; margin: 0;">
                Primary: Students pay via Razorpay (auto-verified). Fallback: UPI Direct with unique paise amounts for daily reconciliation. All transactions visible in your Razorpay Dashboard.
              </p>
            </div>
          </div>

          <button type="submit" class="btn-block-action primary" style="margin-top: 1.5rem;">
            <i data-lucide="save"></i> Save Settings
          </button>
        </form>
      </div>
    `;
  }
}

function setupDashboardListeners(container) {
  // Tabs switcher
  container.querySelectorAll(".admin-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      activeTab = tab.dataset.tab;
      editingFruitId = null; // reset edit
      state.saveState();
    });
  });

  // --- Orders Tab Listeners ---
  if (activeTab === "orders") {
    // Search
    const searchInput = container.querySelector("#order-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        orderSearch = e.target.value;
        state.saveState();
      });
    }

    // Filter status selector
    const filterSelect = container.querySelector("#order-status-filter");
    if (filterSelect) {
      filterSelect.addEventListener("change", (e) => {
        orderFilter = e.target.value;
        state.saveState();
      });
    }

    // Verify payment action
    container.querySelectorAll(".btn-verify-order").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        state.updateOrderStatus(id, "paid");
        window.showToast("Payment Verified", `Order ${id} marked as Paid. Ready for delivery.`, "success");
      });
    });

    // Deliver order action
    container.querySelectorAll(".btn-deliver-order").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        state.updateOrderStatus(id, "completed");
        window.showToast("Order Delivered", `Order ${id} marked as Delivered / Completed.`, "success");
      });
    });

    // Delete order
    container.querySelectorAll(".btn-delete-order").forEach(btn => {
      btn.addEventListener("click", () => {
        if (confirm("Are you sure you want to cancel/delete this order?")) {
          const id = btn.dataset.id;
          state.deleteOrder(id);
          window.showToast("Order Cancelled", `Order ${id} has been deleted.`, "success");
        }
      });
    });

    // Export CSV (Critical Operations tool!)
    const exportBtn = container.querySelector("#btn-export-csv");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        exportOrdersToCSV();
      });
    }

    const reconcileMatchBtn = container.querySelector('#btn-reconcile-match');
    if (reconcileMatchBtn) {
      reconcileMatchBtn.addEventListener('click', () => {
        window.showToast('Reconciliation Complete', 'All payments verified. Great job! 🎉', 'success');
      });
    }

    const reconcileMismatchBtn = container.querySelector('#btn-reconcile-mismatch');
    if (reconcileMismatchBtn) {
      reconcileMismatchBtn.addEventListener('click', () => {
        // Filter to pending status for mismatch investigation
        orderFilter = 'paid';
        state.saveState();
        window.showToast('Investigating', 'Showing all paid orders. Compare unique amounts (₹XX.XX) with your UPI history to find the mismatch.', 'error');
      });
    }
  }

  // --- Inventory Tab Listeners ---
  if (activeTab === "inventory") {
    const form = container.querySelector("#fruit-inventory-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const idInput = document.getElementById("fruit-id");
        const name = document.getElementById("fruit-name").value.trim();
        const category = document.getElementById("fruit-category").value;
        const price = parseFloat(document.getElementById("fruit-price").value);
        const unit = document.getElementById("fruit-unit").value;
        const stock = parseInt(document.getElementById("fruit-stock").value);
        const img = document.getElementById("fruit-img").value.trim() || 
                    "https://images.unsplash.com/photo-1610832958506-ee563361316f?auto=format&fit=crop&q=80&w=400";
        const source = document.getElementById("fruit-source").value.trim();
        const desc = document.getElementById("fruit-desc").value.trim();

        const fruitData = { name, category, price, unit, stock, img, source, desc };
        if (idInput) {
          fruitData.id = idInput.value;
        }

        state.saveFruit(fruitData);
        window.showToast("Inventory Saved", `${name} has been updated in catalog.`, "success");
        
        editingFruitId = null; // reset form
        state.saveState();
      });
    }

    // Cancel edit
    const cancelEditBtn = container.querySelector("#btn-cancel-edit");
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", () => {
        editingFruitId = null;
        state.saveState();
      });
    }

    // Edit button click
    container.querySelectorAll(".btn-edit-fruit").forEach(btn => {
      btn.addEventListener("click", () => {
        editingFruitId = btn.dataset.id;
        state.saveState();
      });
    });

    // Delete button click
    container.querySelectorAll(".btn-delete-fruit").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const fruit = state.fruits.find(f => f.id === id);
        if (confirm(`Are you sure you want to delete ${fruit ? fruit.name : 'this item'} from catalog?`)) {
          state.deleteFruit(id);
          window.showToast("Item Deleted", "Fruit removed from catalog.", "success");
        }
      });
    });
  }

  // --- Settings Tab Listeners ---
  if (activeTab === "settings") {
    const settingsForm = container.querySelector("#ops-settings-form");
    if (settingsForm) {
      settingsForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const upiId = document.getElementById("settings-upi").value.trim();
        const pocName = document.getElementById("settings-name").value.trim();
        const collegeName = document.getElementById("settings-college").value.trim();
        const razorpayKeyId = document.getElementById("settings-razorpay-key").value.trim();

        state.updateSettings({ upiId, pocName, collegeName, razorpayKeyId });
        window.showToast("Settings Updated", "Operations settings saved successfully.", "success");
      });
    }
  }
}

// CSV Export Generator
function exportOrdersToCSV() {
  const orders = state.orders;
  if (orders.length === 0) {
    window.showToast("No Orders", "There are no orders to export.", "error");
    return;
  }

  // Define headers
  let csvContent = "Order ID,Student Name,Batch,Roll Number,Phone,Date,Fruit Items,Total Amount (INR),UPI UTR Ref,Status\n";

  orders.forEach(order => {
    // Flatten items for single CSV cell
    const itemsDescription = order.items.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(" | ");
    
    // Clean string fields from commas
    const cleanName = order.name.replace(/,/g, " ");
    const cleanBatch = order.batch.replace(/,/g, " ");
    const cleanRoll = order.rollNo.replace(/,/g, " ");
    const cleanPhone = order.phone.replace(/,/g, " ");
    const cleanItems = itemsDescription.replace(/,/g, " ");
    const formattedDate = new Date(order.date).toLocaleString().replace(/,/g, " ");
    
    csvContent += `"${order.id}","${cleanName}","${cleanBatch}","${cleanRoll}","${cleanPhone}","${formattedDate}","${cleanItems}",${order.total},"${order.utr}","${order.status}"\n`;
  });

  // Create downloadable file link
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute("href", url);
  link.setAttribute("download", `FruitKart_Orders_${dateStr}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  window.showToast("Export Completed", "CSV File downloaded. Open in Excel.", "success");
}
