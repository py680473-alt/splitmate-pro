<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SplitMate Pro — Smart Hostel & Trip Expense Splitter</title>
  <link rel="stylesheet" href="style.css" />
  <style>
    .auth-overlay {
      position: fixed; inset: 0;
      background: radial-gradient(circle at top, #17253b 0%, #0b1322 65%, #070d17 100%);
      display: flex; align-items: center; justify-content: center;
      z-index: 9999; padding: 20px; color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .auth-wrapper {
      width: 100%; max-width: 410px; text-align: center;
    }
    .auth-pill-top {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(16, 185, 129, 0.35);
      color: #34d399; font-size: 0.72rem; font-weight: 600;
      padding: 4px 12px; border-radius: 999px; margin-bottom: 12px;
      letter-spacing: 0.3px;
    }
    .auth-brand {
      font-size: 1.75rem; font-weight: 800; margin: 0 0 6px;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      color: #ffffff;
    }
    .auth-sub {
      color: #94a3b8; font-size: 0.82rem; margin: 0 0 22px; line-height: 1.4;
    }
    .auth-card {
      background: rgba(23, 33, 52, 0.92);
      border: 1px solid rgba(148, 163, 184, 0.18);
      padding: 24px; border-radius: 16px;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
      text-align: left;
    }
    .auth-tabs {
      display: flex; gap: 18px; border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      margin-bottom: 18px; padding-bottom: 10px;
    }
    .auth-tab {
      background: none; border: none; color: #94a3b8; font-size: 0.88rem;
      font-weight: 600; cursor: pointer; padding: 0; position: relative;
    }
    .auth-tab.active {
      color: #60a5fa;
    }
    .auth-tab.active::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: -11px;
      height: 2px; background: #3b82f6; border-radius: 2px;
    }
    .auth-label {
      display: block; font-size: 0.78rem; color: #cbd5e1; margin-bottom: 6px; font-weight: 500;
    }
    .auth-card input {
      width: 100%; margin-bottom: 14px; padding: 11px 13px;
      background: #ffffff; color: #0f172a;
      border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem;
      box-sizing: border-box;
    }
    .auth-card input:focus {
      outline: 2px solid #3b82f6;
    }
    .auth-submit {
      width: 100%; padding: 11px; border: none; border-radius: 8px;
      background: linear-gradient(90deg, #3b82f6, #2563eb);
      color: #ffffff; font-weight: 600; font-size: 0.92rem; cursor: pointer;
      box-shadow: 0 6px 18px rgba(37, 99, 235, 0.35);
      margin-top: 2px;
    }
    .auth-submit:hover { opacity: 0.95; }
    .auth-err {
      color: #f87171; font-size: 0.78rem; margin-bottom: 10px; min-height: 16px;
    }
    .auth-badges {
      display: flex; justify-content: center; flex-wrap: wrap; gap: 14px;
      margin-top: 18px; font-size: 0.72rem; color: #94a3b8;
    }
    .auth-badges span {
      display: inline-flex; align-items: center; gap: 4px;
    }
    .user-pill {
      background: rgba(255,255,255,0.2); padding: 6px 12px; border-radius: 20px;
      font-size: 0.8rem; display: flex; align-items: center; gap: 8px;
    }
    .deadline-banner {
      background: #fef2f2; border: 1px solid #fecaca; color: #991b1b;
      padding: 10px 14px; border-radius: 10px; margin-bottom: 14px;
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
      font-size: 0.88rem;
    }
    .deadline-banner.safe {
      background: #eff6ff; border-color: #bfdbfe; color: #1e40af;
    }
    .ocr-box {
      margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1;
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    }
    .split-checks {
      display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px;
    }
    .split-chip {
      display: inline-flex; align-items: center; gap: 4px; background: #f1f5f9;
      padding: 4px 10px; border-radius: 16px; font-size: 0.82rem; cursor: pointer;
    }
  </style>
</head>
<body>

  <!-- Dark Modern Login / Sign Up Screen -->
  <div class="auth-overlay" id="authModal">
    <div class="auth-wrapper">
      <div class="auth-pill-top">● Encrypted Hostel Ledger • Cloud Sync</div>
      <h2 class="auth-brand">💸 Smart Expense Splitter</h2>
      <p class="auth-sub">Split group trips & hostel bills fairly • Minimum-transfer UPI settlements</p>

      <div class="auth-card">
        <div class="auth-tabs">
          <button type="button" class="auth-tab active" id="tabLogin" onclick="switchAuthTab('login')">🔑 Sign In</button>
          <button type="button" class="auth-tab" id="tabSignup" onclick="switchAuthTab('signup')">✨ Create Account</button>
        </div>

        <label class="auth-label" for="authEmail">Username / Email ID</label>
        <input id="authEmail" type="email" placeholder="e.g. piyush@rit.edu" />

        <label class="auth-label" for="authPass">Password</label>
        <input id="authPass" type="password" placeholder="Enter password (min 6 chars)" onkeydown="if(event.key==='Enter') handleAuth()" />

        <div class="auth-err" id="authErr"></div>
        <button type="button" class="auth-submit" id="authSubmitBtn" onclick="handleAuth()">Sign In to Workspace →</button>
      </div>

      <div class="auth-badges">
        <span>🔒 AES-256 Encrypted</span>
        <span>⚡ Zero-Friction UPI</span>
        <span>💬 WhatsApp Alerts</span>
      </div>
    </div>
  </div>

  <header>
    <div>
      <h1>💸 SplitMate Pro</h1>
      <p>Smart Expense Splitter • Live Cloud Sync • Direct WhatsApp & UPI</p>
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
      <div class="user-pill" id="userBadge" style="display:none;">
        <span id="userEmailText"></span>
        <button onclick="logoutUser()" style="background:#ef4444; color:#fff; border:none; border-radius:12px; padding:2px 8px; cursor:pointer; font-size:0.75rem;">Logout</button>
      </div>
      <div style="display:flex; align-items:center; gap:6px; background:rgba(255,255,255,0.18); padding:4px 10px; border-radius:20px; margin-right:4px;">
        <button onclick="document.documentElement.removeAttribute('data-theme')" title="Indigo" style="width:18px; height:18px; border-radius:50%; border:2px solid #fff; background:#4f46e5; cursor:pointer;"></button>
        <button onclick="document.documentElement.setAttribute('data-theme','dark')" title="Dark Mode" style="width:18px; height:18px; border-radius:50%; border:2px solid #fff; background:#0f172a; cursor:pointer;"></button>
        <button onclick="document.documentElement.setAttribute('data-theme','green')" title="Emerald Green" style="width:18px; height:18px; border-radius:50%; border:2px solid #fff; background:#059669; cursor:pointer;"></button>
        <button onclick="document.documentElement.setAttribute('data-theme','purple')" title="Royal Purple" style="width:18px; height:18px; border-radius:50%; border:2px solid #fff; background:#7c3aed; cursor:pointer;"></button>
        <button onclick="document.documentElement.setAttribute('data-theme','orange')" title="Sunset Orange" style="width:18px; height:18px; border-radius:50%; border:2px solid #fff; background:#ea580c; cursor:pointer;"></button>
      </div>
      <button class="btn btn-ghost" onclick="addGroup()">+ New Group</button>
      <button class="btn btn-ghost" onclick="exportReport()">📥 Export Report</button>
      <button class="btn btn-ghost" onclick="resetDemo()">Reset Demo</button>
    </div>
  </header>

  <div class="wrap">
    <div class="group-bar" id="groupBar"></div>

    <div class="deadline-banner safe" id="deadlineBanner">
      <span id="deadlineText">⏰ Set a payment deadline for this trip/group</span>
      <div style="display:flex; align-items:center; gap:6px;">
        <input type="date" id="deadlineIn" onchange="setDeadline()" style="padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:0.8rem;" />
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="card">
          <h2>👥 Group Members, UPI & WhatsApp</h2>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <input id="memberIn" placeholder="Member name (e.g. Keshav)..." onkeydown="if(event.key==='Enter') addMember()" />
            <div style="display:flex; gap:6px;">
              <input id="memberUpiIn" placeholder="UPI ID (e.g. keshav@oksbi)" onkeydown="if(event.key==='Enter') addMember()" />
              <input id="memberPhoneIn" placeholder="WhatsApp (e.g. 9876543210)" onkeydown="if(event.key==='Enter') addMember()" />
            </div>
            <button class="btn btn-primary" style="width:100%;" onclick="addMember()">+ Add Member</button>
          </div>
          <small style="display:block; margin-top:6px; color:#64748b; font-size:0.75rem;">🔒 Members with pending dues cannot leave until settled. Click [UPI] or [📱] on tag to edit.</small>
          <div class="tags" id="memberTags"></div>
        </div>

        <div class="card">
          <h2>➕ Add New Expense</h2>

          <div class="smart-scanner">
            <small>✨ Smart Bill Auto-Fill & Receipt OCR Scan</small>
            <div style="display:flex; gap:6px; margin-top:4px;">
              <input id="billTextIn" placeholder='e.g. "Hotel 4000, Food 1200, Cab 800"' />
              <button class="btn btn-primary" onclick="autoFillBill()">Auto-Fill</button>
            </div>
            <div class="ocr-box">
              <label for="ocrFileIn" class="btn" style="background:#e2e8f0; color:#0f172a; font-size:0.78rem; padding:5px 10px; cursor:pointer;">📷 Scan Receipt (OCR)</label>
              <input type="file" id="ocrFileIn" accept="image/*" style="display:none;" onchange="scanReceiptOCR(event)" />
              <span id="ocrStatus" style="font-size:0.75rem; color:#475569;">Upload bill photo to auto-extract</span>
            </div>
          </div>

          <div class="field">
            <label>Expense Title</label>
            <input id="titleIn" placeholder="e.g., Sattu & Fruits, Dehradun Cab" />
          </div>

          <div class="row">
            <div class="field">
              <label>Amount (₹)</label>
              <input id="amountIn" type="number" min="1" placeholder="500" />
            </div>
            <div class="field">
              <label>Category</label>
              <select id="catIn">
                <option>🍔 Food & Mess</option>
                <option>🛒 Groceries</option>
                <option>🚕 Travel & Cab</option>
                <option>🏠 Room & Bills</option>
                <option>📦 Other</option>
              </select>
            </div>
          </div>

          <div class="row">
            <div class="field">
              <label>Paid By</label>
              <select id="payerIn"></select>
            </div>
            <div class="field">
              <label>Split Mode</label>
              <select id="splitMode" onchange="toggleCustom()">
                <option value="equal">Selective Equal Split</option>
                <option value="custom">Custom Exact Amounts</option>
              </select>
            </div>
          </div>

          <div class="field" id="selectiveBox">
            <label style="font-size:0.8rem;">Who shares this expense? (Uncheck if someone paid but didn't use)</label>
            <div class="split-checks" id="splitChecks"></div>
          </div>

          <div class="custom-box" id="customBox"></div>

          <label style="display:flex; align-items:center; gap:6px; font-size:0.82rem; margin:8px 0 12px; cursor:pointer;">
            <input type="checkbox" id="roundOffChk" checked />
            <span>Round off split amounts to nearest ₹1</span>
          </label>

          <button class="btn btn-primary" style="width:100%;" onclick="addExpense()">Save to Cloud Database</button>
        </div>
      </div>

      <div>
        <div class="stats">
          <div class="stat"><small>Total Group Spend</small><strong id="statTotal">₹0</strong></div>
          <div class="stat"><small>Per Person Avg</small><strong id="statAvg">₹0</strong></div>
          <div class="stat"><small>Saved Records</small><strong id="statCount">0</strong></div>
        </div>

        <div class="card">
          <h2>🤝 Smart Settlement + Direct WhatsApp & UPI</h2>
          <div id="settleList"></div>
        </div>

        <div class="card">
          <h2>📊 Net Member Balances</h2>
          <div id="balList"></div>
        </div>

        <div class="card">
          <h2>📈 Category-Wise Spending</h2>
          <div id="catList"></div>
        </div>

        <div class="card">
          <h2>🧾 Cloud Database Expense History</h2>
          <div id="histList"></div>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-bg" id="upiModal" onclick="if(event.target===this) closeUPI()">
    <div class="modal">
      <h3 id="upiTitle">Pay via UPI</h3>
      <p id="upiSub" style="font-size:0.85rem; color:#64748b; margin-top:4px;"></p>
      <p id="upiIdBadge" style="font-size:0.8rem; font-weight:600; color:#4f46e5; margin:6px 0;"></p>
      <img id="upiQrImg" alt="UPI QR Code" />
      <p style="font-size:0.78rem; color:#475569; margin-bottom:12px;">Scan with GPay / PhonePe / Paytm</p>
      <button class="btn btn-primary" style="width:100%;" onclick="closeUPI()">Done</button>
    </div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
  <script src="app.js"></script>
</body>
</html>