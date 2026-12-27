import { useEffect, useState } from 'react';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { app, useEmulator } from '../firebase';

// 설문 결과는 이 로그인으로만 열람된다. 실제 차단은 firestore.rules가 한다.
const auth = getAuth(app);
if (useEmulator) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

export const useSurveyAdmin = () => {
    const [user, setUser] = useState(undefined); // undefined: 확인 중, null: 로그아웃
    useEffect(() => onAuthStateChanged(auth, setUser), []);
    return user;
};

export const loginSurveyAdmin = async (email, password) => {
    try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
        const messages = {
            'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않습니다.',
            'auth/invalid-email': '이메일 형식을 확인해 주세요.',
            'auth/too-many-requests': '로그인 시도가 많아 잠시 막혔습니다. 잠시 후 다시 시도해 주세요.',
            'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
            'auth/configuration-not-found': 'Firebase 로그인이 아직 켜져 있지 않습니다. (Authentication 설정 필요)',
            'auth/operation-not-allowed': 'Firebase 이메일 로그인이 아직 켜져 있지 않습니다.',
        };
        throw new Error(messages[error.code] || `로그인하지 못했습니다. (${error.code})`);
    }
};

export const logoutSurveyAdmin = () => signOut(auth);
