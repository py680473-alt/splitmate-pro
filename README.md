# SplitMate Pro
Smart Expense Splitter for Hostels & Trips.

### Team Members:
- Piyush Raj
- Keshav Chaudhary
- Ashutosh Anand
- Sayan Mridha

💸 SplitMate Pro

SplitMate Pro is a lightweight, Progressive Web App (PWA) built for hostel roommates, travel groups, and shared households to track expenses, split bills fairly, and settle dues instantly via UPI Intent and WhatsApp reminders.

🔗 Live Demo: SplitMate Pro on GitHub Pages

✨ Key Features

👥 Multi-Group & Member Management: Create dedicated groups (e.g., Hostel Room, Weekend Trip), add/remove members with safety balance checks, and store member UPI IDs and WhatsApp numbers.

🧾 Smart Bill Splitting & Receipt OCR:

Split expenses equally, selectively (only participating members), or via custom amounts.

Bulk & Natural Language Auto-Fill: Paste text like "Hotel 4000, Food 1200, Cab 800" to automatically categorize and split multiple expenses at once.

Receipt Scanner (Tesseract.js): Scan physical bills/receipts directly from your device to auto-populate expense entries.

⚡ Minimum-Transaction Smart Settlements: Uses a greedy debt-simplification algorithm to calculate the fewest possible transfers needed to settle all balances.

📲 One-Tap UPI Intent & UTR Verification: Generates dynamic UPI payment links (upi://pay) and scannable QR codes with transaction reference (UTR) tracking.

💬 Automated WhatsApp Payment Reminders: Sends pre-formatted payment reminders with exact pending amounts, deadlines, and receiver UPI IDs directly via WhatsApp (wa.me).

🔄 Real-Time Cloud Sync & Live Rooms:

Authenticated user cloud backup powered by Firebase Auth & Cloud Firestore.

Live Room Codes (HK-XXXX): Share a 4-digit room code so group members can collaborate on the same ledger in real time without account friction.

📊 Visual Analytics & Statements:

Interactive category breakdown donut chart and member Paid vs. Fair Share comparison bars.

Printable/viewable Group Statement Modal and downloadable .txt monthly expense reports.

📱 PWA & Push Alerts: Installable on Android, iOS, and Desktop with offline fallback and monthly recurring bill reminders.

🛠️ Tech Stack

Frontend: Vanilla HTML5, CSS3, ES6+ JavaScript (Zero build-step architecture)

Backend & Sync: Firebase Authentication & Cloud Firestore

OCR Engine: Tesseract.js

Payments & Sharing: UPI Deep Linking (upi://pay), QR Server API, WhatsApp Web API (wa.me)

Offline & Installability: Web App Manifest + Service Worker (sw.js)

🚀 Getting Started

1. Clone the Repository

git clone https://github.com/py680473-alt/splitmate-pro.git
cd splitmate-pro


2. Configure Firebase

Create a project in the Firebase Console.

Enable Authentication (Email/Password sign-in provider).

Enable Cloud Firestore and configure security rules for users/{uid} and liveRooms/{roomCode}.

Replace the firebaseConfig object in your script with your own project credentials:

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};


3. Run Locally

Because Service Workers and ES features require an HTTP server, run any local static server:

# Using Python
python3 -m http.server 8080

# Or using Node.js (npx)
npx serve .


Open http://localhost:8080 in your browser.

🔒 Recommended Firestore Security Rules

To protect user data while allowing Live Room collaboration, apply the following rules in your Firebase Console:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /liveRooms/{roomCode} {
      allow read, write: if request.resource.data.keys().hasAll(['group', 'updatedAt']);
    }
  }
}


📂 Project Structure

splitmate-pro/
├── index.html      # Main UI layout, modals, and charts
├── style.css       # Responsive styling and theme variables
├── app.js          # Core logic (Firebase sync, OCR, settlements, UPI, Live Rooms)
├── sw.js           # Service worker for PWA offline caching
├── manifest.json   # PWA metadata and app icons
└── README.md       # Project documentation


📄 License

This project is open-source and available under the MIT License.
