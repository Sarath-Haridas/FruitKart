// FruitKart Application State Management (LocalStorage Engine)

const INITIAL_FRUITS = [
  {
    id: "f-1",
    name: "Alphonso Mangoes",
    category: "Organic",
    price: 180,
    unit: "kg",
    stock: 25,
    source: "Sourced directly from organic orchards in Salem, Tamil Nadu.",
    desc: "Premium Alphonso mangoes, naturally ripened and sweet. Rich in taste and texture.",
    img: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "f-2",
    name: "Robusta Bananas",
    category: "Local",
    price: 60,
    unit: "dozen",
    stock: 50,
    source: "Freshly cut from a local farm near Chengalpattu, chemical-free.",
    desc: "Pesticide-free local bananas, excellent source of energy, fiber, and potassium.",
    img: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "f-3",
    name: "Royal Gala Apples",
    category: "Premium",
    price: 240,
    unit: "kg",
    stock: 15,
    source: "Imported fresh from Kashmir cold storage, crisp and sweet.",
    desc: "Sweet, crisp apples with a thin skin and delightful crunch. Rich in antioxidants.",
    img: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "f-4",
    name: "Red Lady Papaya",
    category: "Organic",
    price: 80,
    unit: "unit",
    stock: 10,
    source: "Grown organically at GLIM campus vicinity agricultural plots.",
    desc: "Sweet, red-orange pulped papaya. Sliced fresh, high in vitamin C and digestive enzymes.",
    img: "https://images.unsplash.com/photo-1628102476695-8d4b389e5a4d?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "f-5",
    name: "Nagpur Oranges",
    category: "Organic",
    price: 120,
    unit: "kg",
    stock: 0, // Out of stock example
    source: "Oranges sourced directly from grower cooperatives in Nagpur.",
    desc: "Juicy, sweet and tangy Nagpur oranges. Packed with vitamin C and refreshing juice.",
    img: "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?auto=format&fit=crop&q=80&w=400"
  }
];

const INITIAL_SETTINGS = {
  upiId: "sarathhrds@okaxis",
  pocName: "Sarath (Operations)",
  collegeName: "Great Lakes Institute of Management, Chennai",
  razorpayKeyId: "rzp_test_TRja1tfhqmOvNn"
};

// State Object Loader
class AppState {
  constructor() {
    this.loadState();
  }

  loadState() {
    this.fruits = JSON.parse(localStorage.getItem("fk_fruits")) || INITIAL_FRUITS;
    this.cart = JSON.parse(localStorage.getItem("fk_cart")) || [];
    this.orders = JSON.parse(localStorage.getItem("fk_orders")) || [];
    this.settings = JSON.parse(localStorage.getItem("fk_settings")) || { ...INITIAL_SETTINGS };
    this.currentView = "store"; // default view
    this.activeCategory = "All"; // storefront filter
    this.searchQuery = "";
  }

  saveState() {
    localStorage.setItem("fk_fruits", JSON.stringify(this.fruits));
    localStorage.setItem("fk_cart", JSON.stringify(this.cart));
    localStorage.setItem("fk_orders", JSON.stringify(this.orders));
    localStorage.setItem("fk_settings", JSON.stringify(this.settings));
    
    // Dispatch event so UI components can re-render reactively
    window.dispatchEvent(new CustomEvent("fk-state-change"));
  }

  // --- Cart Actions ---
  addToCart(fruitId) {
    const fruit = this.fruits.find(f => f.id === fruitId);
    if (!fruit || fruit.stock <= 0) return false;

    const existingCartItem = this.cart.find(item => item.fruitId === fruitId);
    if (existingCartItem) {
      if (existingCartItem.quantity < fruit.stock) {
        existingCartItem.quantity++;
      } else {
        return false; // Limit reached
      }
    } else {
      this.cart.push({ fruitId, quantity: 1 });
    }
    this.saveState();
    return true;
  }

  updateCartQuantity(fruitId, quantity) {
    const fruit = this.fruits.find(f => f.id === fruitId);
    if (!fruit) return;

    const cartItem = this.cart.find(item => item.fruitId === fruitId);
    if (cartItem) {
      if (quantity <= 0) {
        this.removeFromCart(fruitId);
      } else {
        cartItem.quantity = Math.min(quantity, fruit.stock);
        this.saveState();
      }
    }
  }

  removeFromCart(fruitId) {
    this.cart = this.cart.filter(item => item.fruitId !== fruitId);
    this.saveState();
  }

  clearCart() {
    this.cart = [];
    this.saveState();
  }

  getCartTotal() {
    return this.cart.reduce((total, item) => {
      const fruit = this.fruits.find(f => f.id === item.fruitId);
      return total + (fruit ? fruit.price * item.quantity : 0);
    }, 0);
  }

  getCartItemsCount() {
    return this.cart.reduce((count, item) => count + item.quantity, 0);
  }

  getCartDetails() {
    return this.cart.map(item => {
      const fruit = this.fruits.find(f => f.id === item.fruitId);
      return {
        ...item,
        fruit,
        itemTotal: fruit ? fruit.price * item.quantity : 0
      };
    });
  }

  // --- Order Actions ---
  createOrder(studentInfo, utrOrPaymentId, initialStatus = "pending", paymentGateway = "Manual UTR", uniqueAmount = null) {
    if (this.cart.length === 0) return null;

    const orderItems = this.getCartDetails().map(item => ({
      fruitId: item.fruitId,
      name: item.fruit.name,
      price: item.fruit.price,
      unit: item.fruit.unit,
      quantity: item.quantity,
      itemTotal: item.itemTotal
    }));

    const orderId = "FK-" + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      id: orderId,
      name: studentInfo.name,
      rollNo: studentInfo.rollNo,
      batch: studentInfo.batch,
      phone: studentInfo.phone,
      items: orderItems,
      total: uniqueAmount || this.getCartTotal(),
      uniqueAmount: uniqueAmount || null,
      upiId: this.settings.upiId,
      utr: utrOrPaymentId,
      paymentId: utrOrPaymentId,
      paymentGateway: paymentGateway,
      status: initialStatus, // 'pending', 'paid', or 'delivered'
      date: new Date().toISOString()
    };

    // Deduct stock
    orderItems.forEach(item => {
      const fruit = this.fruits.find(f => f.id === item.fruitId);
      if (fruit) {
        fruit.stock = Math.max(0, fruit.stock - item.quantity);
      }
    });

    this.orders.unshift(newOrder); // Add to beginning
    this.clearCart();
    this.saveState();
    return newOrder;
  }

  updateOrderStatus(orderId, status) {
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      order.status = status;
      this.saveState();
      return true;
    }
    return false;
  }

  deleteOrder(orderId) {
    this.orders = this.orders.filter(o => o.id !== orderId);
    this.saveState();
  }

  // --- Inventory Manager Actions ---
  saveFruit(fruitData) {
    if (fruitData.id) {
      // Edit existing
      const index = this.fruits.findIndex(f => f.id === fruitData.id);
      if (index !== -1) {
        this.fruits[index] = { ...this.fruits[index], ...fruitData };
      }
    } else {
      // Add new
      const newFruit = {
        ...fruitData,
        id: "f-" + Date.now(),
        stock: parseInt(fruitData.stock) || 0,
        price: parseFloat(fruitData.price) || 0
      };
      this.fruits.push(newFruit);
    }
    this.saveState();
  }

  deleteFruit(fruitId) {
    this.fruits = this.fruits.filter(f => f.id !== fruitId);
    // clean cart too
    this.removeFromCart(fruitId);
    this.saveState();
  }

  // --- Settings ---
  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    this.saveState();
  }
}

export const state = new AppState();
window.state = state; // expose for debug in console
