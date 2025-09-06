// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCaBfPfQ9aerf4f0YeNTRgB4Rnq6NGU9Gs",
  authDomain: "shipvav3.firebaseapp.com",
  databaseURL: "https://shipvav3-default-rtdb.firebaseio.com",
  projectId: "shipvav3",
  storageBucket: "shipvav3.firebasestorage.app",
  messagingSenderId: "18800363411",
  appId: "1:18800363411:web:385ee487842c66610f4a66",
  measurementId: "G-FFWLHQSQPX"
};


// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getDatabase(app);

export { app, auth, db };
