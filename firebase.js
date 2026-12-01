import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDMWmHKVe8j8ObvfEW0iGTS7yXtfv5_As0",
  authDomain: "invoice-generator-app-2880d.firebaseapp.com",
  projectId: "invoice-generator-app-2880d",
  storageBucket: "invoice-generator-app-2880d.firebasestorage.app",
  messagingSenderId: "214610613540",
  appId: "1:214610613540:web:6cdada8a158a04b62e0fb1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export { collection, addDoc, getDocs, query, orderBy };
