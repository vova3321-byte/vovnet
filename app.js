import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, runTransaction } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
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

const ONE_CARD_PROMOS = [
    "VOVNETHOVERADMIN",
    "VOVNET1742947",
    "VOVNET826492",
    "VOVNETADMIN",
    "VOVNETHUI",
    "VOVNETOBNOVLENIE",
    "VOVNETPLAY1243"
];

const CASES = [
    { id: "bronze", name: "Бронза", price: 20, type: "rubles", min: 10, max: 35 },
    { id: "silver", name: "Серебро", price: 60, type: "mixed", cardMin: 1, cardMax: 2, rubMin: 40, rubMax: 90 },
    { id: "gold", name: "Золото", price: 130, type: "mixed", cardMin: 1, cardMax: 3, rubMin: 90, rubMax: 180 }
];

let currentUser = null;
let userData = { cards: 0, rubles: 0, owned: [], freeUntil: 0, isPremium: false, usedPromos: [], lastDailyReward: 0, dailyStreak: 0, banned: false, newYearGift: false };
let isLoaded = false;

renderVersions();
renderCases();

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        isLoaded = false;
        loadUserData(user.uid);
    } else {
        isLoaded = false;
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
        if (userData.lastDailyReward === undefined) userData.lastDailyReward = 0;
        if (userData.dailyStreak === undefined) userData.dailyStreak = 0;
        if (userData.banned === undefined) userData.banned = false;
        if (userData.newYearGift === undefined) userData.newYearGift = false;
    } else {
        await setDoc(ref, { cards: 0, rubles: 0, owned: [], email: currentUser.email, isPremium: false, usedPromos: [], lastDailyReward: 0, dailyStreak: 0, banned: false, newYearGift: false });
    }
    isLoaded = true;
    updateUI();

    if (userData.banned) {
        alert('Ваш аккаунт забанен. Обратитесь к администратору.');
    } else if (!userData.newYearGift) {
        await claimNewYearGift();
    }
}

async function claimNewYearGift() {
    try {
        const userRef = doc(db, 'users', currentUser.uid);
        await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(userRef);
            const data = snap.data();
            if (data.newYearGift) return;
            transaction.update(userRef, {
                rubles: (data.rubles || 0) + 10,
                newYearGift: true
            });
        });
        userData.rubles += 10;
        userData.newYearGift = true;
        updateUI();
        alert('🎄 Новогодний подарок: +10 рублей!');
    } catch (e) {
        console.error('Ошибка подарка:', e);
    }
}

function isFreeActive() {
    return userData.freeUntil && Date.now() < userData.freeUntil;
}

function isBanned() {
    return userData.banned === true;
}

function updateUI() {
    document.getElementById('cards').textContent = userData.cards || 0;
    document.getElementById('rubles').textContent = userData.rubles || 0;

    const premiumEl = document.getElementById('premium-status');
    if (premiumEl) {
        premiumEl.textContent = userData.isPremium ? '⭐ PREMIUM' : '';
    }

    const dailyBtn = document.getElementById('dailyBtn');
    if (dailyBtn) dailyBtn.disabled = !isLoaded || isBanned();

    renderVersions();
    renderCases();
    updateDailyButton();
}

function updateDailyButton() {
    const btn = document.getElementById('dailyBtn');
    const timer = document.getElementById('dailyTimer');
    if (!btn || !timer) return;

    if (!isLoaded) {
        btn.disabled = true;
        timer.textContent = 'Загрузка...';
        return;
    }
    if (isBanned()) {
        btn.disabled = true;
        timer.textContent = 'Аккаунт забанен';
        return;
    }

    const now = Date.now();
    const last = userData.lastDailyReward || 0;
    const cooldown = 24 * 60 * 60 * 1000;

    if (now - last < cooldown) {
        const left = cooldown - (now - last);
        const hours = Math.floor(left / (1000 * 60 * 60));
        const mins = Math.floor((left % (1000 * 60 * 60)) / (1000 * 60));
        btn.disabled = true;
        timer.textContent = `Доступно через ${hours} ч ${mins} мин`;
    } else {
        btn.disabled = false;
        timer.textContent = '';
    }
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
            if (!currentUser || !isLoaded) {
                alert('Подождите, данные ещё загружаются...');
                return;
            }
            if (isBanned()) {
                alert('Аккаунт забанен. Действие недоступно.');
                return;
            }
            if (btn.disabled) return;
            btn.disabled = true;

            const id = btn.dataset.id;
            const priceCards = parseInt(btn.dataset.priceCards) || 0;
            const priceRub = parseInt(btn.dataset.priceRub) || 0;

            if (isFreeActive()) {
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
                updateUI();
                alert('Покупка бесплатна по промокоду!');
                btn.disabled = false;
                return;
            }

            if (priceCards === 0 && priceRub === 0) {
                userData.owned.push(id);
                await updateDoc(doc(db, 'users', currentUser.uid), { owned: userData.owned });
                updateUI();
                alert('Версия бесплатна и добавлена в покупки!');
                btn.disabled = false;
                return;
            }

            const canCards = priceCards > 0 && userData.cards >= priceCards;
            const canRub = priceRub > 0 && userData.rubles >= priceRub;

            if (!canCards && !canRub) {
                alert('Недостаточно ни карт, ни рублей');
                btn.disabled = false;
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
                btn.disabled = false;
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
            btn.disabled = false;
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

function renderCases() {
    const container = document.getElementById('cases-list');
    if (!container) return;
    container.innerHTML = '';

    CASES.forEach(c => {
        const div = document.createElement('div');
        div.className = 'version-card';
        div.innerHTML = `
            <h3>${c.name}</h3>
            <p>Цена: ${c.price} руб</p>
            <button class="buy-btn open-case-btn" data-case-id="${c.id}">Открыть</button>
        `;
        container.appendChild(div);
    });

    document.querySelectorAll('.open-case-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!currentUser || !isLoaded) {
                alert('Подождите, данные ещё загружаются...');
                return;
            }
            if (isBanned()) {
                alert('Аккаунт забанен. Действие недоступно.');
                return;
            }
            if (btn.disabled) return;
            btn.disabled = true;

            const caseId = btn.dataset.caseId;
            const c = CASES.find(x => x.id === caseId);
            if (!c) { btn.disabled = false; return; }

            if (userData.rubles < c.price) {
                alert('Недостаточно рублей!');
                btn.disabled = false;
                return;
            }

            userData.rubles -= c.price;

            let rewardText = '';
            if (c.type === 'rubles') {
                const amount = Math.floor(Math.random() * (c.max - c.min + 1)) + c.min;
                userData.rubles += amount;
                rewardText = `+${amount} рублей`;
            } else if (c.type === 'mixed') {
                const isCards = Math.random() < 0.5;
                if (isCards) {
                    const amount = Math.floor(Math.random() * (c.cardMax - c.cardMin + 1)) + c.cardMin;
                    userData.cards += amount;
                    rewardText = `+${amount} карт`;
                } else {
                    const amount = Math.floor(Math.random() * (c.rubMax - c.rubMin + 1)) + c.rubMin;
                    userData.rubles += amount;
                    rewardText = `+${amount} рублей`;
                }
            }

            await updateDoc(doc(db, 'users', currentUser.uid), {
                cards: userData.cards,
                rubles: userData.rubles
            });

            updateUI();
            alert(`Вы открыли кейс «${c.name}» и получили: ${rewardText}`);
            btn.disabled = false;
        });
    });
}

document.getElementById('dailyBtn').addEventListener('click', async () => {
    if (!currentUser || !isLoaded) {
        alert('Подождите, данные ещё загружаются...');
        return;
    }
    if (isBanned()) {
        alert('Аккаунт забанен. Действие недоступно.');
        return;
    }

    const btn = document.getElementById('dailyBtn');
    if (btn.disabled) return;
    btn.disabled = true;

    try {
        const userRef = doc(db, 'users', currentUser.uid);
        let rewardText = '';

        await runTransaction(db, async (transaction) => {
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists()) throw new Error('Пользователь не найден');
            const data = userSnap.data();
            if (data.banned) throw new Error('Аккаунт забанен');

            const now = Date.now();
            const last = data.lastDailyReward || 0;
            const cooldown = 24 * 60 * 60 * 1000;

            if (now - last < cooldown) {
                throw new Error('Награда уже получена! Приходите через 24 часа.');
            }

            const twoDays = 48 * 60 * 60 * 1000;
            let streak = data.dailyStreak || 0;
            if (last > 0 && now - last > twoDays) streak = 0;
            streak += 1;

            let newRubles = (data.rubles || 0) + 5;
            let newCards = data.cards || 0;
            rewardText = '+5 рублей';

            if (streak % 10 === 0) {
                const cards = Math.floor(Math.random() * 3) + 1;
                newCards += cards;
                rewardText += ` и +${cards} карт (юбилей 10 дней!)`;
            }

            transaction.update(userRef, {
                rubles: newRubles,
                cards: newCards,
                lastDailyReward: now,
                dailyStreak: streak
            });
        });

        userData.rubles += 5;
        userData.lastDailyReward = Date.now();
        userData.dailyStreak = (userData.dailyStreak || 0) + 1;
        updateUI();
        alert(`Ежедневная награда: ${rewardText}`);
    } catch (e) {
        alert('Ошибка: ' + e.message);
    } finally {
        btn.disabled = false;
    }
});

document.getElementById('applyPromo').addEventListener('click', async () => {
    if (!currentUser) {
        alert('Войдите в аккаунт, чтобы активировать промокод!');
        return;
    }
    if (!isLoaded) {
        alert('Подождите, данные ещё загружаются...');
        return;
    }
    if (isBanned()) {
        alert('Аккаунт забанен. Действие недоступно.');
        return;
    }

    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    if (!code) return;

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

document.getElementById('tabShop').addEventListener('click', () => {
    document.getElementById('shop').classList.add('active');
    document.getElementById('cases').classList.remove('active');
    document.getElementById('tabShop').classList.add('active');
    document.getElementById('tabCases').classList.remove('active');
});

document.getElementById('tabCases').addEventListener('click', () => {
    document.getElementById('cases').classList.add('active');
    document.getElementById('shop').classList.remove('active');
    document.getElementById('tabCases').classList.add('active');
    document.getElementById('tabShop').classList.remove('active');
});
