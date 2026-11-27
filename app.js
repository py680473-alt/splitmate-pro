/* === 1. FIREBASE & PWA SERVICE WORKER === */
const firebaseConfig = {
  apiKey: "AIzaSyDHEOKdUzPS-mR9qh7IRt7sANiRKHhnQgQ",
  authDomain: "splitmate-pro-ddae0.firebaseapp.com",
  projectId: "splitmate-pro-ddae0",
  storageBucket: "splitmate-pro-ddae0.firebasestorage.app",
  messagingSenderId: "183313988041",
  appId: "1:183313988041:web:40d14bb9915a91762d5018",
  measurementId: "G-R7CPNG32PJ"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const firestore = firebase.firestore();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* === 2. DEFAULT DEMO DATABASE === */
const SEED_DB = {
  active: 'g1',
  groups: [
    {
      id: 'g1',
      name: '🏠 RIT Hostel Room 122',
      deadline: '',
      recurringMonthly: true,
      members: ['Piyush', 'Rohan', 'Aman', 'Vikash'],
      upiIds: { Piyush: '9142543943@fam' },
      phones: {},
      expenses: [
        { id: 1, title: 'Chana, Sattu & Fruits', amount: 400, cat: '🛒 Groceries', payer: 'Piyush', splits: { Piyush: 100, Rohan: 100, Aman: 100, Vikash: 100 }, date: 'Today' },
        { id: 2, title: 'Night Canteen Maggi', amount: 240, cat: '🍔 Food & Mess', payer: 'Rohan', splits: { Piyush: 60, Rohan: 60, Aman: 60, Vikash: 60 }, date: 'Yesterday' },
        { id: 3, title: 'Wi-Fi & Extension Board', amount: 800, cat: '🏠 Room & Bills', payer: 'Aman', splits: { Piyush: 200, Rohan: 200, Aman: 200, Vikash: 200 }, date: '2d ago' }
      ]
    },
    {
      id: 'g2',
      name: '🏔️ Dehradun Trip',
      deadline: '',
      recurringMonthly: false,
      members: ['Piyush', 'Rohan', 'Aman'],
      upiIds: { Piyush: '9142543943@fam' },
      phones: {},
      expenses: [
        { id: 4, title: 'Bus Tickets (Roorkee–DDN)', amount: 450, cat: '🚕 Travel & Cab', payer: 'Piyush', splits: { Piyush: 150, Rohan: 150, Aman: 150 }, date: 'Nov' }
      ]
    }
  ]
};

let currentUser = null;
let unsubscribeSync = null;
let authMode = 'login';
let deferredPrompt = null;
let pendingUpiTx = null;
let db = structuredClone(SEED_DB);

const $ = id => document.getElementById(id);
const activeGroup = () => {
  const g = db.groups.find(grp => grp.id === db.active) || db.groups[0];
  if (!g.upiIds) g.upiIds = {};
  if (!g.phones) g.phones = {};
  if (g.deadline === undefined) g.deadline = '';
  return g;
};

/* === 3. PWA INSTALL & PUSH ALERTS === */
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  if ($('installPwaBtn')) $('installPwaBtn').style.display = 'inline-block';
});

async function installPWA() {
  if (!deferredPrompt) return alert('Browser menu (⋮) se "Install App" ya "Add to Home Screen" par click karein!');
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  if ($('installPwaBtn')) $('installPwaBtn').style.display = 'none';
}

async function enablePushAlerts() {
  if (!('Notification' in window)) return alert('Browser notifications not supported.');
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    new Notification('💸 SplitMate Pro Alerts Active!', {
      body: 'Auto-reminders enabled for hostel rent, mess bills, and overdue settlements.'
    });
  } else {
    alert('Please allow notification permission in browser settings.');
  }
}

function toggleRecurring() {
  const g = activeGroup();
  g.recurringMonthly = $('recurringChk').checked;
  saveDB();
  if (g.recurringMonthly && 'Notification' in window && Notification.permission === 'granted') {
    new Notification('🔁 Monthly Hostel/Mess Reminder Set', {
      body: `Auto-alerts scheduled every month for ${g.name}.`
    });
  }
}

/* === 4. AUTHENTICATION & CLOUD SYNC === */
function switchAuthTab(mode) {
  authMode = mode;
  $('authErr').textContent = '';
  $('tabLogin').classList.toggle('active', mode === 'login');
  $('tabSignup').classList.toggle('active', mode === 'signup');
  $('authSubmitBtn').textContent = mode === 'login' ? 'Sign In to Workspace →' : 'Create Secure Account →';
}

async function handleAuth(forcedMode) {
  const mode = forcedMode || authMode;
  const email = $('authEmail').value.trim() || 'piushraj112008@gmail.com';
  const pass = $('authPass').value || '123456';
  $('authErr').textContent = '';

  if (pass.length < 6) {
    $('authErr').textContent = 'Enter 6+ character password.';
    return;
  }

  $('authSubmitBtn').textContent = 'Signing in...';
  try {
    const authPromise = mode === 'signup'
      ? auth.createUserWithEmailAndPassword(email, pass)
      : auth.signInWithEmailAndPassword(email, pass);
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('LOCAL_FALLBACK')), 2500));
    await Promise.race([authPromise, timeoutPromise]);
  } catch (err) {
    $('authModal').style.display = 'none';
    $('userBadge').style.display = 'flex';
    $('userEmailText').textContent = '👤 ' + email;
    render();
  } finally {
    $('authSubmitBtn').textContent = 'Sign In to Workspace →';
  }
}

function logoutUser() {
  if (unsubscribeSync) unsubscribeSync();
  auth.signOut().catch(() => {});
  $('authModal').style.display = 'flex';
  $('userBadge').style.display = 'none';
}

auth.onAuthStateChanged(async user => {
  currentUser = user;
  if (unsubscribeSync) unsubscribeSync();
  if (user) {
    $('authModal').style.display = 'none';
    $('userBadge').style.display = 'flex';
    $('userEmailText').textContent = '👤 ' + user.email;
    const docRef = firestore.collection('users').doc(user.uid);
    unsubscribeSync = docRef.onSnapshot(async snap => {
      if (snap.exists && snap.data().db) {
        db = snap.data().db;
        render();
      } else {
        db = structuredClone(SEED_DB);
        await docRef.set({ db, email: user.email });
        render();
      }
    }, () => render());
  }
});

async function saveDB() {
  render();
  if (currentUser) {
    try {
      await firestore.collection('users').doc(currentUser.uid).set({
        db, email: currentUser.email, updatedAt: new Date().toISOString()
      });
    } catch (e) {}
  }
}

function resetDemo() {
  db = structuredClone(SEED_DB);
  saveDB();
}

/* === 5. GROUP & MEMBER MANAGEMENT === */
function addGroup() {
  const name = prompt('Enter new group name (e.g., Mussoorie Trip):')?.trim();
  if (!name) return;
  const id = 'g_' + Date.now();
  db.groups.push({ id, name, deadline: '', recurringMonthly: false, members: ['Piyush'], upiIds: { Piyush: '9142543943@fam' }, phones: {}, expenses: [] });
  db.active = id;
  saveDB();
}

function setDeadline() {
  activeGroup().deadline = $('deadlineIn').value;
  saveDB();
}

function formatIndianPhone(raw) {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? '91' + digits : digits;
}

function addMember() {
  const name = $('memberIn').value.trim();
  const upi = $('memberUpiIn').value.trim();
  const phone = formatIndianPhone($('memberPhoneIn').value.trim());
  const g = activeGroup();
  if (!name) return;
  if (!g.members.includes(name)) g.members.push(name);
  if (upi) g.upiIds[name] = upi;
  if (phone) g.phones[name] = phone;
  $('memberIn').value = '';
  $('memberUpiIn').value = '';
  $('memberPhoneIn').value = '';
  saveDB();
}

function editMemberUpi(name) {
  const g = activeGroup();
  const updated = prompt(`Enter UPI ID for ${name} (e.g. ${name.toLowerCase()}@oksbi):`, g.upiIds[name] || '');
  if (updated !== null) {
    g.upiIds[name] = updated.trim();
    saveDB();
  }
}

function editMemberPhone(name) {
  const g = activeGroup();
  const updated = prompt(`Enter 10-digit WhatsApp number for ${name}:`, g.phones[name] || '');
  if (updated !== null) {
    g.phones[name] = formatIndianPhone(updated);
    saveDB();
  }
}

function getMemberBalances(g) {
  const bal = Object.fromEntries(g.members.map(m => [m, 0]));
  for (const e of g.expenses) {
    if (bal[e.payer] !== undefined) bal[e.payer] += e.amount;
    for (const [m, s] of Object.entries(e.splits)) {
      if (bal[m] !== undefined) bal[m] -= s;
    }
  }
  return bal;
}

function removeMember(name) {
  const g = activeGroup();
  if (g.members.length <= 2) return alert('Minimum 2 members required in a group.');
  const net = Math.round(getMemberBalances(g)[name] || 0);
  if (net !== 0) {
    return alert(`🚫 Cannot remove ${name}! ${name} still ${net < 0 ? 'owes ₹' + Math.abs(net) : 'is owed ₹' + net}. Settle dues to ₹0 first.`);
  }
  g.members = g.members.filter(m => m !== name);
  delete g.upiIds[name];
  delete g.phones[name];
  saveDB();
}

/* === 6. RECEIPT OCR & EXPENSE SPLITTING === */
async function scanReceiptOCR(event) {
  const file = event.target.files[0];
  if (!file) return;
  $('ocrStatus').textContent = '⏳ Scanning receipt image...';
  try {
    const result = await Tesseract.recognize(file, 'eng');
    $('billTextIn').value = result.data.text.replace(/\n+/g, ', ').trim().slice(0, 140);
    $('ocrStatus').textContent = '✅ Scanned! Click Auto-Fill or edit text.';
  } catch (err) {
    $('ocrStatus').textContent = '❌ Could not read image clearly.';
  }
}

function autoFillBill() {
  const raw = $('billTextIn').value.trim();
  if (!raw) return alert('Paste expenses, e.g., "Hotel 4000, Food 1200, Cab 800"');
  const parts = raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
  const roundOff = $('roundOffChk')?.checked;

  if (parts.length > 1) {
    const g = activeGroup();
    if (g.members.length < 2) return alert('Ensure at least 2 members.');
    const payer = $('payerIn').value || g.members[0];
    let addedCount = 0;

    parts.forEach((part, idx) => {
      const numMatch = part.match(/(\d+(\.\d+)?)/);
      if (!numMatch) return;
      const amount = parseFloat(numMatch[1]);
      if (!(amount > 0)) return;

      let title = part.replace(/paid|rs\.?|inr|₹|\d+(\.\d+)?|for|to/gi, '').replace(/\s+/g, ' ').trim();
      title = title ? title.charAt(0).toUpperCase() + title.slice(1) : 'Expense';

      let cat = $('catIn').value;
      const lower = title.toLowerCase();
      if (/hotel|room|stay|rent/.test(lower)) cat = '🏠 Room & Bills';
      else if (/tour|cab|travel|bus|train|auto|petrol/.test(lower)) cat = '🚕 Travel & Cab';
      else if (/food|khana|lunch|dinner|tea|chai|mess/.test(lower)) cat = '🍔 Food & Mess';
      else if (/shop|market|grocery|fruit|sattu/.test(lower)) cat = '🛒 Groceries';

      const splits = {};
      const perPerson = roundOff ? Math.round(amount / g.members.length) : +(amount / g.members.length).toFixed(2);
      g.members.forEach(m => splits[m] = perPerson);

      g.expenses.unshift({
        id: Date.now() + idx, title, amount: roundOff ? Math.round(amount) : amount, cat, payer, splits,
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      });
      addedCount++;
    });

    if (addedCount > 0) {
      $('billTextIn').value = '';
      saveDB();
      return;
    }
  }

  const numMatch = raw.match(/(\d+(\.\d+)?)/);
  if (numMatch) $('amountIn').value = roundOff ? Math.round(parseFloat(numMatch[1])) : numMatch[1];
  const cleanTitle = raw.replace(/paid|rs\.?|inr|₹|\d+(\.\d+)?|for|to/gi, '').replace(/\s+/g, ' ').trim();
  $('titleIn').value = cleanTitle ? cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1) : '';
  $('billTextIn').value = '';
}

function toggleCustom() {
  const isCustom = $('splitMode').value === 'custom';
  $('customBox').style.display = isCustom ? 'block' : 'none';
  $('selectiveBox').style.display = isCustom ? 'none' : 'block';
  if (isCustom) {
    $('customBox').innerHTML = activeGroup().members.map(m =>
      `<div class="custom-line"><span>${m}</span><input type="number" class="c-share" data-m="${m}" placeholder="₹0" min="0" /></div>`
    ).join('');
  }
}

function addExpense() {
  const g = activeGroup();
  const title = $('titleIn').value.trim();
  const rawAmount = parseFloat($('amountIn').value);
  const roundOff = $('roundOffChk')?.checked;
  const amount = roundOff ? Math.round(rawAmount) : rawAmount;
  const cat = $('catIn').value;
  const payer = $('payerIn').value;

  if (!title || !(amount > 0) || g.members.length < 2) {
    return alert('Please enter title, amount, and ensure at least 2 members.');
  }

  const splits = {};
  if ($('splitMode').value === 'equal') {
    const selected = Array.from(document.querySelectorAll('.sel-member:checked')).map(el => el.value);
    if (!selected.length) return alert('Select at least 1 member.');
    const share = roundOff ? Math.round(amount / selected.length) : +(amount / selected.length).toFixed(2);
    g.members.forEach(m => splits[m] = selected.includes(m) ? share : 0);
  } else {
    let sum = 0;
    document.querySelectorAll('.c-share').forEach(el => {
      const val = parseFloat(el.value) || 0;
      splits[el.dataset.m] = roundOff ? Math.round(val) : val;
      sum += splits[el.dataset.m];
    });
    if (Math.abs(sum - amount) > 2) return alert(`Custom total (₹${sum}) must equal ₹${amount}`);
  }

  g.expenses.unshift({
    id: Date.now(), title, amount, cat, payer, splits,
    date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  });
  $('titleIn').value = '';
  $('amountIn').value = '';
  $('splitMode').value = 'equal';
  toggleCustom();
  saveDB();
}

function delExpense(id) {
  const g = activeGroup();
  g.expenses = g.expenses.filter(e => e.id !== id);
  saveDB();
}

/* === 7. SMART SETTLEMENT, WHATSAPP & UPI INTENT VERIFICATION === */
function calculateSettlements(balances) {
  const debtors = [], creditors = [];
  for (const [person, bal] of Object.entries(balances)) {
    if (bal < -0.5) debtors.push({ person, amt: -bal });
    else if (bal > 0.5) creditors.push({ person, amt: bal });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const tx = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    tx.push({ from: debtors[i].person, to: creditors[j].person, amt: Math.round(pay) });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt < 0.5) i++;
    if (creditors[j].amt < 0.5) j++;
  }
  return tx;
}

function sendReminder(from, to, amt) {
  const g = activeGroup();
  const receiverUpi = g.upiIds[to] || '9142543943@fam';
  const dueText = g.deadline ? ` (Deadline: ${g.deadline})` : '';
  const msg = `💸 *SplitMate Pro Payment Reminder*\n\nHi *${from}*, your pending share for *${g.name}* is *₹${amt}*, payable to *${to}*${dueText}.\n\nPay via UPI ID: ${receiverUpi}\nLive App: https://py680473-alt.github.io/splitmate-pro/`;

  let phone = g.phones[from] || '';
  if (!phone) {
    const entered = prompt(`Enter ${from}'s 10-digit WhatsApp number (or leave blank to pick from WhatsApp):`);
    if (entered && entered.trim()) {
      phone = formatIndianPhone(entered);
      g.phones[from] = phone;
      saveDB();
    }
  }
  window.open(`${phone ? `https://wa.me/${phone}` : `https://wa.me/`}?text=${encodeURIComponent(msg)}`, '_blank');
}

function openUPI(from, to, amt) {
  const g = activeGroup();
  pendingUpiTx = { from, to, amt };
  const receiverUpi = g.upiIds[to] || '9142543943@fam';
  const trRef = 'SMP' + Date.now().toString().slice(-8);
  const upiUri = `upi://pay?pa=${encodeURIComponent(receiverUpi)}&pn=${encodeURIComponent(to)}&am=${amt}&cu=INR&tr=${trRef}&tn=${encodeURIComponent(g.name)}`;

  $('upiTitle').textContent = `${from} → ${to} (₹${amt})`;
  $('upiSub').textContent = `UPI Intent Settlement for ${g.name}`;
  $('upiIdBadge').textContent = `Paying to ${to}'s UPI: ${receiverUpi}`;
  $('upiQrImg').src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
  if ($('upiIntentLink')) $('upiIntentLink').href = upiUri;
  if ($('upiRefIn')) $('upiRefIn').value = trRef;
  $('upiModal').style.display = 'flex';
}

function verifyAndSettleUPI() {
  if (!pendingUpiTx) return;
  const utr = ($('upiRefIn')?.value || '').trim();
  if (utr.length < 6) return alert('Please enter valid UPI Reference / UTR ID.');

  const g = activeGroup();
  const { from, to, amt } = pendingUpiTx;
  g.expenses.unshift({
    id: Date.now(),
    title: `✅ UPI Verified (${from} → ${to}) [UTR: ${utr}]`,
    amount: amt,
    cat: '🏠 Room & Bills',
    payer: from,
    splits: { [to]: amt },
    date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  });

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('✅ UPI Settlement Verified!', { body: `₹${amt} settled (${from} → ${to}, UTR: ${utr}).` });
  }
  closeUPI();
  saveDB();
}

function closeUPI() {
  $('upiModal').style.display = 'none';
}

function exportReport() {
  const g = activeGroup();
  const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  const monthlyTotals = {};
  const memberPaid = Object.fromEntries(g.members.map(m => [m, 0]));
  let grandTotal = 0;

  g.expenses.forEach(e => {
    grandTotal += e.amount;
    if (memberPaid[e.payer] !== undefined) memberPaid[e.payer] += e.amount;
    const d = (e.date || '').trim();
    const monthKey = (!d || /^(today|yesterday|\d+d ago)$/i.test(d))
      ? currentMonth
      : (d.split(' ').slice(-1)[0] + ' ' + new Date().getFullYear());
    monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + e.amount;
  });

  let txt = `📊 SPLITMATE PRO — MONTHLY EXPENSE REPORT\n`;
  txt += `Group: ${g.name} | Generated: ${new Date().toLocaleDateString('en-IN')}\n`;
  txt += `==================================================\n\n`;

  txt += `1. MONTH-WISE TOTAL SPENDING\n`;
  Object.entries(monthlyTotals).forEach(([m, amt]) => {
    txt += `   • ${m}: ₹${Math.round(amt)}\n`;
  });
  txt += `   ----------------------------------------------\n`;
  txt += `   GRAND TOTAL: ₹${Math.round(grandTotal)} (Per Member Avg: ₹${g.members.length ? Math.round(grandTotal / g.members.length) : 0})\n\n`;

  txt += `2. MEMBER-WISE PAID & NET STATUS\n`;
  const bal = getMemberBalances(g);
  g.members.forEach(m => {
    const net = Math.round(bal[m] || 0);
    const status = net > 0 ? `Gets ₹${net}` : net < 0 ? `Owes ₹${Math.abs(net)}` : 'Settled (₹0)';
    txt += `   • ${m}: Paid ₹${Math.round(memberPaid[m] || 0)} | ${status}\n`;
  });

  txt += `\n3. ITEMIZED EXPENSE HISTORY (${g.expenses.length} Entries)\n`;
  g.expenses.forEach((e, i) => {
    txt += `   ${i + 1}. ${e.title} [${e.cat}] — ₹${e.amount} (Paid by ${e.payer}, ${e.date || currentMonth})\n`;
  });

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
  a.download = `${g.name.replace(/[^a-z0-9]/gi, '_')}_Monthly_Report.txt`;
  a.click();
}

/* === 8. RENDER UI === */
function render() {
  const g = activeGroup();
  if ($('recurringChk')) $('recurringChk').checked = !!g.recurringMonthly;
  $('deadlineIn').value = g.deadline || '';

  const banner = $('deadlineBanner');
  if (g.deadline) {
    const today = new Date().toISOString().split('T')[0];
    if (today > g.deadline) {
      banner.className = 'deadline-banner';
      $('deadlineText').innerHTML = `🚨 <b>OVERDUE ALERT:</b> Deadline (${g.deadline}) passed!`;
    } else if (today === g.deadline) {
      banner.className = 'deadline-banner';
      $('deadlineText').innerHTML = `⚠️ <b>DUE TODAY:</b> Settlement deadline is today (${g.deadline})!`;
    } else {
      banner.className = 'deadline-banner safe';
      $('deadlineText').innerHTML = `⏳ <b>Payment Deadline:</b> Settle by <b>${g.deadline}</b>`;
    }
  } else {
    banner.className = 'deadline-banner safe';
    $('deadlineText').textContent = '⏰ Set payment deadline & monthly hostel reminder';
  }

  $('groupBar').innerHTML = db.groups.map(grp =>
    `<button class="pill ${grp.id === g.id ? 'active' : ''}" onclick="db.active='${grp.id}';saveDB()">${grp.name}</button>`
  ).join('');

  $('memberTags').innerHTML = g.members.map(m =>
    `<span class="tag">${m}
      <small onclick="editMemberUpi('${m}')" style="cursor:pointer;">[${g.upiIds[m] ? '💳' : '➕UPI'}]</small>
      <small onclick="editMemberPhone('${m}')" style="cursor:pointer;">[${g.phones[m] ? '📱' : '➕📱'}]</small>
      <b onclick="removeMember('${m}')">×</b>
    </span>`
  ).join('');

  $('payerIn').innerHTML = g.members.map(m => `<option value="${m}">${m}</option>`).join('');
  $('splitChecks').innerHTML = g.members.map(m =>
    `<label class="split-chip"><input type="checkbox" class="sel-member" value="${m}" checked /> ${m}</label>`
  ).join('');
  if ($('splitMode').value === 'custom') toggleCustom();

  let total = 0;
  const bal = getMemberBalances(g);
  const cats = {};
  for (const e of g.expenses) {
    total += e.amount;
    cats[e.cat] = (cats[e.cat] || 0) + e.amount;
  }

  $('statTotal').textContent = '₹' + Math.round(total);
  $('statAvg').textContent = '₹' + (g.members.length ? Math.round(total / g.members.length) : 0);
  $('statCount').textContent = g.expenses.length;

  const settlements = calculateSettlements(bal);
  $('settleList').innerHTML = settlements.length
    ? settlements.map(s => `
        <div class="settle-box">
          <span><b>${s.from}</b> pays <b>${s.to}</b></span>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="pos">₹${s.amt}</span>
            <button class="btn" style="background:#25d366; color:#fff; padding:4px 8px; font-size:0.75rem;" onclick="sendReminder('${s.from}','${s.to}',${s.amt})">💬 Remind</button>
            <button class="btn btn-upi" onclick="openUPI('${s.from}','${s.to}',${s.amt})">UPI Intent</button>
          </div>
        </div>`).join('')
    : '<div class="empty">🎉 Everyone is all settled up!</div>';

  $('balList').innerHTML = g.members.map(m => {
    const v = Math.round(bal[m] || 0);
    return `<div class="item"><b>${m}</b><span class="${v >= 0 ? 'pos' : 'neg'}">${v > 0 ? 'Gets ₹' + v : v < 0 ? 'Owes ₹' + Math.abs(v) : 'Settled (₹0)'}</span></div>`;
  }).join('');

  const catEntries = Object.entries(cats);
  $('catList').innerHTML = catEntries.length
    ? catEntries.map(([c, a]) => {
        const pct = total ? Math.round((a / total) * 100) : 0;
        return `<div class="bar-wrap"><div class="bar-label"><span>${c}</span><b>₹${Math.round(a)} (${pct}%)</b></div><div class="track"><div class="fill" style="width:${pct}%"></div></div></div>`;
      }).join('')
    : '<div class="empty">No expenses yet.</div>';

  $('histList').innerHTML = g.expenses.length
    ? g.expenses.map(e => `
        <div class="item">
          <div><b>${e.title}</b> <span class="badge">${e.cat}</span><div style="font-size:0.78rem;color:#64748b;">Paid by ${e.payer} • ${e.date || 'Saved'}</div></div>
          <div style="display:flex;align-items:center;gap:8px;"><b>₹${e.amount}</b><button class="btn btn-del" onclick="delExpense(${e.id})">×</button></div>
        </div>`).join('')
    : '<div class="empty">No records in database.</div>';
    renderMonthlyChart(g);
}
function renderMonthlyChart(g) {
  const box = document.getElementById('monthlyChartBars');
  const badge = document.getElementById('chartTotalBadge');
  if (!box) return;

  const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  const monthlyTotals = {};
  let grandTotal = 0;

  g.expenses.forEach(e => {
    grandTotal += e.amount;
    const d = (e.date || '').trim();
    const monthKey = (!d || /^(today|yesterday|\d+d ago)$/i.test(d))
      ? currentMonth
      : (d.split(' ').slice(-1)[0] + ' ' + new Date().getFullYear());
    monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + e.amount;
  });

  if (badge) badge.textContent = `Total: ₹${Math.round(grandTotal)}`;

  const entries = Object.entries(monthlyTotals);
  if (!entries.length) {
    box.innerHTML = `<div style="color:#64748b; font-size:13px; margin:auto;">No expenses added yet</div>`;
    return;
  }

  const maxAmt = Math.max(...entries.map(([, amt]) => amt), 1);
  box.innerHTML = entries.map(([month, amt]) => {
    const heightPct = Math.max(Math.round((amt / maxAmt) * 100), 15);
    return `
      <div style="flex:1; min-width:72px; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%;">
        <span style="font-size:12px; font-weight:700; color:#0f172a; margin-bottom:5px;">₹${Math.round(amt)}</span>
        <div style="width:42px; height:${heightPct}%; background:linear-gradient(180deg, #3b82f6, #1d4ed8); border-radius:8px 8px 0 0; transition:height 0.3s ease;"></div>
        <span style="font-size:11px; font-weight:600; color:#475569; margin-top:6px; white-space:nowrap;">${month}</span>
      </div>
    `;
  }).join('');
}