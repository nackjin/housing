// 설문조사 서버. 외부 패키지 없이 Node.js 기본 기능만 쓴다(node_modules 업로드 불필요).
//
// 저장 위치: data/surveys/{연도-회차}/
//   survey.json          설문 설정
//   responses/{번호}.json 공식 응답. 새로 만들기만 하고 고치거나 지우는 코드는 두지 않는다.
//   test/{번호}.json      테스트 응답 (공식 통계와 분리)
//   tokens.json          일회용 링크 목록. 사용 여부는 같은 번호의 응답 파일이 있는지로 판단한다.
//   audit.jsonl          변경이력. 뒤에 덧붙이기만 한다. 응답 제외 상태도 이 기록에서 계산한다.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA = process.env.SURVEY_DATA_DIR || path.join(__dirname, 'data');
const SURVEYS = path.join(DATA, 'surveys');
const ADMIN_FILE = path.join(DATA, 'admin.json');
const SESSION_FILE = path.join(DATA, 'sessions.json');
const SETUP_FILE = path.join(DATA, 'setup-code.txt');
const SESSION_MS = 12 * 3600 * 1000;
const COOKIE = 'survey_admin';

class HttpError extends Error {
    constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
const fail = (status, message, code) => { throw new HttpError(status, message, code); };

// ── 파일 ────────────────────────────────────────────────
const readJson = (file, fallback) => {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
    return JSON.parse(text);
};
// 쓰다가 멈춰도 원본이 깨지지 않도록 임시 파일에 쓴 뒤 바꿔치기한다.
const writeJson = (file, value) => {
    const temp = `${file}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(value, null, 2));
    fs.renameSync(temp, file);
};
// 이미 있으면 실패한다. 같은 번호로 두 번 저장되는 일을 파일 시스템이 막는다.
const createJson = (file, value) => {
    const fd = fs.openSync(file, 'wx');
    try {
        fs.writeSync(fd, JSON.stringify(value, null, 2));
        fs.fsyncSync(fd);
    } catch (e) {
        fs.closeSync(fd);
        fs.unlinkSync(file);
        throw e;
    }
    fs.closeSync(fd);
};

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
const scrypt = (password, salt) => crypto.scryptSync(password, salt, 64).toString('hex');
const sameText = (a, b) => crypto.timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const randomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < 20; i += 1) out += chars[crypto.randomInt(chars.length)];
    return out;
};

const prepare = () => {
    fs.mkdirSync(SURVEYS, { recursive: true });
    // 관리 화면이 이 파일을 웹 주소로 읽어 본다. 읽히면 data 폴더가 외부에 열려 있다는 뜻.
    const probe = path.join(DATA, 'probe.txt');
    if (!fs.existsSync(probe)) fs.writeFileSync(probe, 'survey-data-is-exposed');
    // 관리자를 처음 만들 때 쓰는 확인번호. FTP로 이 파일을 볼 수 있는 사람만 관리자가 될 수 있다.
    if (!fs.existsSync(ADMIN_FILE) && !fs.existsSync(SETUP_FILE)) fs.writeFileSync(SETUP_FILE, crypto.randomBytes(6).toString('hex'));
};

// ── 설문 자료 ───────────────────────────────────────────
const validSid = (sid) => (/^\d{4}-\d{1,3}$/.test(sid) ? sid : fail(404, '설문을 찾을 수 없습니다.', 'not-found'));
const dirOf = (sid) => path.join(SURVEYS, validSid(sid));
const surveyFile = (sid) => path.join(dirOf(sid), 'survey.json');
const loadSurvey = (sid) => readJson(surveyFile(sid), null) || fail(404, '설문을 찾을 수 없습니다.', 'not-found');
const listSurveys = () => fs.readdirSync(SURVEYS).filter((n) => /^\d{4}-\d{1,3}$/.test(n)).map((n) => readJson(surveyFile(n), null)).filter(Boolean);
const loadTokens = (sid) => readJson(path.join(dirOf(sid), 'tokens.json'), []);
const responseFile = (sid, id, kind) => path.join(dirOf(sid), kind || 'responses', `${id}.json`);

const cache = new Map(); // 응답 파일은 바뀌지 않으므로 한 번 읽은 내용은 기억해 둔다
const loadResponses = (sid, kind) => {
    const dir = path.join(dirOf(sid), kind);
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }
    return names.filter((n) => n.endsWith('.json')).map((n) => {
        const file = path.join(dir, n);
        if (!cache.has(file)) cache.set(file, readJson(file));
        return cache.get(file);
    }).sort((a, b) => (a.submittedAt < b.submittedAt ? -1 : a.submittedAt > b.submittedAt ? 1 : a.id < b.id ? -1 : 1));
};
const loadAudit = (sid) => {
    let text = '';
    try { text = fs.readFileSync(path.join(dirOf(sid), 'audit.jsonl'), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return text.split('\n').filter(Boolean).map((line) => JSON.parse(line));
};
const addAudit = (sid, by, action, detail) => {
    const entry = { id: randomId(), at: new Date().toISOString(), by, action, ...detail };
    fs.appendFileSync(path.join(dirOf(sid), 'audit.jsonl'), `${JSON.stringify(entry)}\n`);
};
const withExclusion = (responses, audit) => {
    const last = new Map();
    audit.forEach((a) => { if (a.responseId) last.set(a.responseId, a); });
    return responses.map((r) => {
        const log = last.get(r.id);
        const excluded = Boolean(log && log.action === 'exclude');
        return { ...r, excluded, excludeReason: excluded ? log.reason : '' };
    });
};

// ── 입력 검사 ───────────────────────────────────────────
const text = (v, max, label) => {
    if (typeof v !== 'string' || v.length > max) fail(400, `${label || '입력값'}을(를) 확인해 주세요.`);
    return v;
};
const integer = (v, min, max, label) => (Number.isInteger(v) && v >= min && v <= max ? v : fail(400, `${label}을(를) 확인해 주세요.`));
const oneOf = (v, list, label) => (list.includes(v) ? v : fail(400, `${label}을(를) 확인해 주세요.`));
const isDate = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

const EDITABLE = {
    title: (v) => text(v, 300, '설문명'),
    reportTitle: (v) => text(v, 300, '보고서 제목'),
    host: (v) => text(v, 100, '주최'),
    sponsor: (v) => text(v, 100, '후원'),
    audience: (v) => text(v, 1000, '조사대상'),
    minutes: (v) => integer(v, 1, 120, '소요시간'),
    intro: (v) => text(v, 5000, '안내문'),
    purpose: (v) => text(v, 1000, '조사목적'),
    method: (v) => text(v, 500, '조사방법'),
    targets: (v) => ({ winner: integer(v && v.winner, 0, 100000, '목표인원'), general: integer(v && v.general, 0, 100000, '목표인원') }),
    linkMode: (v) => oneOf(v, ['public', 'token', 'both'], '참여 방식'),
    allowSameDevice: (v) => Boolean(v),
};
// 한 번 공개하면 바꿀 수 없는 항목 (집계 기준)
const LOCKED = {
    q1Text: (v) => text(v, 500, 'Q1'),
    commentText: (v) => text(v, 500, '주관식 문항'),
    questions: (v) => {
        if (!Array.isArray(v) || v.length < 1 || v.length > 60) fail(400, '문항을 확인해 주세요.');
        const list = v.map((q) => {
            if (!q || !/^[a-z][a-z0-9]{0,20}$/.test(q.id) || !text(q.text, 500, '문항').trim()) fail(400, '문항을 확인해 주세요.');
            return { id: q.id, target: oneOf(q.target, ['winner', 'general', 'all'], '문항 대상'), scale: oneOf(q.scale, ['agree', 'satisfy'], '척도'), text: q.text };
        });
        if (new Set(list.map((q) => q.id)).size !== list.length) fail(400, '문항 번호가 겹칩니다.');
        return list;
    },
    indicators: (v) => {
        const one = (i) => {
            if (!i || !(typeof i.goal === 'number' && i.goal > 0 && i.goal <= 100)) fail(400, '성과지표 목표를 확인해 주세요.');
            return { name: text(i.name, 100, '성과지표명'), questionId: text(i.questionId, 30, '측정문항'), goal: i.goal };
        };
        return { intent: one(v && v.intent), satisfaction: one(v && v.satisfaction) };
    },
};
const checkIndicators = (s) => Object.keys(s.indicators).forEach((k) => {
    if (!s.questions.some((q) => q.id === s.indicators[k].questionId && q.target === 'all')) fail(400, '성과지표의 측정문항은 공통문항이어야 합니다.');
});
const requiredIds = (s, group) => s.questions.filter((q) => q.target === 'all' || q.target === group).map((q) => q.id);

const cleanResponse = (survey, body) => {
    const group = oneOf(body.group, ['winner', 'general'], '응답자 유형');
    const ids = requiredIds(survey, group);
    const given = body.answers && typeof body.answers === 'object' ? body.answers : {};
    if (Object.keys(given).length !== ids.length) fail(400, '응답하지 않은 문항이 있습니다.');
    const answers = {};
    ids.forEach((id) => { answers[id] = integer(Object.prototype.hasOwnProperty.call(given, id) ? given[id] : null, 1, 5, '답변'); });
    return { group, answers, comment: text(body.comment, 2000, '의견').trim() };
};
const validRid = (rid) => (typeof rid === 'string' && /^[A-Za-z0-9]{20}$/.test(rid) ? rid : fail(400, '잘못된 요청입니다.'));

const stateOf = (s) => {
    if (s.status !== 'open') return s.status;
    const now = Date.now();
    return now < Date.parse(s.startAt) ? 'upcoming' : now > Date.parse(s.endAt) ? 'ended' : 'open';
};

// ── 로그인 ──────────────────────────────────────────────
const attempts = new Map(); // 주소별 최근 시도 횟수
const limit = (key, max, windowMs) => {
    const now = Date.now();
    if (attempts.size > 5000) attempts.forEach((v, k) => { if (v.until < now) attempts.delete(k); });
    const a = attempts.get(key);
    if (!a || a.until < now) { attempts.set(key, { count: 1, until: now + windowMs }); return; }
    a.count += 1;
    if (a.count > max) fail(429, '요청이 많아 잠시 막혔습니다. 10분 뒤 다시 시도해 주세요.');
};
// iisnode(enableXFF)가 실제 접속 주소를 맨 뒤에 붙인다.
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').pop().trim();

const sessionToken = (req) => {
    const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([a-f0-9]{64})`));
    return m ? m[1] : null;
};
const currentAdmin = (req) => {
    const token = sessionToken(req);
    if (!token) return null;
    const session = readJson(SESSION_FILE, {})[hash(token)];
    const admin = readJson(ADMIN_FILE, null);
    return session && admin && session.until > Date.now() && session.stamp === admin.salt ? admin.id : null;
};
const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const startSession = (res, admin) => {
    const token = crypto.randomBytes(32).toString('hex');
    const sessions = readJson(SESSION_FILE, {});
    Object.keys(sessions).forEach((k) => { if (sessions[k].until < Date.now()) delete sessions[k]; });
    sessions[hash(token)] = { until: Date.now() + SESSION_MS, stamp: admin.salt };
    writeJson(SESSION_FILE, sessions);
    res.setHeader('Set-Cookie', cookie(token, SESSION_MS / 1000));
};

// ── 요청 처리 ───────────────────────────────────────────
const publicRoutes = {
    'GET health': () => {
        const file = path.join(DATA, 'write-test.tmp');
        fs.writeFileSync(file, 'ok');
        fs.unlinkSync(file);
        return { ok: true, node: process.version, time: new Date().toISOString() };
    },
    'GET current': () => {
        const open = listSurveys().filter((s) => s.status === 'open').sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
        const pick = open.find((s) => stateOf(s) === 'open') || open[0];
        return { id: pick ? pick.id : null };
    },
    'GET s/:sid': ({ sid, query }) => {
        const survey = loadSurvey(sid);
        if (survey.status === 'draft') fail(403, '설문을 준비하고 있습니다.', 'draft');
        const t = query.get('t');
        const token = t ? loadTokens(sid).find((x) => x.id === t) : null;
        const { publishedAt, createdAt, targets, indicators, purpose, method, reportTitle, ...visible } = survey;
        return {
            survey: { ...visible, state: stateOf(survey) },
            token: token ? { group: token.group, revoked: token.revoked, used: fs.existsSync(responseFile(sid, token.id)) } : null,
        };
    },
    'POST s/:sid/responses': ({ sid, body, req }) => {
        limit(`submit:${ipOf(req)}`, 300, 600000);
        const survey = loadSurvey(sid);
        if (stateOf(survey) !== 'open') fail(403, '지금은 설문 기간이 아니어서 응답을 저장하지 못했습니다.', 'closed');
        const submission = validRid(body.rid);
        const clean = cleanResponse(survey, body);
        let id = submission;
        if (body.token) {
            const token = survey.linkMode !== 'public' && loadTokens(sid).find((x) => x.id === body.token);
            if (!token || token.revoked) fail(403, '사용할 수 없는 참여링크입니다.', 'token');
            if (token.group !== 'any' && token.group !== clean.group) fail(403, '참여링크의 대상과 응답자 유형이 다릅니다.', 'token');
            id = token.id;
        } else if (survey.linkMode === 'token') fail(403, '개별 참여링크로 접속해 주세요.', 'token');
        const file = responseFile(sid, id);
        try {
            createJson(file, { id, submission, ...clean, via: body.token ? 'token' : 'public', submittedAt: new Date().toISOString() });
        } catch (e) {
            if (e.code !== 'EEXIST') throw e;
            // 응답이 저장됐는데 통신이 끊겨 같은 제출이 다시 온 경우는 성공으로 처리
            if (readJson(file).submission !== submission) fail(409, '이미 응답이 완료된 참여링크입니다.', 'used');
        }
        return { ok: true };
    },
    'GET admin/me': ({ req }) => {
        const id = currentAdmin(req);
        return { state: id ? 'ok' : fs.existsSync(ADMIN_FILE) ? 'login' : 'setup', id };
    },
    'POST admin/setup': ({ body, req, res }) => {
        limit(`login:${ipOf(req)}`, 8, 600000);
        if (fs.existsSync(ADMIN_FILE)) fail(403, '관리자 계정이 이미 있습니다.');
        const code = fs.readFileSync(SETUP_FILE, 'utf8').trim();
        if (!sameText(text(body.code, 100, '확인번호').trim(), code)) fail(403, '확인번호가 맞지 않습니다.');
        const id = text(body.id, 50, '아이디').trim();
        if (id.length < 3) fail(400, '아이디는 3자 이상으로 정해 주세요.');
        if (text(body.password, 200, '비밀번호').length < 10) fail(400, '비밀번호는 10자 이상으로 정해 주세요.');
        const salt = crypto.randomBytes(16).toString('hex');
        const admin = { id, salt, password: scrypt(body.password, salt) };
        createJson(ADMIN_FILE, admin);
        fs.unlinkSync(SETUP_FILE);
        startSession(res, admin);
        return { id };
    },
    'POST admin/login': ({ body, req, res }) => {
        limit(`login:${ipOf(req)}`, 8, 600000);
        const admin = readJson(ADMIN_FILE, null) || fail(403, '관리자 계정을 먼저 만들어 주세요.');
        const okPassword = sameText(scrypt(text(body.password, 200, '비밀번호'), admin.salt), admin.password);
        if (!sameText(text(body.id, 50, '아이디').trim(), admin.id) || !okPassword) fail(401, '아이디 또는 비밀번호가 맞지 않습니다.', 'bad-login');
        attempts.delete(`login:${ipOf(req)}`);
        startSession(res, admin);
        return { id: admin.id };
    },
    'POST admin/logout': ({ req, res }) => {
        const token = sessionToken(req);
        const sessions = readJson(SESSION_FILE, {});
        if (token && sessions[hash(token)]) { delete sessions[hash(token)]; writeJson(SESSION_FILE, sessions); }
        res.setHeader('Set-Cookie', cookie('', 0));
        return { ok: true };
    },
};

const adminRoutes = {
    'GET admin/surveys': () => ({ surveys: listSurveys() }),
    'POST admin/surveys': ({ body, by }) => {
        const year = integer(body.year, 2020, 2100, '연도');
        const edition = integer(body.edition, 1, 200, '회차');
        const survey = { id: `${year}-${edition}`, year, edition };
        const fields = { ...EDITABLE, ...LOCKED };
        Object.keys(fields).forEach((k) => { survey[k] = fields[k](body[k]); });
        checkIndicators(survey);
        Object.assign(survey, { status: 'draft', startAt: null, endAt: null, publishedAt: null, createdAt: new Date().toISOString() });
        const dir = dirOf(survey.id);
        ['responses', 'test'].forEach((n) => fs.mkdirSync(path.join(dir, n), { recursive: true }));
        try { createJson(surveyFile(survey.id), survey); } catch (e) { if (e.code === 'EEXIST') fail(409, '같은 연도·회차의 설문이 이미 있습니다.'); throw e; }
        addAudit(survey.id, by, 'create', { detail: survey.title });
        return { id: survey.id };
    },
    'GET admin/surveys/:sid': ({ sid }) => {
        const survey = loadSurvey(sid);
        const audit = loadAudit(sid);
        return {
            survey,
            audit,
            responses: withExclusion(loadResponses(sid, 'responses'), audit),
            testResponses: loadResponses(sid, 'test'),
            tokens: loadTokens(sid).map((t) => ({ ...t, used: fs.existsSync(responseFile(sid, t.id)) })),
        };
    },
    'POST admin/surveys/:sid/update': ({ sid, body, by }) => {
        const survey = loadSurvey(sid);
        const changes = body.changes || {};
        Object.keys(changes).forEach((k) => {
            if (EDITABLE[k]) survey[k] = EDITABLE[k](changes[k]);
            else if (LOCKED[k]) {
                if (survey.publishedAt) fail(403, '이미 공개한 설문의 문항과 성과지표 목표는 바꿀 수 없습니다.');
                survey[k] = LOCKED[k](changes[k]);
            } else if (k === 'startAt' || k === 'endAt') survey[k] = isDate(changes[k]) ? new Date(changes[k]).toISOString() : fail(400, '조사기간을 확인해 주세요.');
            else fail(400, `바꿀 수 없는 항목입니다. (${k})`);
        });
        if (survey.startAt && !(Date.parse(survey.endAt) > Date.parse(survey.startAt))) fail(400, '종료일시는 시작일시보다 늦어야 합니다.');
        checkIndicators(survey);
        writeJson(surveyFile(sid), survey);
        addAudit(sid, by, 'settings', { detail: text(body.label || '설정 변경', 500) });
        return { ok: true };
    },
    'POST admin/surveys/:sid/status': ({ sid, body, by }) => {
        const survey = loadSurvey(sid);
        const status = oneOf(body.status, ['open', 'closed'], '상태');
        if (status === 'open' && !(survey.startAt && survey.endAt)) fail(400, '조사기간을 먼저 저장해 주세요.');
        if (status === 'closed' && !survey.publishedAt) fail(400, '아직 공개하지 않은 설문입니다.');
        survey.status = status;
        if (!survey.publishedAt) survey.publishedAt = new Date().toISOString();
        writeJson(surveyFile(sid), survey);
        addAudit(sid, by, 'status', { detail: status === 'open' ? '설문 활성화' : '설문 마감' });
        return { ok: true };
    },
    'POST admin/surveys/:sid/delete': ({ sid }) => {
        if (loadSurvey(sid).publishedAt) fail(403, '공개한 적이 있는 설문은 삭제할 수 없습니다.');
        fs.rmSync(dirOf(sid), { recursive: true });
        cache.clear();
        return { ok: true };
    },
    'POST admin/surveys/:sid/exclusion': ({ sid, body, by }) => {
        loadSurvey(sid);
        const id = validRid(body.responseId);
        const target = withExclusion(loadResponses(sid, 'responses'), loadAudit(sid)).find((r) => r.id === id) || fail(404, '응답을 찾을 수 없습니다.');
        const reason = text(body.reason, 300, '사유').trim() || fail(400, '사유를 입력해 주세요.');
        if (typeof body.excluded !== 'boolean' || target.excluded === body.excluded) fail(409, '이미 처리된 응답입니다. 화면을 새로 고쳐 주세요.');
        addAudit(sid, by, body.excluded ? 'exclude' : 'restore', { responseId: id, reason });
        return { ok: true };
    },
    'POST admin/surveys/:sid/tokens': ({ sid, body, by }) => {
        loadSurvey(sid);
        const group = oneOf(body.group, ['winner', 'general', 'any'], '대상');
        const count = integer(body.count, 1, 200, '개수');
        const tokens = loadTokens(sid);
        const start = tokens.reduce((m, t) => Math.max(m, t.no), 0);
        for (let i = 1; i <= count; i += 1) tokens.push({ id: randomId(), no: start + i, group, revoked: false });
        writeJson(path.join(dirOf(sid), 'tokens.json'), tokens);
        addAudit(sid, by, 'tokens', { detail: `일회용 링크 ${count}개 발급` });
        return { ok: true };
    },
    'POST admin/surveys/:sid/revoke': ({ sid, body, by }) => {
        const tokens = loadTokens(sid);
        const token = tokens.find((t) => t.id === body.id) || fail(404, '링크를 찾을 수 없습니다.');
        token.revoked = Boolean(body.revoked);
        writeJson(path.join(dirOf(sid), 'tokens.json'), tokens);
        addAudit(sid, by, 'tokens', { detail: `일회용 링크 ${token.no}번 ${token.revoked ? '사용 중지' : '다시 사용'}` });
        return { ok: true };
    },
    'POST admin/surveys/:sid/test': ({ sid, body }) => {
        const survey = loadSurvey(sid);
        const id = validRid(body.rid);
        createJson(responseFile(sid, id, 'test'), { id, ...cleanResponse(survey, body), via: 'public', submittedAt: new Date().toISOString() });
        return { ok: true };
    },
    'POST admin/surveys/:sid/test-clear': ({ sid }) => {
        loadSurvey(sid);
        loadResponses(sid, 'test').forEach((r) => { const f = responseFile(sid, r.id, 'test'); fs.unlinkSync(f); cache.delete(f); });
        return { ok: true };
    },
};

const matchRoute = (routes, method, pathname) => {
    const parts = pathname.split('/');
    for (const key of Object.keys(routes)) {
        const [m, pattern] = key.split(' ');
        const want = pattern.split('/');
        if (m === method && want.length === parts.length && want.every((w, i) => w === ':sid' || w === parts[i])) {
            return { handler: routes[key], sid: parts[want.indexOf(':sid')] };
        }
    }
    return null;
};

const readBody = (req) => new Promise((resolve, reject) => {
    // 다른 사이트의 양식 전송을 막는다 (JSON 요청만 허용)
    if (!/^application\/json/.test(req.headers['content-type'] || '')) { reject(new HttpError(415, '잘못된 요청입니다.')); return; }
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 200000) { reject(new HttpError(413, '내용이 너무 깁니다.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
        try {
            const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            if (!v || typeof v !== 'object') throw new Error('not object');
            resolve(v);
        } catch (e) { reject(new HttpError(400, '잘못된 요청입니다.')); }
    });
    req.on('error', reject);
});

const handle = async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const pathname = url.pathname.replace(/^\/api\/survey\//, '').replace(/\/$/, '');
    prepare();
    const open = matchRoute(publicRoutes, req.method, pathname);
    const route = open || matchRoute(adminRoutes, req.method, pathname) || fail(404, '주소를 찾을 수 없습니다.', 'not-found');
    const by = open ? null : currentAdmin(req) || fail(401, '로그인이 필요합니다.', 'login');
    const body = req.method === 'POST' ? await readBody(req) : null;
    return route.handler({ sid: route.sid, query: url.searchParams, body, by, req, res });
};

const server = http.createServer((req, res) => {
    const send = (status, value) => {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(JSON.stringify(value));
    };
    handle(req, res).then((value) => send(200, value)).catch((e) => {
        if (e instanceof HttpError) { send(e.status, { error: e.message, code: e.code }); return; }
        console.error(new Date().toISOString(), req.method, req.url.split('?')[0], e);
        const denied = e.code === 'EPERM' || e.code === 'EACCES';
        send(500, { error: denied ? '서버에 자료를 저장할 권한이 없습니다. (api\\data 폴더 쓰기 권한 필요)' : '서버에서 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.', code: denied ? 'no-write' : 'server' });
    });
});

server.listen(process.env.PORT || 3010);
