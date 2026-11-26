import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCIJUHVZoZdjo6Dd1__wrWkAbvXNwayZ4M",
  authDomain: "internship-tracker-5ec85.firebaseapp.com",
  projectId: "internship-tracker-5ec85",
  storageBucket: "internship-tracker-5ec85.firebasestorage.app",
  messagingSenderId: "405096976149",
  appId: "1:405096976149:web:d7c34d6e38acea1d21631c"
};

export const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey) &&
  !firebaseConfig.apiKey.startsWith("YOUR_") &&
  Boolean(firebaseConfig.projectId) &&
  !firebaseConfig.projectId.startsWith("YOUR_");

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);