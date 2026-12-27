// 설문 서버(survey-api, 자체 서버의 /api 폴더)와 통신한다.

// 설문 서버는 자체 서버에만 있다. Vercel 주소나 http로 들어오면 정식 주소로 보낸다.
const SITE = 'https://good1004.aptjob.net';
const { hostname, protocol, pathname, search } = window.location;
const local = hostname === 'localhost' || hostname === '127.0.0.1';
if (hostname.endsWith('.vercel.app')) window.location.replace(SITE + pathname + search);
else if (protocol === 'http:' && !local) window.location.replace(window.location.href.replace(/^http:/, 'https:'));

const request = async (path, body) => {
    let res;
    let data;
    try {
        res = await fetch(`/api/survey/${path}`, body === undefined ? { cache: 'no-store' } : {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
    } catch {
        throw Object.assign(new Error('서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.'), { code: 'network' });
    }
    try { data = await res.json(); } catch {
        // JSON이 아니면 설문 서버(/api)가 응답한 것이 아니다.
        throw Object.assign(new Error('설문 서버가 아직 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.'), { code: 'no-server' });
    }
    if (!res.ok) throw Object.assign(new Error(data.error), { code: data.code });
    return data;
};

const toDate = (v) => (v ? new Date(v) : null);
const readSurvey = (s) => ({ ...s, startAt: toDate(s.startAt), endAt: toDate(s.endAt), publishedAt: toDate(s.publishedAt), createdAt: toDate(s.createdAt) });
const readResponse = (r) => ({ ...r, submittedAt: toDate(r.submittedAt) });

export const describeError = (error) => error?.message || '알 수 없는 오류가 발생했습니다.';

// 제출 한 건의 번호. 통신 오류로 다시 보내도 한 번만 저장되게 한다.
export const randomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    return Array.from(crypto.getRandomValues(new Uint32Array(20)), (n) => chars[n % chars.length]).join('');
};

// draft | upcoming | open | ended | closed
export const surveyState = (s, now = new Date()) => {
    if (s.status !== 'open') return s.status;
    if (now < s.startAt) return 'upcoming';
    return now > s.endAt ? 'ended' : 'open';
};

// ── 응답자 화면 ──────────────────────────────────────────
export const fetchOpenSurveyId = async () => (await request('current')).id;

export const fetchSurvey = async (sid, token) => {
    const data = await request(`s/${encodeURIComponent(sid)}${token ? `?t=${encodeURIComponent(token)}` : ''}`);
    return { survey: readSurvey(data.survey), token: data.token };
};

export const submitResponse = (sid, rid, body) => request(`s/${sid}/responses`, { ...body, rid });

// ── 관리자 로그인 ────────────────────────────────────────
let account; // undefined: 확인 전, { state: 'ok' | 'login' | 'setup', id }
const accountListeners = new Set();
const setAccount = (value) => { account = value; accountListeners.forEach((f) => f(value)); };

export const refreshAccount = async () => setAccount(await request('admin/me'));
export const watchAccount = (listener) => {
    accountListeners.add(listener);
    if (account) listener(account);
    return () => accountListeners.delete(listener);
};
export const loginSurveyAdmin = async (form) => setAccount({ state: 'ok', ...await request('admin/login', form) });
export const setupSurveyAdmin = async (form) => setAccount({ state: 'ok', ...await request('admin/setup', form) });
export const logoutSurveyAdmin = async () => { await request('admin/logout', {}); setAccount({ state: 'login' }); };

// 저장 폴더(api/data)가 웹 주소로 열려 있으면 true. 열려 있으면 관리 화면을 잠근다.
export const dataExposed = async () => {
    const res = await fetch('/api/data/probe.txt', { cache: 'no-store' });
    return (await res.text()).includes('survey-data-is-exposed');
};

const admin = async (path, body) => {
    try { return await request(`admin/${path}`, body); } catch (error) {
        if (error.code === 'login') setAccount({ state: 'login' });
        throw error;
    }
};

// ── 관리자 자료 ──────────────────────────────────────────
export const listSurveys = async () =>
    (await admin('surveys')).surveys.map(readSurvey).sort((a, b) => b.year - a.year || b.edition - a.edition);

export const fetchSurveyData = async (sid) => {
    const d = await admin(`surveys/${encodeURIComponent(sid)}`);
    return {
        survey: readSurvey(d.survey),
        responses: d.responses.map(readResponse),
        testResponses: d.testResponses.map(readResponse),
        tokens: d.tokens,
        audit: d.audit.map((a) => ({ ...a, at: toDate(a.at) })).reverse(),
    };
};

// 화면을 보고 있는 동안 10초마다, 그리고 자료를 바꾼 직후에 다시 불러온다.
const changeListeners = new Set();
export const watchSurveyData = (sid, onData, onError) => {
    let stopped = false;
    let latest = 0;
    const load = async () => {
        const turn = ++latest;
        try {
            const data = await fetchSurveyData(sid);
            if (!stopped && turn === latest) onData(data);
        } catch (error) { if (!stopped && turn === latest) onError(error); }
    };
    const timer = setInterval(() => { if (!document.hidden) load(); }, 10000);
    changeListeners.add(load);
    load();
    return () => { stopped = true; clearInterval(timer); changeListeners.delete(load); };
};

const change = async (sid, action, body = {}) => {
    const result = await admin(`surveys/${sid}/${action}`, body);
    await Promise.all([...changeListeners].map((load) => load()));
    return result;
};

export const createSurvey = (data) => admin('surveys', data);
export const updateSurvey = (sid, changes, label) => change(sid, 'update', { changes, label });
export const setSurveyStatus = (sid, status) => change(sid, 'status', { status });
export const deleteDraft = (sid) => admin(`surveys/${sid}/delete`, {});
export const setExcluded = (sid, responseId, excluded, reason) => change(sid, 'exclusion', { responseId, excluded, reason });
export const createTokens = (sid, group, count) => change(sid, 'tokens', { group, count });
export const setTokenRevoked = (sid, id, revoked) => change(sid, 'revoke', { id, revoked });
export const submitTestResponse = (sid, rid, body) => admin(`surveys/${sid}/test`, { ...body, rid });
export const clearTestResponses = (sid) => change(sid, 'test-clear');
