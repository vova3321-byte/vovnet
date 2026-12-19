import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, updateDoc, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFW7Yz7AIuBPKxHrDAaNmIuXDqpoQPxec",
  authDomain: "vovnet-e0369.firebaseapp.com",
  projectId: "vovnet-e0369",
  storageBucket: "vovnet-e0369.firebasestorage.app",
  messagingSenderId: "16085557034",
  appId: "1:16085557034:web:7464337901c8caaa750853",
  measurementId: "G-8EKHYLLV2S"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const ADMIN_EMAIL = "vovabelakov000@gmail.com"; // ЗАМЕНИ НА СВОЙ EMAIL

onAuthStateChanged(auth, (user) => {
    if (!user || user.email !== ADMIN_EMAIL) {
        document.body.innerHTML = "<h1>Доступ запрещён</h1><p>Только для разработчика.</p>";
        return;
    }
    loadUsers();
});

async function loadUsers() {
    const snap = await getDocs(collection(db, 'users'));
    const usersDiv = document.getElementById('users');
    usersDiv.innerHTML = '';
    snap.forEach(docSnap => {
        const u = docSnap.data();
        const div = document.createElement('div');
        div.className = 'version-card';
        div.innerHTML = `
            <p>${u.email || docSnap.id}</p>
            <p>Карты: ${u.cards || 0} | Рубли: ${u.rubles || 0}</p>
            <input type="number" id="addCards_${docSnap.id}" placeholder="Добавить/отнять карты (например -10)">
            <button class="add-cards-btn" data-id="${docSnap.id}">Начислить карты</button>
            <br>
            <input type="number" id="addRubles_${docSnap.id}" placeholder="Добавить/отнять рубли (например -10)">
            <button class="add-rubles-btn" data-id="${docSnap.id}">Начислить рубли</button>
        `;
        usersDiv.appendChild(div);
    });

    document.querySelectorAll('.add-cards-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            const amount = parseInt(document.getElementById(`addCards_${id}`).value);
            if (isNaN(amount) || amount === 0) return;

            const userRef = doc(db, 'users', id);
            const userSnap = await getDoc(userRef);
            const current = userSnap.data().cards || 0;
            const newValue = Math.max(0, current + amount); // не уходим в минус

            await updateDoc(userRef, { cards: newValue });
            loadUsers();
        });
    });

    document.querySelectorAll('.add-rubles-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            const amount = parseInt(document.getElementById(`addRubles_${id}`).value);
            if (isNaN(amount) || amount === 0) return;

            const userRef = doc(db, 'users', id);
            const userSnap = await getDoc(userRef);
            const current = userSnap.data().rubles || 0;
            const newValue = Math.max(0, current + amount); // не уходим в минус

            await updateDoc(userRef, { rubles: newValue });
            loadUsers();
        });
    });
}
