import {
    collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, query, runTransaction,
    serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { requiredIdsOf } from './template.js';

const surveyRef = (sid) => doc(db, 'surveys', sid);
const sub = (sid, name) => collection(db, 'surveys', sid, name);

const toDate = (v) => (v && typeof v.toDate === 'function' ? v.toDate() : null);

const readSurvey = (snap) => {
    const d = snap.data();
    return { ...d, id: snap.id, startAt: toDate(d.startAt), endAt: toDate(d.endAt), publishedAt: toDate(d.publishedAt), createdAt: toDate(d.createdAt) };
};
const readResponse = (snap) => {
    const d = snap.data({ serverTimestamps: 'estimate' });
    return { ...d, id: snap.id, submittedAt: toDate(d.submittedAt) };
};

// 영문·숫자 20자리 난수 (추측 불가능한 링크 번호)
export const randomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let out = '';
    while (out.length < 20) {
        for (const b of crypto.getRandomValues(new Uint8Array(32))) {
            if (b < chars.length * 4 && out.length < 20) out += chars[b % chars.length];
        }
    }
    return out;
};

// ── 응답자 화면 ──────────────────────────────────────────

export const fetchSurvey = async (sid) => {
    const snap = await getDoc(surveyRef(sid));
    return snap.exists() ? readSurvey(snap) : null;
};

export const fetchOpenSurvey = async () => {
    const snap = await getDocs(query(collection(db, 'surveys'), where('status', '==', 'open'), limit(10)));
    const list = snap.docs.map(readSurvey).sort((a, b) => b.startAt - a.startAt);
    const now = new Date();
    return list.find((s) => surveyState(s, now) === 'open') || list[0] || null;
};

export const fetchToken = async (sid, token) => {
    if (!/^[A-Za-z0-9]{10,40}$/.test(token)) return null;
    const snap = await getDoc(doc(db, 'surveys', sid, 'tokens', token));
    return snap.exists() ? snap.data() : null;
};

// draft | upcoming | open | ended | closed
export const surveyState = (s, now = new Date()) => {
    if (s.status !== 'open') return s.status;
    if (now < s.startAt) return 'upcoming';
    if (now > s.endAt) return 'ended';
    return 'open';
};

const responseBody = ({ group, answers, comment, via }) => ({
    group, answers, comment: comment.trim(), via, excluded: false, submittedAt: serverTimestamp(),
});

export const submitResponse = async (sid, rid, { group, answers, comment, token }) => {
    const batch = writeBatch(db);
    batch.set(doc(db, 'surveys', sid, 'responses', token || rid), responseBody({ group, answers, comment, via: token ? 'token' : 'public' }));
    if (token) batch.update(doc(db, 'surveys', sid, 'tokens', token), { usedAt: serverTimestamp() });
    await batch.commit();
};

export const submitTestResponse = (sid, rid, { group, answers, comment }) =>
    setDoc(doc(db, 'surveys', sid, 'testResponses', rid), responseBody({ group, answers, comment, via: 'public' }));

// ── 관리자 ───────────────────────────────────────────────

// firestore.rules 적용 여부. 이 경로는 우리 규칙에서는 누구에게나 막혀 있으므로,
// 읽히면 예전의 열린 규칙이 그대로라는 뜻이다(응답이 외부에 공개될 수 있음).
export const rulesApplied = async () => {
    try {
        await getDoc(doc(db, 'surveys', 'rules-check', 'blocked', 'probe'));
        return false;
    } catch (error) {
        if (error?.code === 'permission-denied') return true;
        throw error;
    }
};

const auditEntry = (user, action, detail) => ({ action, by: user.email, at: serverTimestamp(), ...detail });

export const listSurveys = async () => {
    const snap = await getDocs(collection(db, 'surveys'));
    return snap.docs.map(readSurvey).sort((a, b) => b.year - a.year || b.edition - a.edition);
};

const watch = (ref, read, onData, onError) => onSnapshot(ref, (s) => onData(read(s)), onError);

export const watchSurvey = (sid, onData, onError) =>
    watch(surveyRef(sid), (s) => (s.exists() ? readSurvey(s) : null), onData, onError);

export const watchResponses = (sid, onData, onError, test = false) =>
    watch(sub(sid, test ? 'testResponses' : 'responses'),
        (s) => s.docs.map(readResponse).sort((a, b) => a.submittedAt - b.submittedAt), onData, onError);

export const watchTokens = (sid, onData, onError) =>
    watch(sub(sid, 'tokens'), (s) => s.docs
        .map((d) => ({ ...d.data(), id: d.id, createdAt: toDate(d.data().createdAt), usedAt: toDate(d.data().usedAt) }))
        .sort((a, b) => (a.batch - b.batch) || (a.no - b.no)), onData, onError);

export const watchAudit = (sid, onData, onError) =>
    watch(sub(sid, 'audit'), (s) => s.docs
        .map((d) => { const v = d.data({ serverTimestamps: 'estimate' }); return { ...v, id: d.id, at: toDate(v.at) }; })
        .sort((a, b) => b.at - a.at), onData, onError);

export const createSurvey = async (user, sid, data) => {
    // 같은 연도·회차가 이미 있으면 덮어쓰지 않는다.
    await runTransaction(db, async (tx) => {
        if ((await tx.get(surveyRef(sid))).exists()) throw new Error('같은 연도·회차의 설문이 이미 있습니다.');
        tx.set(surveyRef(sid), {
            ...data, requiredIds: requiredIdsOf(data.questions), status: 'draft',
            startAt: null, endAt: null, publishedAt: null, createdAt: serverTimestamp(),
        });
        tx.set(doc(sub(sid, 'audit')), auditEntry(user, 'create', { detail: data.title }));
    });
};

// changes의 날짜는 Date로 넘긴다. label은 변경이력에 남는 설명.
export const updateSurvey = async (user, sid, changes, label) => {
    const data = { ...changes };
    ['startAt', 'endAt'].forEach((k) => { if (data[k] instanceof Date) data[k] = Timestamp.fromDate(data[k]); });
    if (data.questions) data.requiredIds = requiredIdsOf(data.questions);
    const batch = writeBatch(db);
    batch.update(surveyRef(sid), data);
    batch.set(doc(sub(sid, 'audit')), auditEntry(user, 'settings', { detail: label }));
    await batch.commit();
};

export const setSurveyStatus = async (user, survey, status) => {
    const batch = writeBatch(db);
    const data = { status };
    if (status === 'open' && !survey.publishedAt) data.publishedAt = serverTimestamp();
    batch.update(surveyRef(survey.id), data);
    batch.set(doc(sub(survey.id, 'audit')), auditEntry(user, 'status', { detail: status === 'open' ? '설문 활성화' : '설문 마감' }));
    await batch.commit();
};

export const deleteDraft = (sid) => deleteDoc(surveyRef(sid));

export const setExcluded = async (user, sid, responseId, excluded, reason) => {
    const log = doc(sub(sid, 'audit'));
    const batch = writeBatch(db);
    batch.update(doc(db, 'surveys', sid, 'responses', responseId), { excluded, excludeReason: excluded ? reason : '', lastLogId: log.id });
    batch.set(log, auditEntry(user, excluded ? 'exclude' : 'restore', { responseId, reason }));
    await batch.commit();
};

export const createTokens = async (user, sid, group, count, startNo) => {
    const batch = writeBatch(db);
    const stamp = Date.now();
    for (let i = 0; i < count; i += 1) {
        batch.set(doc(db, 'surveys', sid, 'tokens', randomId()), {
            group, createdAt: serverTimestamp(), usedAt: null, revoked: false, batch: stamp, no: startNo + i,
        });
    }
    batch.set(doc(sub(sid, 'audit')), auditEntry(user, 'tokens', { detail: `일회용 링크 ${count}개 발급` }));
    await batch.commit();
};

export const setTokenRevoked = (sid, token, revoked) =>
    updateDoc(doc(db, 'surveys', sid, 'tokens', token), { revoked });

export const clearTestResponses = async (sid, ids) => {
    for (let i = 0; i < ids.length; i += 400) {
        const batch = writeBatch(db);
        ids.slice(i, i + 400).forEach((id) => batch.delete(doc(db, 'surveys', sid, 'testResponses', id)));
        await batch.commit();
    }
};

export const describeError = (error) => ({
    'permission-denied': '권한이 없습니다. 설문 관리자 계정인지, 보안 규칙이 적용되었는지 확인해 주세요.',
    unavailable: '서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.',
}[error?.code] || error?.message || '알 수 없는 오류가 발생했습니다.');
