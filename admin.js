import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, updateDoc, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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

const ADMIN_EMAIL = "vovabelakov000@gmail.com";

onAuthStateChanged(auth, (user) => {
    if (!user || user.email !== ADMIN_EMAIL) {
        document.body.innerHTML = "<h1>Доступ запрещён</h1><p>Только для разработчика.</p>";
        return;
    }
    loadUsers();
    loadPromocodes();
});

async function loadUsers() {
    const snap = await getDocs(collection(db, 'users'));
    const usersDiv = document.getElementById('users');
    usersDiv.innerHTML = '';
    snap.forEach(docSnap => {
        const u = docSnap.data();
        const banned = u.banned === true;
        const owned = u.owned || [];
        let ownedHtml = '';
        owned.forEach(id => {
            ownedHtml += `<span>${id} <button class="remove-owned-btn" data-user="${docSnap.id}" data-item="${id}">❌</button></span><br>`;
        });

        const div = document.createElement('div');
        div.className = 'version-card';
        div.innerHTML = `
            <p>${u.email || docSnap.id}</p>
            <p>Карты: ${u.cards || 0} | Рубли: ${u.rubles || 0}</p>
            <p>Статус: ${banned ? '🔴 ЗАБАНЕН' : '🟢 Активен'}</p>
            <input type="number" id="addCards_${docSnap.id}" placeholder="Добавить/отнять карты">
            <button class="add-cards-btn" data-id="${docSnap.id}">Начислить карты</button>
            <br>
            <input type="number" id="addRubles_${docSnap.id}" placeholder="Добавить/отнять рубли">
            <button class="add-rubles-btn" data-id="${docSnap.id}">Начислить рубли</button>
            <br>
            <button class="ban-btn" data-id="${docSnap.id}" data-banned="${banned}">${banned ? 'Разбанить' : 'Забанить'}</button>
            <button class="reset-btn" data-email="${u.email || ''}">🔑 Сбросить пароль</button>
            <div class="owned-list">${ownedHtml}</div>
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
            await updateDoc(userRef, { cards: Math.max(0, current + amount) });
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
            await updateDoc(userRef, { rubles: Math.max(0, current + amount) });
            loadUsers();
        });
    });

    document.querySelectorAll('.ban-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            const banned = btn.dataset.banned === 'true';
            const userRef = doc(db, 'users', id);
            await updateDoc(userRef, { banned: !banned });
            loadUsers();
        });
    });

    document.querySelectorAll('.reset-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const email = btn.dataset.email;
            if (!email) { alert('У этого пользователя нет email.'); return; }
            try {
                await sendPasswordResetEmail(auth, email);
                alert(`Письмо для сброса пароля отправлено на ${email}.`);
            } catch (e) {
                alert('Ошибка: ' + e.message);
            }
        });
    });

    document.querySelectorAll('.remove-owned-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const user = btn.dataset.user;
            const item = btn.dataset.item;
            const userRef = doc(db, 'users', user);
            const userSnap = await getDoc(userRef);
            let owned = userSnap.data().owned || [];
            owned = owned.filter(id => id !== item);
            await updateDoc(userRef, { owned });
            loadUsers();
        });
    });
}

async function loadPromocodes() {
    const snap = await getDocs(collection(db, 'promocodes'));
    const promosDiv = document.getElementById('promocodes');
    if (!promosDiv) return;
    promosDiv.innerHTML = '';
    snap.forEach(docSnap => {
        const p = docSnap.data();
        const div = document.createElement('div');
        div.className = 'version-card';
        div.innerHTML = `
            <p>${docSnap.id} — ${p.type} — ${p.active ? 'ВКЛ' : 'ВЫКЛ'}</p>
            <button class="toggle-promo-btn" data-id="${docSnap.id}" data-active="${p.active}">${p.active ? 'Отключить' : 'Включить'}</button>
        `;
        promosDiv.appendChild(div);
    });
    document.querySelectorAll('.toggle-promo-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            const active = btn.dataset.active === 'true';
            await updateDoc(doc(db, 'promocodes', id), { active: !active });
            loadPromocodes();
        });
    });
}
