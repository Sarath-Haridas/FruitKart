// FruitKart Payment Component — Razorpay Checkout + UPI Direct Fallback
import { state } from "../state.js";

export function openUPIPaymentModal(studentInfo) {
  const modal = document.getElementById("payment-modal");
  const modalBody = document.getElementById("payment-modal-body");
  if (!modal || !modalBody) return;

  const total = state.getCartTotal();
  const cartDetails = state.getCartDetails();

  // Cart items summary
  const itemsHtml = cartDetails.map(item => `
    <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.3rem 0; border-bottom: 1px dashed var(--border-color);">
      <span>${item.fruit.name} × ${item.quantity} ${item.fruit.unit}</span>
      <span style="font-weight: 600;">₹${item.itemTotal}</span>
    </div>
  `).join('');

  modalBody.innerHTML = `
    <div style="text-align: center; padding: 0.25rem 0;">
      <span class="detail-category" style="color: var(--secondary)">Select Payment Method</span>
      <h2 style="font-family: var(--font-heading); font-size: 1.25rem; font-weight: 800; margin-bottom: 0.25rem;">FruitKart Checkout</h2>

      <!-- Amount -->
      <div style="margin: 0.5rem 0 1rem 0;">
        <div style="font-size: 2.25rem; font-weight: 800; color: var(--primary); margin: 0.15rem 0;">₹${total}</div>
      </div>

      <!-- Student Info -->
      <div style="background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.75rem; font-size: 0.8rem; margin-bottom: 1rem; text-align: left;">
        <div style="font-weight: 700; color: var(--text-primary);">${studentInfo.name} (${studentInfo.batch})</div>
        <div style="color: var(--text-secondary); font-size: 0.75rem; margin-top: 0.15rem;">Phone: ${studentInfo.phone} | Roll: ${studentInfo.rollNo}</div>
      </div>

      <!-- Tab Selector -->
      <div style="display: flex; gap: 0.5rem; background: var(--bg-app); padding: 0.25rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); margin-bottom: 1rem;">
        <button id="tab-razorpay" class="btn-block-action primary" style="flex: 1; padding: 0.5rem; font-size: 0.8rem; margin: 0; background-color: var(--primary); border: none;">
          ⚡ Razorpay (Auto-Verified)
        </button>
        <button id="tab-upi-direct" class="btn-block-action" style="flex: 1; padding: 0.5rem; font-size: 0.8rem; margin: 0; background: transparent; color: var(--text-secondary); border: none;">
          📱 UPI Direct (Fallback)
        </button>
      </div>

      <!-- VIEW A: RAZORPAY CHECKOUT -->
      <div id="view-razorpay">
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: var(--radius-md); padding: 1rem; text-align: left; margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; color: #15803d; font-weight: 700; font-size: 0.9rem; margin-bottom: 0.35rem;">
            <i data-lucide="zap"></i> Instant Verification
          </div>
          <p style="font-size: 0.8rem; color: #166534; line-height: 1.4; margin: 0;">
            Pay securely via Razorpay. Supports GPay, PhonePe, Paytm, Cards & Netbanking. Your order is automatically verified the moment payment completes.
          </p>
        </div>

        <!-- Order Summary -->
        <div style="text-align: left; background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.75rem; margin-bottom: 1.25rem;">
          <div style="font-size: 0.75rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.35rem;">Order Summary</div>
          ${itemsHtml}
          <div style="display: flex; justify-content: space-between; font-size: 1rem; font-weight: 800; padding-top: 0.5rem; margin-top: 0.25rem; color: var(--text-primary);">
            <span>Total</span>
            <span style="color: var(--primary);">₹${total}</span>
          </div>
        </div>

        <button id="btn-razorpay-pay" class="btn-block-action primary" style="padding: 1rem; font-size: 1rem; background: linear-gradient(135deg, #059669 0%, #10b981 100%); box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);">
          <i data-lucide="shield-check" style="width: 20px; height: 20px;"></i>
          Pay ₹${total} via Razorpay
        </button>
        <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.5rem;">
          Secured by Razorpay. Supports all UPI apps, Debit/Credit Cards & Netbanking.
        </p>
      </div>

      <!-- VIEW B: UPI DIRECT (FALLBACK) -->
      <div id="view-upi-direct" style="display: none;">
        ${buildUPIDirectView(studentInfo, total)}
      </div>
    </div>
  `;

  modal.classList.add("open");
  document.body.classList.add("body-modal-open");

  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }

  setupPaymentListeners(studentInfo, total, modal);
}

function buildUPIDirectView(studentInfo, total) {
  const upiId = state.settings.upiId || 'sarathhrds@okaxis';
  const payeeName = state.settings.pocName || 'Sarath (Operations)';

  // Unique paise for reconciliation
  const basePaise = Math.floor(Math.random() * 99) + 1;
  const uniqueAmount = (total + (basePaise / 100)).toFixed(2);
  const orderRef = 'FK-' + Math.floor(100000 + Math.random() * 900000);
  const transactionNote = 'FruitKart Order ' + orderRef;

  const genericUpiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${uniqueAmount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;
  const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);

  return `
    <div data-upi-amount="${uniqueAmount}" data-upi-ref="${orderRef}" data-upi-url="${genericUpiUrl}">
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: var(--radius-md); padding: 1rem; text-align: left; margin-bottom: 1rem;">
        <div style="font-weight: 700; font-size: 0.85rem; color: #92400e; margin-bottom: 0.25rem;">📱 UPI Direct — Manual Confirmation</div>
        <p style="font-size: 0.8rem; color: #a16207; line-height: 1.4; margin: 0;">
          Pay directly to the POC's UPI. After payment, tap "I've Completed the Payment" to confirm your order. POC verifies via daily reconciliation.
        </p>
      </div>

      <!-- Amount with unique paise -->
      <div style="font-size: 1.5rem; font-weight: 800; color: var(--text-primary); margin-bottom: 0.5rem;">₹${uniqueAmount}</div>
      <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 1rem; font-family: monospace;">Ref: ${orderRef}</div>

      <!-- QR Code -->
      <div class="qr-code-box" style="background: white; padding: 1rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-md); display: inline-block; margin-bottom: 1rem;">
        <canvas id="payment-qr-canvas"></canvas>
        <div style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); margin-top: 0.5rem;">
          Scan to pay ₹${uniqueAmount}
        </div>
      </div>

      ${isMobile ? `
        <!-- UPI App Buttons (Mobile Only) -->
        <div style="margin-bottom: 1rem;">
          <div style="display: flex; align-items: center; text-align: center; color: var(--text-muted); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; margin-bottom: 0.75rem;">
            <div style="flex: 1; border-top: 1px solid var(--border-color);"></div>
            <span style="padding: 0 0.75rem;">Or Pay Using App</span>
            <div style="flex: 1; border-top: 1px solid var(--border-color);"></div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">
            <a href="${genericUpiUrl.replace('upi://pay', 'tez://upi/pay')}" style="display: flex; align-items: center; justify-content: center; padding: 0.75rem; background: #fff; border: 1px solid #e2e8f0; border-radius: var(--radius-md); text-decoration: none; color: #3c4043; font-weight: 600; font-size: 0.9rem; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
              <span style="color: #ea4335; margin-right: 4px;">G</span>Pay
            </a>
            <a href="${genericUpiUrl.replace('upi://pay', 'phonepe://pay')}" style="display: flex; align-items: center; justify-content: center; padding: 0.75rem; background: #fff; border: 1px solid #e2e8f0; border-radius: var(--radius-md); text-decoration: none; color: #5f259f; font-weight: 600; font-size: 0.9rem; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
              PhonePe
            </a>
            <a href="${genericUpiUrl.replace('upi://pay', 'paytm://pay')}" style="display: flex; align-items: center; justify-content: center; padding: 0.75rem; background: #fff; border: 1px solid #e2e8f0; border-radius: var(--radius-md); text-decoration: none; color: #002970; font-weight: 600; font-size: 0.9rem; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
              <span style="color: #00baf2; margin-right: 2px;">Pay</span>tm
            </a>
            <a href="${genericUpiUrl}" style="display: flex; align-items: center; justify-content: center; padding: 0.75rem; background: #fff; border: 1px solid #e2e8f0; border-radius: var(--radius-md); text-decoration: none; color: #0a2885; font-weight: 600; font-size: 0.9rem; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
              BHIM UPI
            </a>
          </div>

          <a href="${genericUpiUrl}" style="display: block; width: 100%; text-align: center; padding: 0.75rem; background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-md); text-decoration: none; color: var(--text-primary); font-weight: 600; font-size: 0.9rem;">
            Open Any UPI App
          </a>
        </div>
      ` : ''}

      <!-- Confirmation -->
      <div style="text-align: left;">
        <div style="display: flex; align-items: center; text-align: center; color: var(--text-muted); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; margin-bottom: 0.75rem;">
          <div style="flex: 1; border-top: 1px solid var(--border-color);"></div>
          <span style="padding: 0 0.75rem;">After Payment</span>
          <div style="flex: 1; border-top: 1px solid var(--border-color);"></div>
        </div>

        <button id="btn-confirm-upi-direct" class="btn-block-action primary" style="width: 100%; padding: 0.85rem; font-size: 1rem; font-weight: 600; margin-bottom: 0.5rem; display: flex; justify-content: center; align-items: center;">
          <i data-lucide="check-circle" style="width: 18px; height: 18px; margin-right: 8px;"></i>
          I've Completed the Payment
        </button>
        <div style="text-align: center; font-size: 0.75rem; color: var(--text-muted); line-height: 1.4;">
          Your order will be auto-confirmed. POC verifies via daily reconciliation.
        </div>
      </div>
    </div>
  `;
}

function setupPaymentListeners(studentInfo, total, modal) {
  // Tab switching
  const tabRazorpay = document.getElementById("tab-razorpay");
  const tabUpiDirect = document.getElementById("tab-upi-direct");
  const viewRazorpay = document.getElementById("view-razorpay");
  const viewUpiDirect = document.getElementById("view-upi-direct");

  if (tabRazorpay && tabUpiDirect) {
    tabRazorpay.addEventListener("click", () => {
      viewRazorpay.style.display = "block";
      viewUpiDirect.style.display = "none";
      tabRazorpay.style.backgroundColor = "var(--primary)";
      tabRazorpay.style.color = "#fff";
      tabUpiDirect.style.backgroundColor = "transparent";
      tabUpiDirect.style.color = "var(--text-secondary)";
    });

    tabUpiDirect.addEventListener("click", () => {
      viewRazorpay.style.display = "none";
      viewUpiDirect.style.display = "block";
      tabUpiDirect.style.backgroundColor = "var(--primary)";
      tabUpiDirect.style.color = "#fff";
      tabRazorpay.style.backgroundColor = "transparent";
      tabRazorpay.style.color = "var(--text-secondary)";

      // Generate QR code on first tab switch
      renderQRCode();
    });
  }

  // Razorpay Pay button
  const btnRazorpay = document.getElementById("btn-razorpay-pay");
  if (btnRazorpay) {
    btnRazorpay.addEventListener("click", () => {
      launchRazorpayCheckout(studentInfo, total, modal);
    });
  }

  // UPI Direct confirm button
  const btnConfirmDirect = document.getElementById("btn-confirm-upi-direct");
  if (btnConfirmDirect) {
    btnConfirmDirect.addEventListener("click", () => {
      handleUPIDirectConfirm(studentInfo, modal);
    });
  }
}

async function launchRazorpayCheckout(studentInfo, total, modal) {
  const keyId = state.settings.razorpayKeyId || "rzp_test_TRja1tfhqmOvNn";

  if (typeof Razorpay === "undefined") {
    window.showToast("Razorpay Unavailable", "Could not load Razorpay SDK. Check your internet connection or use UPI Direct.", "error");
    return;
  }

  const btn = document.getElementById("btn-razorpay-pay");
  const originalHtml = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = "Securely generating order...";

  try {
    // 1. Create Order on Server
    const orderRef = 'FK-' + Math.floor(100000 + Math.random() * 900000);
    const createRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: total * 100, receipt: orderRef })
    });
    
    if (!createRes.ok) throw new Error("Server failed to create order");
    const orderData = await createRes.json();

    // 2. Launch Razorpay with secure order_id
    const options = {
      key: keyId,
      amount: total * 100, // Razorpay expects paise
      currency: "INR",
      name: "FruitKart",
      description: `Order for ${studentInfo.name} (${studentInfo.batch})`,
      order_id: orderData.id, // Secure order ID from server
      prefill: {
        name: studentInfo.name,
        contact: studentInfo.phone
      },
      theme: {
        color: "#059669"
      },
      handler: async function (response) {
        // 3. Verify Payment Signature securely on server
        const verifyRes = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature
          })
        });

        const verifyData = await verifyRes.json();
        if (verifyRes.ok && verifyData.status === 'valid') {
          // Authentic payment confirmed!
          const newOrder = state.createOrder(studentInfo, response.razorpay_payment_id, "paid", "Razorpay (Auto-Verified)");
          if (newOrder) {
            modal.classList.remove("open");
            document.body.classList.remove("body-modal-open");
            window.showToast("Payment Verified!", `Razorpay ID: ${response.razorpay_payment_id}`, "success");
            showReceiptDetails(newOrder);
          }
        } else {
          window.showToast("Verification Failed", "Cryptographic signature mismatch. Payment not recorded.", "error");
        }
      },
      modal: {
        ondismiss: function () {
          window.showToast("Payment Cancelled", "You can try again or use UPI Direct.", "error");
        }
      }
    };

    const rzp = new Razorpay(options);
    
    rzp.on('payment.failed', function (response) {
      window.showToast("Payment Failed", response.error.description || "The transaction could not be completed.", "error");
    });

    rzp.open();
  } catch (e) {
    console.error(e);
    window.showToast("Error", "Could not connect to payment server. Please try UPI Direct.", "error");
  } finally {
    // Reset button after popup opens or errors
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
}

function handleUPIDirectConfirm(studentInfo, modal) {
  const container = document.querySelector("[data-upi-amount]");
  if (!container) return;

  const uniqueAmount = parseFloat(container.dataset.upiAmount);
  const orderRef = container.dataset.upiRef;

  const btnConfirm = document.getElementById("btn-confirm-upi-direct");
  if (btnConfirm) {
    btnConfirm.disabled = true;
    // Inject spinner keyframes if not present
    if (!document.getElementById("spinner-style")) {
      const style = document.createElement("style");
      style.id = "spinner-style";
      style.innerHTML = "@keyframes spin { 100% { transform: rotate(360deg); } }";
      document.head.appendChild(style);
    }
    btnConfirm.innerHTML = '<span style="width: 18px; height: 18px; border-width: 2px; border-style: solid; border-color: rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; display: inline-block; vertical-align: middle; margin-right: 8px; animation: spin 1s linear infinite;"></span> Confirming your order...';
  }

  setTimeout(() => {
    const newOrder = state.createOrder(studentInfo, orderRef, "paid", "UPI Direct (Auto-Confirmed)");
    if (newOrder) {
      newOrder.total = uniqueAmount;
      newOrder.uniqueAmount = uniqueAmount;
      state.saveState();

      modal.classList.remove("open");
      document.body.classList.remove("body-modal-open");
      window.showToast("Order Confirmed!", "Your payment has been recorded.", "success");
      showReceiptDetails(newOrder);
    }
  }, 800);
}

function renderQRCode() {
  const canvas = document.getElementById("payment-qr-canvas");
  if (!canvas) return;

  const container = document.querySelector("[data-upi-url]");
  if (!container) return;

  const upiUrl = container.dataset.upiUrl;

  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    window.QRCode.toCanvas(canvas, upiUrl, {
      width: 180,
      margin: 1,
      color: { dark: "#000000", light: "#ffffff" }
    }, function (error) {
      if (error) {
        console.error(error);
        canvas.outerHTML = '<img src="assets/qr_only.png" width="180" height="180" style="object-fit: contain;" />';
      }
    });
  } else {
    canvas.outerHTML = '<img src="assets/qr_only.png" width="180" height="180" style="object-fit: contain;" />';
  }

  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }
}

export function showReceiptDetails(order) {
  const modal = document.getElementById("detail-modal");
  const modalBody = document.getElementById("detail-modal-body");
  if (!modal || !modalBody) return;

  const itemsHtml = order.items.map(item => `
    <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.35rem 0; border-bottom: 1px dashed var(--border-color)">
      <span>${item.name} (${item.quantity} ${item.unit})</span>
      <span style="font-weight: 600;">₹${item.itemTotal}</span>
    </div>
  `).join('');

  const isRazorpay = order.paymentGateway && order.paymentGateway.includes("Razorpay");
  const displayAmount = order.uniqueAmount ? `₹${order.uniqueAmount.toFixed ? order.uniqueAmount.toFixed(2) : order.uniqueAmount}` : `₹${order.total}`;
  const statusLabel = isRazorpay ? "⚡ Paid & Verified (Razorpay)" : "✓ Paid & Auto-Confirmed";
  const refLabel = isRazorpay ? "Razorpay Payment ID" : "Ref No.";

  modalBody.innerHTML = `
    <div style="text-align: center; padding: 1rem 0;">
      <div style="background-color: #dcfce7; color: #15803d; width: 64px; height: 64px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto; font-size: 2rem;">
        <i data-lucide="check"></i>
      </div>

      <h2 style="font-family: var(--font-heading); font-size: 1.5rem; font-weight: 800; margin-bottom: 0.25rem;">Order Confirmed!</h2>
      <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1.5rem;">
        Your order has been recorded. No need to post on WhatsApp!
      </p>

      <div style="background-color: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1.25rem; text-align: left; margin-bottom: 1.5rem;">
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">
          <span>ORDER ID: <strong>${order.id}</strong></span>
          <span>${new Date(order.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>

        <div style="font-size: 0.85rem; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border-color)">
          <div style="font-weight: 600;">${order.name}</div>
          <div style="color: var(--text-secondary)">Batch: ${order.batch} | Roll: ${order.rollNo}</div>
          <div style="color: var(--text-secondary)">WhatsApp: ${order.phone}</div>
        </div>

        <div style="margin-bottom: 1rem;">
          <div style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 0.25rem;">Fruits Ordered</div>
          ${itemsHtml}
        </div>

        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.25rem;">
          <span>${refLabel}</span>
          <span style="font-family: monospace; font-weight: 600;">${order.utr || order.paymentId || 'N/A'}</span>
        </div>

        <div style="display: flex; justify-content: space-between; font-size: 1.05rem; font-weight: 800; border-top: 1px solid var(--border-color); padding-top: 0.5rem; margin-top: 0.5rem;">
          <span>Total Paid</span>
          <span style="color: var(--primary)">${displayAmount}</span>
        </div>

        <div style="margin-top: 1rem; font-size: 0.8rem; text-align: center; background: #fff; padding: 0.6rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color)">
          <span style="display: inline-block; padding: 0.35rem 0.75rem; font-size: 0.8rem; background: #dcfce7; color: #15803d; border-radius: 12px; font-weight: 700;">${statusLabel}</span>
        </div>
      </div>

      <button id="btn-close-receipt" class="btn-block-action primary" style="width: 100%;">
        Back to Store
      </button>
    </div>
  `;

  if (typeof lucide !== "undefined" && typeof lucide.createIcons === "function") {
    lucide.createIcons();
  }

  modal.classList.add("open");
  document.body.classList.add("body-modal-open");

  const closeReceiptBtn = document.getElementById("btn-close-receipt");
  if (closeReceiptBtn) {
    closeReceiptBtn.addEventListener("click", () => {
      modal.classList.remove("open");
      document.body.classList.remove("body-modal-open");
    });
  }
}
