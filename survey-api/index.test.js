// 실행: node --test survey-api/index.test.js  (임시 폴더에서만 시험하고 끝나면 지운다)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'survey-test-'));
const port = 3900 + (process.pid % 90);
let child;
let ip = 1;
const call = async (method, url, { body, cookie, from = '10.0.0.1', type = 'application/json' } = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}/api/survey/${url}`, {
        method,
        headers: { ...(body !== undefined && { 'Content-Type': type }), ...(cookie && { Cookie: cookie }), 'X-Forwarded-For': from },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, data: await res.json(), cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
};
const start = async () => {
    child = spawn(process.execPath, [path.join(__dirname, 'index.js')], { env: { ...process.env, PORT: port, SURVEY_DATA_DIR: dir }, stdio: 'inherit' });
    for (let i = 0; i < 50; i += 1) {
        try { await call('GET', 'health'); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
    }
    throw new Error('서버가 시작되지 않음');
};
const stop = () => new Promise((r) => { child.once('exit', r); child.kill(); });

let n = 0;
const rid = () => String(n += 1).padStart(20, 'A').replace(/0/g, 'z');
const day = 86400000;
let admin;
const post = (url, body = {}) => call('POST', `admin/${url}`, { body, cookie: admin });
const draft = (edition, more = {}) => ({
    year: 2026, edition, title: 't', reportTitle: 'r', host: 'h', sponsor: 's', audience: 'a', minutes: 3, intro: 'i', purpose: 'p', method: 'm',
    targets: { winner: 50, general: 50 }, linkMode: 'both', allowSameDevice: false, q1Text: 'q', commentText: 'c',
    questions: [{ id: 'w2', target: 'winner', scale: 'agree', text: 'w' }, { id: 'g2', target: 'general', scale: 'agree', text: 'g' }, { id: 'c6', target: 'all', scale: 'agree', text: 'c' }, { id: 'c7', target: 'all', scale: 'satisfy', text: 'd' }],
    indicators: { intent: { name: 'i', questionId: 'c6', goal: 60 }, satisfaction: { name: 's', questionId: 'c7', goal: 80 } }, ...more,
});
const answer = (more = {}) => ({ rid: rid(), group: 'winner', answers: { w2: 5, c6: 4, c7: 3 }, comment: '', ...more });
const submit = (body, sid = '2026-9') => call('POST', `s/${sid}/responses`, { body });
const read = async (sid = '2026-9') => (await call('GET', `admin/surveys/${sid}`, { cookie: admin })).data;

test.before(start);
test.after(async () => { await stop(); fs.rmSync(dir, { recursive: true }); });

test('관리자 계정: 확인번호가 있어야 만들고 한 번만 만들 수 있다', async () => {
    assert.equal((await call('GET', 'admin/me')).data.state, 'setup');
    const code = fs.readFileSync(path.join(dir, 'setup-code.txt'), 'utf8');
    const form = { id: 'tester', password: 'test-pass-123' };
    assert.equal((await call('POST', 'admin/setup', { body: { ...form, code: 'x' } })).status, 403);
    assert.equal((await call('POST', 'admin/setup', { body: { ...form, password: 'short', code } })).status, 400);
    const made = await call('POST', 'admin/setup', { body: { ...form, code } });
    assert.equal(made.status, 200);
    admin = made.cookie;
    assert.equal(fs.existsSync(path.join(dir, 'setup-code.txt')), false);
    assert.equal((await call('POST', 'admin/setup', { body: { ...form, code } })).status, 403);
    assert.ok(!fs.readFileSync(path.join(dir, 'admin.json'), 'utf8').includes(form.password));
    assert.equal((await call('GET', 'admin/me', { cookie: admin })).data.state, 'ok');
});

test('로그인 없이는 관리 기능을 쓸 수 없고, 비밀번호를 여러 번 틀리면 막힌다', async () => {
    for (const [m, u] of [['GET', 'surveys'], ['GET', 'surveys/2026-9'], ['POST', 'surveys'], ['POST', 'surveys/2026-9/update'], ['POST', 'surveys/2026-9/status'], ['POST', 'surveys/2026-9/delete'], ['POST', 'surveys/2026-9/exclusion'], ['POST', 'surveys/2026-9/tokens'], ['POST', 'surveys/2026-9/revoke'], ['POST', 'surveys/2026-9/test'], ['POST', 'surveys/2026-9/test-clear']]) {
        assert.equal((await call(m, `admin/${u}`, m === 'POST' ? { body: {} } : {})).status, 401, u);
    }
    const from = `10.1.0.${ip += 1}`;
    const codes = [];
    for (let i = 0; i < 9; i += 1) codes.push((await call('POST', 'admin/login', { from, body: { id: 'tester', password: 'wrong' } })).status);
    assert.deepEqual(codes, [...Array(8).fill(401), 429]);
    const ok = await call('POST', 'admin/login', { from: '10.2.0.1', body: { id: 'tester', password: 'test-pass-123' } });
    assert.equal(ok.status, 200);
    await call('POST', 'admin/logout', { body: {}, cookie: ok.cookie });
    assert.equal((await call('GET', 'admin/me', { cookie: ok.cookie })).data.state, 'login');
});

test('작성중 설문은 공개되지 않고, 기간 안에서만 응답을 받는다', async () => {
    assert.equal((await post('surveys', draft(9))).status, 200);
    assert.equal((await post('surveys', draft(9))).status, 409);
    assert.equal((await call('GET', 's/2026-9')).data.code, 'draft');
    assert.equal((await submit(answer())).status, 403);
    assert.equal((await post('surveys/2026-9/status', { status: 'open' })).status, 400);
    const now = Date.now();
    const period = (a, b) => post('surveys/2026-9/update', { changes: { startAt: new Date(now + a), endAt: new Date(now + b) } });
    assert.equal((await period(day, -day)).status, 400);
    await period(day, 2 * day);
    await post('surveys/2026-9/status', { status: 'open' });
    assert.equal((await submit(answer())).status, 403);
    await period(-2 * day, -day);
    assert.equal((await submit(answer())).status, 403);
    await period(-day, day);
    assert.equal((await submit(answer())).status, 200);
    assert.equal((await call('GET', 'current')).data.id, '2026-9');
    const seen = (await call('GET', 's/2026-9')).data;
    assert.equal(seen.survey.state, 'open');
    assert.ok(!('responses' in seen) && !('indicators' in seen.survey));
});

test('잘못된 응답은 저장하지 않고, 같은 제출은 한 번만 저장한다', async () => {
    const before = (await read()).responses.length;
    const bad = [answer({ group: 'x' }), answer({ answers: { w2: 5, c6: 4 } }), answer({ answers: { w2: 6, c6: 4, c7: 3 } }), answer({ answers: { w2: 5, c6: 4, c7: 3, g2: 1 } }), answer({ answers: { w2: '5', c6: 4, c7: 3 } }), answer({ comment: 'x'.repeat(2001) }), answer({ rid: '../../admin' })];
    for (const b of bad) assert.equal((await submit(b)).status, 400);
    assert.equal((await call('POST', 's/2026-9/responses', { body: answer(), type: 'text/plain' })).status, 415);
    assert.equal((await submit(answer(), '..%2f..')).status, 404);
    const same = answer();
    await Promise.all([submit(same), submit(same), submit(same)]);
    assert.equal((await read()).responses.length, before + 1);
});

test('일회용 링크는 한 번만, 정해진 대상만 쓸 수 있다', async () => {
    await post('surveys/2026-9/tokens', { group: 'winner', count: 3 });
    const [a, b, c] = (await read()).tokens;
    assert.equal((await submit(answer({ token: a.id, group: 'general', answers: { g2: 1, c6: 1, c7: 1 } }))).status, 403);
    const race = await Promise.all([submit(answer({ token: a.id })), submit(answer({ token: a.id }))]);
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await call('GET', `s/2026-9?t=${a.id}`)).data.token.used, true);
    await post('surveys/2026-9/revoke', { id: b.id, revoked: true });
    assert.equal((await submit(answer({ token: b.id }))).status, 403);
    assert.equal((await submit(answer({ token: 'nope' }))).status, 403);
    await post('surveys/2026-9/update', { changes: { linkMode: 'token' } });
    assert.equal((await submit(answer())).status, 403);
    assert.equal((await submit(answer({ token: c.id }))).status, 200);
    await post('surveys/2026-9/update', { changes: { linkMode: 'both' } });
});

test('공개 후 문항·목표는 잠기고, 응답은 사유를 남긴 제외만 된다', async () => {
    for (const changes of [{ questions: draft(9).questions }, { indicators: draft(9).indicators }, { q1Text: 'x' }, { publishedAt: null }, { status: 'draft' }]) {
        assert.notEqual((await post('surveys/2026-9/update', { changes })).status, 200);
    }
    assert.equal((await post('surveys/2026-9/update', { changes: { targets: { winner: 10, general: 20 } } })).status, 200);
    assert.equal((await post('surveys/2026-9/delete')).status, 403);
    const id = (await read()).responses[0].id;
    const act = (excluded, reason) => post('surveys/2026-9/exclusion', { responseId: id, excluded, reason });
    assert.equal((await act(true, ' ')).status, 400);
    assert.equal((await act(true, '중복')).status, 200);
    assert.equal((await act(true, '중복')).status, 409);
    let data = await read();
    assert.deepEqual([data.responses.find((r) => r.id === id).excluded, data.responses.find((r) => r.id === id).excludeReason], [true, '중복']);
    await act(false, '확인');
    data = await read();
    assert.equal(data.responses.find((r) => r.id === id).excluded, false);
    assert.deepEqual(data.audit.filter((x) => x.responseId === id).map((x) => [x.action, x.reason, x.by]), [['exclude', '중복', 'tester'], ['restore', '확인', 'tester']]);
});

test('테스트 응답은 공식 응답과 섞이지 않고, 지워도 공식 응답은 남는다', async () => {
    const before = (await read()).responses.length;
    await post('surveys/2026-9/test', answer());
    let data = await read();
    assert.deepEqual([data.responses.length, data.testResponses.length], [before, 1]);
    await post('surveys/2026-9/test-clear');
    data = await read();
    assert.deepEqual([data.responses.length, data.testResponses.length], [before, 0]);
});

test('동시에 100명이 제출해도 모두 저장되고, 서버를 다시 켜도 자료와 로그인이 남는다', async () => {
    const before = (await read()).responses.length;
    const all = await Promise.all(Array.from({ length: 100 }, () => submit(answer())));
    assert.ok(all.every((r) => r.status === 200));
    await stop();
    await start();
    assert.equal((await read()).responses.length, before + 100);
});
