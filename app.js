/* === FIREBASE CONFIGURATION === */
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

/* === Default Demo Groups & Members === */
const SEED_DB = {
  active: 'g1',
  groups: [
    {
      id: 'g1',
      name: '🏠 RIT Hostel Room 122',
      members: ['Piyush', 'Rohan', 'Aman', 'Vikash'],
      expenses: [
        { id: 1, title: 'Chana, Sattu & Fruits', amount: 400, cat: '🛒 Groceries', payer: 'Piyush', splits: { Piyush: 100, Rohan: 100, Aman: 100, Vikash: 100 }, date: 'Today' },
        { id: 2, title: 'Night Canteen Maggi', amount: 240, cat: '🍔 Food & Mess', payer: 'Rohan', splits: { Piyush: 60, Rohan: 60, Aman: 60, Vikash: 60 }, date: 'Yesterday' },
        { id: 3, title: 'Wi-Fi & Extension Board', amount: 800, cat: '🏠 Room & Bills', payer: 'Aman', splits: { Piyush: 200, Rohan: 200, Aman: 200, Vikash: 200 }, date: '2d ago' }
      ]
    },
    {
      id: 'g2',
      name: '🏔️ Dehradun Trip',
      members: ['Piyush', 'Rohan', 'Aman'],
      expenses: [
        { id: 4, title: 'Bus Tickets (Roorkee–DDN)', amount: 450, cat: '🚕 Travel & Cab', payer: 'Piyush', splits: { Piyush: 150, Rohan: 150, Aman: 150 }, date: 'Nov' }
      ]
    }
  ]
};

let currentUser = null;
let db = structuredClone(SEED_DB);

const $ = id => document.getElementById(id);
const activeGroup = () => db.groups.find(g => g.id === db.active) || db.groups[0];

/* === AUTHENTICATION (LOGIN / SIGNUP / LOGOUT) === */
async function handleAuth(mode) {
  const email = $('authEmail').value.trim();
  const pass = $('authPass').value;
  $('authErr').textContent = '';

  if (!email || pass.length < 6) {
    $('authErr').textContent = 'Enter valid email and 6+ character password.';
    return;
  }

  try {
    if (mode === 'signup') {
      await auth.createUserWithEmailAndPassword(email, pass);
    } else {
      await auth.signInWithEmailAndPassword(email, pass);
    }
  } catch (err) {
    $('authErr').textContent = err.message.replace('Firebase:', '').trim();
  }
}

function logoutUser() {
  auth.signOut();
}

auth.onAuthStateChanged(async user => {
  currentUser = user;
  if (user) {
    $('authModal').style.display = 'none';
    $('userBadge').style.display = 'flex';
    $('userEmailText').textContent = '👤 ' + user.email;

    try {
      const docRef = firestore.collection('users').doc(user.uid);
      const snap = await docRef.get();
      if (snap.exists && snap.data().db) {
        db = snap.data().db;
      } else {
        db = structuredClone(SEED_DB);
        await docRef.set({ db, email: user.email });
      }
    } catch (e) {
      console.warn('Firestore fallback to local:', e);
    }
    render();
  } else {
    $('authModal').style.display = 'flex';
    $('userBadge').style.display = 'none';
  }
});

/* === SAVE TO CLOUD DATABASE === */
async function saveDB() {
  render();
  if (currentUser) {
    try {
      await firestore.collection('users').doc(currentUser.uid).set({
        db,
        email: currentUser.email,
        updatedAt: new Date().toISOString()
      });
    } catch (e) {
      console.error('Cloud save error:', e);
    }
  }
}

function resetDemo() {
  db = structuredClone(SEED_DB);
  saveDB();
}

function addGroup() {
  const name = prompt('Enter new group name (e.g., Mussoorie Trip):')?.trim();
  if (!name) return;
  const id = 'g_' + Date.now();
  db.groups.push({ id, name, members: ['Piyush'], expenses: [] });
  db.active = id;
  saveDB();
}

function addMember() {
  const name = $('memberIn').value.trim();
  const g = activeGroup();
  if (!name || g.members.includes(name)) return;
  g.members.push(name);
  $('memberIn').value = '';
  saveDB();
}

function removeMember(name) {
  const g = activeGroup();
  if (g.members.length <= 2) return alert('Minimum 2 members required.');
  g.members = g.members.filter(m => m !== name);
  saveDB();
}
function autoFillBill() {
  const raw = $('billTextIn').value.trim();
  if (!raw) return alert('Paste expenses, e.g., "Hotel 4000, Goa Tour 2500, Khana 1800, Kapde 1200"');

  // Agar comma ya new line se multiple items likhe hain to sabko ek saath add aur split karo
  const parts = raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);

  if (parts.length > 1) {
    const g = activeGroup();
    if (g.members.length < 2) return alert('Ensure at least 2 members.');
    const payer = $('payerIn').value || g.members[0];
    const share = +(1 / g.members.length);
    let addedCount = 0;

    parts.forEach((part, idx) => {
      const numMatch = part.match(/(\d+(\.\d+)?)/);
      if (!numMatch) return;
      const amount = parseFloat(numMatch[1]);
      if (!(amount > 0)) return;

      let title = part
        .replace(/paid|rs\.?|inr|₹|\d+(\.\d+)?|for|to/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      title = title ? title.charAt(0).toUpperCase() + title.slice(1) : 'Expense';

      // Auto-category detection
      let cat = $('catIn').value;
      const lower = title.toLowerCase();
      if (/hotel|room|stay|resort|rent/.test(lower)) cat = 'Stay & Rent';
      else if (/tour|cab|travel|bus|train|flight|auto|petrol|bike/.test(lower)) cat = 'Travel';
      else if (/food|khana|lunch|dinner|breakfast|tea|chai|mess|cafe/.test(lower)) cat = 'Food & Mess';
      else if (/kapde|shop|shopping|market|clothes|mall/.test(lower)) cat = 'Shopping';

      const splits = {};
      const perPerson = +(amount / g.members.length).toFixed(2);
      g.members.forEach(m => splits[m] = perPerson);

      g.expenses.unshift({
        id: Date.now() + idx,
        title,
        amount,
        cat,
        payer,
        splits
      });
      addedCount++;
    });

    if (addedCount > 0) {
      $('billTextIn').value = '';
      saveDB();
      return;
    }
  }

  // Single item ke liye purana auto-fill
  const numMatch = raw.match(/(\d+(\.\d+)?)/);
  if (numMatch) $('amountIn').value = numMatch[1];

  const cleanTitle = raw
    .replace(/paid|rs\.?|inr|₹|\d+(\.\d+)?|for|to/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  $('titleIn').value = cleanTitle ? cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1) : '';
  $('billTextIn').value = '';
}

function toggleCustom() {
  const isCustom = $('splitMode').value === 'custom';
  $('customBox').style.display = isCustom ? 'block' : 'none';
  if (isCustom) {
    $('customBox').innerHTML = activeGroup().members.map(m =>
      `<div class="custom-line"><span>${m}</span><input type="number" class="c-share" data-m="${m}" placeholder="₹0" min="0" /></div>`
    ).join('');
  }
}

function addExpense() {
  const g = activeGroup();
  const title = $('titleIn').value.trim();
  const amount = parseFloat($('amountIn').value);
  const cat = $('catIn').value;
  const payer = $('payerIn').value;

  if (!title || !(amount > 0) || g.members.length < 2) {
    return alert('Please enter title, amount, and ensure at least 2 members.');
  }

  const splits = {};
  if ($('splitMode').value === 'equal') {
    const share = +(amount / g.members.length).toFixed(2);
    g.members.forEach(m => splits[m] = share);
  } else {
    let sum = 0;
    document.querySelectorAll('.c-share').forEach(el => {
      const val = parseFloat(el.value) || 0;
      splits[el.dataset.m] = val;
      sum += val;
    });
    if (Math.abs(sum - amount) > 1) return alert(`Custom split total (₹${sum}) must equal ₹${amount}`);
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

function openUPI(from, to, amt) {
  const upiUri = `upi://pay?pa=9142543943@fam&pn=Piyush&am=${amt}&cu=INR`;
  $('upiTitle').textContent = `${from} → ${to} (₹${amt})`;
  $('upiSub').textContent = `Instant Settlement for ${activeGroup().name}`;
  $('upiQrImg').src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
  $('upiModal').style.display = 'flex';
}

function closeUPI() {
  $('upiModal').style.display = 'none';
}

function exportReport() {
  const g = activeGroup();
  let txt = `SPLITMATE PRO REPORT — ${g.name}\n====================================\n`;
  g.expenses.forEach(e => {
    txt += `• ${e.title} (${e.cat}): ₹${e.amount} | Paid by ${e.payer} [${e.date}]\n`;
  });
  const blob = new Blob([txt], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${g.name.replace(/[^a-z0-9]/gi, '_')}_Report.txt`;
  a.click();
}

function render() {
  const g = activeGroup();
const sampleAmt = g.expenses.length ? g.expenses[g.expenses.length - 1].amount : 500;
if ($('titleIn')) $('titleIn').placeholder = `e.g. Hotel, Food, Cab (${g.name})`;
if ($('billTextIn')) $('billTextIn').placeholder = `Paste e.g. "Paid ${sampleAmt} for ${g.name}"`;
  $('groupBar').innerHTML = db.groups.map(grp =>
    `<button class="pill ${grp.id === g.id ? 'active' : ''}" onclick="db.active='${grp.id}';saveDB()">${grp.name}</button>`
  ).join('');

  $('memberTags').innerHTML = g.members.map(m =>
    `<span class="tag">${m} <b onclick="removeMember('${m}')">×</b></span>`
  ).join('');

  $('payerIn').innerHTML = g.members.map(m => `<option value="${m}">${m}</option>`).join('');
  if ($('splitMode').value === 'custom') toggleCustom();

  let total = 0;
  const bal = Object.fromEntries(g.members.map(m => [m, 0]));
  const cats = {};

  for (const e of g.expenses) {
    total += e.amount;
    cats[e.cat] = (cats[e.cat] || 0) + e.amount;
    if (bal[e.payer] !== undefined) bal[e.payer] += e.amount;
    for (const [m, s] of Object.entries(e.splits)) {
      if (bal[m] !== undefined) bal[m] -= s;
    }
  }

  $('statTotal').textContent = '₹' + Math.round(total);
  $('statAvg').textContent = '₹' + (g.members.length ? Math.round(total / g.members.length) : 0);
  $('statCount').textContent = g.expenses.length;

  const settlements = calculateSettlements(bal);
  $('settleList').innerHTML = settlements.length
    ? settlements.map(s => `
        <div class="settle-box">
          <span><b>${s.from}</b> pays <b>${s.to}</b></span>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="pos">₹${s.amt}</span>
            <button class="btn btn-upi" onclick="openUPI('${s.from}','${s.to}',${s.amt})">UPI QR</button>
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
        const pct = Math.round((a / total) * 100);
        return `<div class="bar-wrap"><div class="bar-label"><span>${c}</span><b>₹${Math.round(a)} (${pct}%)</b></div><div class="track"><div class="fill" style="width:${pct}%"></div></div></div>`;
      }).join('')
    : '<div class="empty">No expenses yet.</div>';

  $('histList').innerHTML = g.expenses.length
    ? g.expenses.map(e => `
        <div class="item">
          <div><b>${e.title}</b> <span class="badge">${e.cat}</span><div style="font-size:0.78rem;color:#64748b;">Paid by ${e.payer} • ${e.date}</div></div>
          <div style="display:flex;align-items:center;gap:8px;"><b>₹${e.amount}</b><button class="btn btn-del" onclick="delExpense(${e.id})">×</button></div>
        </div>`).join('')
    : '<div class="empty">No records in database.</div>';
}