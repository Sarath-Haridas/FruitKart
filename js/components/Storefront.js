// FruitKart Storefront View Component
import { state } from "../state.js";

export function renderStorefront(container) {
  const fruits = state.fruits;
  const activeCategory = state.activeCategory;
  const query = state.searchQuery.toLowerCase().trim();

  // Filter fruits
  const filteredFruits = fruits.filter(fruit => {
    const matchesCategory = activeCategory === "All" || fruit.category === activeCategory;
    const matchesSearch = fruit.name.toLowerCase().includes(query) || 
                          fruit.desc.toLowerCase().includes(query) ||
                          fruit.source.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  // Unique categories
  const categories = ["All", ...new Set(fruits.map(f => f.category))];

  // Render Layout
  container.innerHTML = `
    <!-- Hero Banner -->
    <div class="store-hero">
      <div class="store-hero-text">
        <span class="store-hero-tag">Student-Run Initiative</span>
        <h2>Fresh Fruits, Sourced Direct, Delivered in Campus</h2>
        <p>FruitKart connects local farms and vendors directly with Great Lakes campus students. No WhatsApp group spam—just select, pay via UPI, and receive your basket.</p>
      </div>
      <div class="store-hero-bg-shapes">
        <svg width="200" height="200" viewBox="0 0 100 100" fill="var(--primary)">
          <circle cx="50" cy="50" r="40" style="opacity: 0.15" />
          <path d="M70,30 C75,40 60,60 50,55 C40,50 30,70 25,60 C20,50 35,40 45,45 C55,50 65,20 70,30 Z" style="opacity: 0.2" />
        </svg>
      </div>
    </div>

    <!-- Filters and Search Controls -->
    <div class="control-bar">
      <div class="search-box">
        <i data-lucide="search"></i>
        <input type="text" id="store-search" placeholder="Search delicious fruits..." value="${state.searchQuery}">
      </div>
      
      <div class="category-filters">
        ${categories.map(cat => `
          <button class="filter-btn ${activeCategory === cat ? 'active' : ''}" data-category="${cat}">
            ${cat}
          </button>
        `).join('')}
      </div>
    </div>

    <!-- Fruits Grid -->
    ${filteredFruits.length === 0 ? `
      <div class="loading-state">
        <i data-lucide="info" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem;"></i>
        <p>No fruits match your search. Try adjusting filters!</p>
      </div>
    ` : `
      <div class="fruit-grid">
        ${filteredFruits.map(fruit => {
          const isOutOfStock = fruit.stock <= 0;
          return `
            <div class="fruit-card ${isOutOfStock ? 'out-of-stock' : ''}" data-id="${fruit.id}">
              <div class="fruit-card-image-wrapper" style="background-color: var(--bg-card); display: flex; justify-content: center; align-items: center; overflow: hidden;">
                <img class="fruit-card-image" src="${fruit.img}" alt="${fruit.name}" 
                     onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'250\\' viewBox=\\'0 0 400 250\\'><rect width=\\'400\\' height=\\'250\\' fill=\\'%23f1f5f9\\'/><text x=\\'50%\\' y=\\'50%\\' font-family=\\'sans-serif\\' font-size=\\'24\\' fill=\\'%2394a3b8\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'>No Image</text></svg>'">
                <span class="fruit-tag">${fruit.category}</span>
                ${isOutOfStock ? `
                  <span class="fruit-source-badge" style="background-color: var(--accent);">Out of Stock</span>
                ` : `
                  <span class="fruit-source-badge">${fruit.stock} ${fruit.unit} left</span>
                `}
              </div>
              <div class="fruit-card-content">
                <div class="fruit-card-title-row">
                  <h3 class="fruit-card-title">${fruit.name}</h3>
                  <span class="fruit-card-price">₹${fruit.price}/${fruit.unit}</span>
                </div>
                <div class="fruit-card-origin">
                  <i data-lucide="map-pin"></i>
                  <span>${fruit.source.split(',')[0]}</span>
                </div>
                <p class="fruit-card-desc">${fruit.desc}</p>
                <div class="fruit-card-actions">
                  <button class="btn-secondary-action btn-view-details" data-id="${fruit.id}">
                    Details
                  </button>
                  <button class="btn-primary-action btn-add-cart" data-id="${fruit.id}" ${isOutOfStock ? 'disabled' : ''}>
                    <i data-lucide="shopping-cart"></i>
                    ${isOutOfStock ? 'Sold Out' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;

  // Initialize Lucide Icons safely
  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }

  // Setup Listeners
  setupStorefrontListeners(container);
}

function setupStorefrontListeners(container) {
  // Search Input
  const searchInput = container.querySelector("#store-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      // Debounce re-rendering or just render since local operations are instant
      state.saveState(); 
    });
  }

  // Category Buttons
  const filterButtons = container.querySelectorAll(".filter-btn");
  filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.activeCategory = btn.dataset.category;
      state.saveState();
    });
  });

  // Add to Cart
  const addCartButtons = container.querySelectorAll(".btn-add-cart");
  addCartButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const success = state.addToCart(id);
      if (success) {
        window.showToast("Success", "Added to your basket!", "success");
      } else {
        window.showToast("Stock Alert", "Cannot add more. Stock limit reached!", "error");
      }
    });
  });

  // View Details Modal
  const detailsButtons = container.querySelectorAll(".btn-view-details");
  detailsButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      openDetailsModal(id);
    });
  });
}

function openDetailsModal(id) {
  const fruit = state.fruits.find(f => f.id === id);
  if (!fruit) return;

  const modal = document.getElementById("detail-modal");
  const modalBody = document.getElementById("detail-modal-body");

  const isOutOfStock = fruit.stock <= 0;

  modalBody.innerHTML = `
    <div class="detail-layout">
      <div class="detail-img-container" style="background-color: var(--bg-card); display: flex; justify-content: center; align-items: center; overflow: hidden;">
        <img class="detail-img" src="${fruit.img}" alt="${fruit.name}" 
             onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'400\\' viewBox=\\'0 0 400 400\\'><rect width=\\'400\\' height=\\'400\\' fill=\\'%23f1f5f9\\'/><text x=\\'50%\\' y=\\'50%\\' font-family=\\'sans-serif\\' font-size=\\'36\\' fill=\\'%2394a3b8\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'>No Image</text></svg>'">
      </div>
      <div class="detail-info">
        <span class="detail-category">${fruit.category} Fruit</span>
        <h2 class="detail-title">${fruit.name}</h2>
        <div class="detail-price">₹${fruit.price} <span style="font-size: 1rem; color: var(--text-secondary); font-weight: 500;">per ${fruit.unit}</span></div>
        
        <div class="detail-meta-list">
          <div class="detail-meta-item">
            <i data-lucide="map-pin"></i>
            <span><strong>Source:</strong> ${fruit.source}</span>
          </div>
          <div class="detail-meta-item">
            <i data-lucide="shield-check"></i>
            <span><strong>Quality:</strong> Quality Checked, Fresh Produce</span>
          </div>
          <div class="detail-meta-item">
            <i data-lucide="layers"></i>
            <span><strong>Stock:</strong> ${isOutOfStock ? 'Out of Stock' : `${fruit.stock} ${fruit.unit} available`}</span>
          </div>
        </div>

        <p class="detail-desc">${fruit.desc}</p>
        
        <button class="btn-block-action primary modal-add-to-cart-btn" data-id="${fruit.id}" ${isOutOfStock ? 'disabled' : ''} style="margin-top: auto;">
          <i data-lucide="shopping-cart"></i>
          ${isOutOfStock ? 'Out of Stock' : 'Add Fruit to Basket'}
        </button>
      </div>
    </div>
  `;

  // Render Lucide Icons safely
  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }

  // Setup Add Cart inside Modal
  const modalAddBtn = modalBody.querySelector(".modal-add-to-cart-btn");
  if (modalAddBtn) {
    modalAddBtn.addEventListener("click", () => {
      const success = state.addToCart(fruit.id);
      if (success) {
        window.showToast("Success", "Added to your basket!", "success");
        modal.classList.remove("open");
      } else {
        window.showToast("Stock Alert", "Stock limit reached!", "error");
      }
    });
  }

  // Show Modal
  modal.classList.add("open");
}
