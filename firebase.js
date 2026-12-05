import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDe_NKR4scYy9Zm1rdnLHPCaWnvRC2AKZw",
  authDomain: "waffles-mariano-acosta.firebaseapp.com",
  projectId: "waffles-mariano-acosta",
  storageBucket: "waffles-mariano-acosta.firebasestorage.app",
  messagingSenderId: "872705140104",
  appId: "1:872705140104:web:402f6cf9c97fa30d0d863d"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);