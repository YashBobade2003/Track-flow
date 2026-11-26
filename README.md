# TrackFlow — Internship & Job Application Tracker

A zero-build, production-ready Internship & Job Application Tracker built with semantic HTML5, modern CSS3, modular vanilla ES6 JavaScript, and Firebase v10 (Authentication + Cloud Firestore via official modular CDN imports).

## Features

- **Firebase Email/Password Authentication**: Sign up, sign in, sign out, inline validation, password visibility toggle, and mapped Firebase Auth error messages.
- **Per-User Cloud Firestore CRUD**: Real-time `onSnapshot` sync scoped strictly to `auth.currentUser.uid`, supporting adding, editing, inline status updates, and confirmed deletions.
- **Live Analytics**: Automatically computes Total Applications, Active Interviews, Offers, and Response Rate (% of non-Wishlist applications that reached Interview or Offer).
- **Dual Views**: Switch between a sortable/filterable **Table View** and a drag-and-drop **Kanban Board View** (plus accessible quick-move dropdowns).
- **Search, Filters & CSV Export**: Filter by company, role, location, status pills, and work mode, and export the currently filtered view to CSV.

---

## Project Structure

```text
.
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── firebase-config.js
│   ├── auth.js
│   ├── db.js
│   ├── ui.js
│   └── app.js
├── firestore.rules
└── README.md
```

---

## Step-by-Step Setup & Deployment

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. Enter a project name (e.g., `trackflow-app`) and complete the setup wizard.
3. In the project overview, click the **Web (`</>`)** icon to register a new Web App.
4. Copy the `firebaseConfig` object shown on screen.

### 2. Configure `js/firebase-config.js`
Open `js/firebase-config.js` and replace the placeholder strings in `firebaseConfig` with the values from your Firebase Web App:

```javascript
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 3. Enable Email/Password Authentication
1. In the Firebase Console, open **Build → Authentication** and click **Get started**.
2. Under **Sign-in method**, select **Email/Password**.
3. Toggle **Enable** on (leave "Email link (passwordless sign-in)" disabled unless desired) and click **Save**.

### 4. Create Cloud Firestore in Production Mode
1. In the Firebase Console, open **Build → Firestore Database** and click **Create database**.
2. Choose **Start in production mode** and select your preferred Cloud Firestore location.
3. Click **Create**.

### 5. Deploy `firestore.rules`
You can deploy the included owner-only security rules using either the Firebase CLI or the Firebase Console:

**Option A — Firebase CLI:**
```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # Select your project and point rules to firestore.rules
firebase deploy --only firestore:rules
```

**Option B — Firebase Console:**
1. Open **Build → Firestore Database → Rules**.
2. Paste the contents of `firestore.rules` into the editor and click **Publish**.

### 6. Add Authorized Domains for Netlify / Vercel
Firebase Auth blocks sign-in requests from unrecognized domains by default:
1. In the Firebase Console, go to **Build → Authentication → Settings → Authorized domains**.
2. Click **Add domain** and add your production domain (for example, `your-site.netlify.app`, `your-app.vercel.app`, or your custom domain).
3. `localhost` and `127.0.0.1` are already authorized for local development.

### 7. Deploy the Site (Zero Build Step)

**Local Preview:**
Serve the folder with any static server (ES6 modules require HTTP/HTTPS rather than `file://`):
```bash
npx serve .
# or
python3 -m http.server 5500
```

**Deploy to Netlify:**
- Drag and drop the project folder into [Netlify Drop](https://app.netlify.com/drop), or connect your Git repository with **Build command:** *(leave empty)* and **Publish directory:** `.`.

**Deploy to Vercel:**
- Run `npx vercel` in the project directory (or import the repository in Vercel with **Framework Preset:** `Other` and no build command).
