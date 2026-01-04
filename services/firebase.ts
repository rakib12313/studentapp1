import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

// Provided configuration
const firebaseConfig = {
  apiKey: "AIzaSyBWsMjj_aCLCop2v8I-ST97D6hVE1aV2Gg",
  authDomain: "examapp1-59270.firebaseapp.com",
  databaseURL: "https://examapp1-59270-default-rtdb.firebaseio.com",
  projectId: "examapp1-59270",
  storageBucket: "examapp1-59270.firebasestorage.app",
  messagingSenderId: "1013120873082",
  appId: "1:1013120873082:web:b83622611c121a2f92c1c3",
  measurementId: "G-FF04K5087Z"
};

// Initialize Firebase (Compat)
const app = firebase.initializeApp(firebaseConfig);

// Compat Auth (Fixes 'no exported member' issues)
export const auth = firebase.auth();

// Modular services (Compat app works with modular services)
export const db = getFirestore(app); 
export const rtdb = getDatabase(app); 

export default app;