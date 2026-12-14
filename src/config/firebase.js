import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDbbPUuTeW_yqwZgxi5lbMp5BWHonUq-JQ",
  authDomain: "firebaseapp.com",
  projectId: "cityclinic-project",
  storageBucket: "cityclinic-project.firebasestorage.app",
  messagingSenderId: "445845083436",
  appId: "1:445845083436:web:1ae1082dfc486aad154889"
};

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const auth = getAuth(app);
