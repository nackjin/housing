import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBrOCQc8T-7ruDk5by8v5d2GrbnDHSiT_c",
  authDomain: "housing-welfare-116d1.firebaseapp.com",
  projectId: "housing-welfare-116d1",
  storageBucket: "housing-welfare-116d1.firebasestorage.app",
  messagingSenderId: "377342025080",
  appId: "1:377342025080:web:95b8d55aae11637cd87c8d"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Cloud Storage and get a reference to the service
export const storage = getStorage(app);

// 로컬 에뮬레이터로 개발할 때만 사용 (npm run dev:emulator).
// 실제 데이터베이스에 시험 데이터가 섞이지 않게 한다.
export const useEmulator = import.meta.env.DEV && import.meta.env.VITE_FB_EMULATOR === '1';
if (useEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', 8089);
}
