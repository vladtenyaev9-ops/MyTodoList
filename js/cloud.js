import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  onSnapshot,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getAll,
  getUpdatedAt,
  replaceAll,
  setSyncHook,
} from "./storage.js";
import { renderAll } from "./app.js";

const firebaseConfig = {
  apiKey: "AIzaSyCjaK6nOn1qBg7B0QXL3FNonsoaVcWzk0c",
  authDomain: "my-todo-71475.firebaseapp.com",
  projectId: "my-todo-71475",
  appId: "1:479508239782:web:a1666b609b6083adb5eb67",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let uid = null;
let stopListening = null;
let timer = null;

const push = () => {
  if (!uid) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const data = JSON.parse(JSON.stringify(getAll()));
    setDoc(doc(db, "users", uid), { ...data, updatedAt: getUpdatedAt() }).catch(
      err => console.error("Не удалось отправить в облако:", err.code || err),
    );
  }, 600);
};

setSyncHook(push);

const startSync = () => {
  stopListening = onSnapshot(
    doc(db, "users", uid),
    snap => {
      if (snap.metadata.hasPendingWrites) return; 

      const remote = snap.data();
      if (!remote) {
        push(); 
        return;
      }

      const remoteTime = Number(remote.updatedAt) || 0;
      const local = getUpdatedAt();
      if (remoteTime > local) {
        replaceAll(remote, remoteTime); 
        renderAll();
      } else if (remoteTime < local) {
        push(); 
      }
    },
    err => console.error("Ошибка синхронизации:", err.code || err),
  );
};

const stopSync = () => {
  if (stopListening) stopListening();
  stopListening = null;
  clearTimeout(timer);
};

export const signIn = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const logOut = async () => {
  await signOut(auth);
  replaceAll({}, 0); 
  renderAll();
};

export const watchUser = callback =>
  onAuthStateChanged(auth, user => {
    stopSync();
    uid = user ? user.uid : null;
    if (user) startSync();
    callback(user);
  });
