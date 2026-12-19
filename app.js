import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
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

let currentUser = null;
let userData = { cards: 0, rubles: 0, owned: [], freeUntil: 0 };

renderVersions();

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        loadUserData(user.uid);
    } else {
        document.getElementById('auth-area').innerHTML = '<a href="login.html">Войти</a> | <a href="admin.html">Админ-панель</a>';
        document.getElementById('cards').textContent = '0';
        document.getElementById('rubles').textContent = '0';
    }
});

async function loadUserData(uid) {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
        userData = snap.data();
    } else {
        await setDoc(ref, { cards: 0, rubles: 0, owned: [], email: currentUser.email });
    }
    updateUI();
}

function isFreeActive() {
    return userData.freeUntil && Date.now() < userData.freeUntil;
}

function updateUI() {
    document.getElementById('cards').textContent = userData.cards || 0;
    document.getElementById('rubles').textContent = userData.rubles || 0;
    renderVersions();
}

async function renderVersions() {
    const versionsRef = collection(db, 'versions');
    const snap = await getDocs(versionsRef);
    const versionsDiv = document.getElementById('versions');
    versionsDiv.innerHTML = '';

    snap.forEach(docSnap => {
        const v = docSnap.data();
        const id = docSnap.id;
        const div = document.createElement('div');
        div.className = 'version-card';

        // Цена в рублях (если указана) или картах
        let priceRub = v.priceRubles || 0;
        let priceCards = v.price || 0;

        let priceText;
        if (currentUser && isFreeActive()) {
            priceText = 'Бесплатно (по промокоду)';
        } else {
            if (priceRub > 0) {
                priceText = `${priceRub} руб`;
            } else if (priceCards > 0) {
                priceText = `${priceCards} карт`;
            } else {
                priceText = 'Бесплатно';
            }
        }

        const owned = currentUser && userData.owned && userData.owned.includes(id);
        const canDownload = owned || (currentUser && isFreeActive());

        let buttonHtml;
        if (canDownload) {
            buttonHtml = `<button class="download-btn" data-url="${v.fileUrl || ''}">Скачать</button>`;
        } else {
            buttonHtml = `<button class="buy-btn" data-id="${id}" data-price-rub="${priceRub}" data-price-cards="${priceCards}">Купить</button>`;
        }

        div.innerHTML = `
            <h3>${v.name}</h3>
            <p>Цена: ${priceText}</p>
            ${buttonHtml}
        `;
        versionsDiv.appendChild(div);
    });

    document.querySelectorAll('.buy-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!currentUser) {
                alert('Войдите в аккаунт, чтобы купить!');
                return;
            }

            const id = btn.dataset.id;
            const priceRub = parseInt(btn.dataset.priceRub) || 0;
            const priceCards = parseInt(btn.dataset.priceCards) || 0;

            if (isFreeActive()) {
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
                updateUI();
                alert('Покупка бесплатна по промокоду!');
                return;
            }

            // Покупка за рубли
            if (priceRub > 0) {
                if (userData.rubles >= priceRub) {
                    userData.rubles -= priceRub;
                    userData.owned.push(id);
                    await updateDoc(doc(db, 'users', currentUser.uid), {
                        rubles: userData.rubles,
                        owned: userData.owned
                    });
                    updateUI();
                    alert('Покупка успешна!');
                } else {
                    alert('Недостаточно рублей');
                }
                return;
            }

            // Покупка за карты
            if (priceCards > 0) {
                if (userData.cards >= priceCards) {
                    userData.cards -= priceCards;
                    userData.owned.push(id);
                    await updateDoc(doc(db, 'users', currentUser.uid), {
                        cards: userData.cards,
                        owned: userData.owned
                    });
                    updateUI();
                    alert('Покупка успешна!');
                } else {
                    alert('Недостаточно карт');
                }
                return;
            }

            // Бесплатная версия
            userData.owned.push(id);
            await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
            updateUI();
            alert('Версия бесплатна и добавлена в ваши покупки!');
        });
    });

    document.querySelectorAll('.download-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const url = btn.dataset.url;
            if (url) {
                window.open(url, '_blank');
            } else {
                alert('Ссылка на файл не настроена');
            }
        });
    });
}

document.getElementById('applyPromo').addEventListener('click', async () => {
    if (!currentUser) {
        alert('Войдите в аккаунт, чтобы активировать промокод!');
        return;
    }

    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    if (!code) return;

    if (code === 'VOVNET1233') {
        if (userData.freeUntil && Date.now() < userData.freeUntil) {
            alert('Бесплатный период уже активен!');
            return;
        }
        const freeUntil = Date.now() + 21 * 24 * 60 * 60 * 1000;
        userData.freeUntil = freeUntil;
        await updateDoc(doc(db, 'users', currentUser.uid), { freeUntil });
        updateUI();
        alert('Промокод активирован! 3 недели бесплатного доступа ко всем версиям!');
        return;
    }

    const promoRef = doc(db, 'promocodes', code);
    const snap = await getDoc(promoRef);
    if (!snap.exists()) {
        alert('Промокод не найден');
        return;
    }
    const promo = snap.data();
    if (promo.used) {
        alert('Промокод уже использован');
        return;
    }
    userData.cards += promo.rewardCards || 0;
    userData.rubles += promo.rewardRubles || 0;
    await updateDoc(doc(db, 'users', currentUser.uid), {
        cards: userData.cards,
        rubles: userData.rubles
    });
    await updateDoc(promoRef, { used: true });
    updateUI();
    alert(`Промокод активирован! +${promo.rewardCards} карт, +${promo.rewardRubles} руб.`);
});
