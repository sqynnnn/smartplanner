
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCHSLPFkIS63263-TH8FHrf3g5cOZpv3sI",
  authDomain: "smartplanner-c563b.firebaseapp.com",
  projectId: "smartplanner-c563b",
  storageBucket: "smartplanner-c563b.firebasestorage.app",
  messagingSenderId: "235020244906",
  appId: "1:235020244906:web:233ffe2d9ea90c08f87dd3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
