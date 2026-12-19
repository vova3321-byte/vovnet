import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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
const auth = getAuth(app);

document.getElementById('loginBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
        window.location.href = 'index.html';
    } catch (e) {
        alert(e.message);
    }
});

document.getElementById('registerBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        window.location.href = 'index.html';
    } catch (e) {
        alert(e.message);
    }
});

document.getElementById('resetBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim();
    if (!email) {
        alert('Введите email, на который зарегистрирован аккаунт.');
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);
        alert('Письмо с инструкцией по сбросу пароля отправлено на ' + email + '. Проверьте почту!');
    } catch (e) {
        alert('Ошибка: ' + e.message);
    }
});
