
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCzGktl8uMeAMaEc6ilnmjmej8AbjV16Dc",
  authDomain: "honeygame.firebaseapp.com",
  projectId: "honeygame",
  storageBucket: "honeygame.firebasestorage.app",
  messagingSenderId: "906366395866",
  appId: "1:906366395866:web:8eb662d13d3245ba250ce3",
  measurementId: "G-NGZ9KNNX48"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
