import { initializeApp } from "firebase/app";

import {
  getAuth,
} from "firebase/auth";

import {
  getFirestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC04LdQvnPDEndHIMGSpF7uijwVSQ_R7c8",
  authDomain: "mediflow-7c78b.firebaseapp.com",
  projectId: "mediflow-7c78b",
  storageBucket: "mediflow-7c78b.firebasestorage.app",
  messagingSenderId: "403976195770",
  appId: "1:403976195770:web:bcf9d433da7e120c3ebc83",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);