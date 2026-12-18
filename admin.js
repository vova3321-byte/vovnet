import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, updateDoc, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = { const firebaseConfig = {
  apiKey: "AIzaSyBFw7z7AiUBPkxHrDAaNmiUXDqpoQPxec",
  authDomain: "vovnet-e0369.firebaseapp.com",
  projectId: "vovnet-e0369",
  storageBucket: "vovnet-e0369.firebasestorage.app",
  messagingSenderId: "16085557034",
  appId: "1:16085557034:web:7464337901c8caaa750853",
  measurementId: "G-8EKHYLLV2S"
}; };
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Email админа — замени на свой!
const ADMIN_EMAIL = "vovabelakov000@gmail.com";

onAuthStateChanged(auth, (user) => {
    if (!user || user.email !== ADMIN_EMAIL) {
        document.body.innerHTML = "<h1>Доступ запрещён</h1><p>Только для разработчика.</p>";
        return;
    }
    loadUsers();
});
