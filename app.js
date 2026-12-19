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

// Список промокодов на +1 карту
const ONE_CARD_PROMOS = [
    "VOVNETHOVERADMIN",
    "VOVNET1742947",
    "VOVNET826492",
    "VOVNETADMIN",
    "VOVNETHUI",
    "VOVNETOBNOVLENIE",
    "VOVNETPLAY1243"
];

let currentUser = null;
let userData = { cards: 0, rubles: 0, owned: [], freeUntil: 0, isPremium: false, usedPromos: [] };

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
        if (userData.isPremium === undefined) userData.isPremium = false;
        if (!userData.usedPromos) userData.usedPromos = [];
    } else {
        await setDoc(ref, { cards: 0, rubles: 0, owned: [], email: currentUser.email, isPremium: false, usedPromos: [] });
    }
    updateUI();
}

function isFreeActive() {
    return userData.freeUntil && Date.now() < userData.freeUntil;
}

function updateUI() {
    document.getElementById('cards').textContent = userData.cards || 0;
    document.getElementById('rubles').textContent = userData.rubles || 0;

    const premiumEl = document.getElementById('premium-status');
    if (premiumEl) {
        premiumEl.textContent = userData.isPremium ? '⭐ PREMIUM' : '';
    }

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

        if (v.premiumOnly && (!currentUser || !userData.isPremium)) {
            div.innerHTML = `
                <h3>${v.name}</h3>
                <p>⭐ Только для премиум</p>
            `;
            versionsDiv.appendChild(div);
            return;
        }

        const priceCards = v.price || 0;
        const priceRub = v.priceRubles || 0;

        let priceText;
        if (currentUser && isFreeActive()) {
            priceText = 'Бесплатно (по промокоду)';
        } else if (priceCards === 0 && priceRub === 0) {
            priceText = 'Бесплатно';
        } else {
            const parts = [];
            if (priceCards > 0) parts.push(`${priceCards} карт`);
            if (priceRub > 0) parts.push(`${priceRub} руб`);
            priceText = parts.join(' или ');
        }

        const owned = currentUser && userData.owned && userData.owned.includes(id);
        const canDownload = owned || (currentUser && isFreeActive());

        let buttonHtml;
        if (canDownload) {
            buttonHtml = `<button class="download-btn" data-url="${v.fileUrl || ''}">Скачать</button>`;
        } else {
            buttonHtml = `<button class="buy-btn" data-id="${id}" data-price-cards="${priceCards}" data-price-rub="${priceRub}">Купить</button>`;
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
            const priceCards = parseInt(btn.dataset.priceCards) || 0;
            const priceRub = parseInt(btn.dataset.priceRub) || 0;

            if (isFreeActive()) {
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
                updateUI();
                alert('Покупка бесплатна по промокоду!');
                return;
            }

            if (priceCards === 0 && priceRub === 0) {
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
                updateUI();
                alert('Версия бесплатна и добавлена в покупки!');
                return;
            }

            const canCards = priceCards > 0 && userData.cards >= priceCards;
            const canRub = priceRub > 0 && userData.rubles >= priceRub;

            if (!canCards && !canRub) {
                alert('Недостаточно ни карт, ни рублей');
                return;
            }

            if (canCards && canRub) {
                const choice = confirm(`Купить за ${priceCards} карт? (Отмена — за ${priceRub} руб)`);
                if (choice) {
                    userData.cards -= priceCards;
                } else {
                    userData.rubles -= priceRub;
                }
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), {
                    cards: userData.cards,
                    rubles: userData.rubles,
                    owned: userData.owned
                });
                updateUI();
                alert('Покупка успешна!');
                return;
            }

            if (canCards) {
                userData.cards -= priceCards;
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { cards: userData.cards, owned: userData.owned });
                updateUI();
                alert('Покупка за карты успешна!');
            } else if (canRub) {
                userData.rubles -= priceRub;
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { rubles: userData.rubles, owned: userData.owned });
                updateUI();
                alert('Покупка за рубли успешна!');
            }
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

    // --- Промокод на премиум ---
    if (code === 'VOVNETPREMIUM') {
        if (userData.isPremium) {
            alert('Премиум уже активен!');
            return;
        }
        userData.isPremium = true;
        await updateDoc(doc(db, 'users', currentUser.uid), { isPremium: true });
        updateUI();
        alert('Премиум активирован! Теперь вам доступны все премиум-релизы.');
        return;
    }

    // --- Промокод на 3 недели бесплатно ---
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

    // --- Промокоды на +1 карту ---
    if (ONE_CARD_PROMOS.includes(code)) {
        if (userData.usedPromos && userData.usedPromos.includes(code)) {
            alert('Этот промокод уже использован!');
            return;
        }
        userData.cards += 1;
        if (!userData.usedPromos) userData.usedPromos = [];
        userData.usedPromos.push(code);
        await updateDoc(doc(db, 'users', currentUser.uid), {
            cards: userData.cards,
            usedPromos: userData.usedPromos
        });
        updateUI();
        alert(`Промокод ${code} активирован! +1 карта.`);
        return;
    }

    // --- Обычные промокоды из Firestore ---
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
    await updateDoc(doc(db, 'users', currentUser.uid), { cards: userData.cards, rubles: userData.rubles });
    await updateDoc(promoRef, { used: true });
    updateUI();
    alert(`Промокод активирован! +${promo.rewardCards} карт, +${promo.rewardRubles} руб.`);
});
