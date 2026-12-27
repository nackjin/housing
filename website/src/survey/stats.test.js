// 실행: node --test src/survey/stats.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SURVEY, cloneSurvey, commentNo, questionNo, requiredIdsOf, validateSurvey } from './template.js';
import { attainment, percent, summarize, fmtPct } from './stats.js';

const make = (group, c6, c8, extra = {}) => {
    const answers = Object.fromEntries(requiredIdsOf(DEFAULT_SURVEY.questions)[group].map((id) => [id, 3]));
    return { group, answers: { ...answers, c6, c8 }, comment: '', excluded: false, ...extra };
};

test('성과지표를 유효응답만으로 계산한다', () => {
    const rs = [
        make('winner', 5, 5), make('winner', 4, 3), make('winner', 3, 4),
        make('general', 4, 2), make('general', 2, 4),
        make('general', 1, 1, { excluded: true }),
    ];
    const s = summarize(DEFAULT_SURVEY, rs);
    assert.deepEqual(s.counts, { all: 5, winner: 3, general: 2, excluded: 1 });
    assert.equal(s.intent.all.positive, 3);
    assert.equal(s.intent.all.rate, 60);
    assert.equal(s.intent.all.attainment, 100);
    assert.equal(s.satisfaction.winner.rate, 66.7);
    assert.equal(s.satisfaction.general.rate, 50);
    assert.equal(s.satisfaction.all.rate, 60);
    assert.equal(s.satisfaction.all.attainment, 75);
    assert.equal(s.participation.all, 8.3);
});

test('달성률은 100%를 넘을 수 있고 만족도는 100%가 최대다', () => {
    const s = summarize(DEFAULT_SURVEY, [make('winner', 5, 5)]);
    assert.equal(s.satisfaction.all.rate, 100);
    assert.equal(s.satisfaction.all.attainment, 125);
    assert.equal(s.intent.all.attainment, 166.7);
});

test('달성률은 반올림 전 비율로 계산한다', () => {
    assert.equal(percent(5, 6), 83.3);
    assert.equal(attainment(5, 6, 60), 138.9);
    assert.equal(percent(1, 8), 12.5);
    assert.equal(percent(201, 400), 50.3); // 50.25
});

test('응답이 없으면 0%가 아니라 -로 표시한다', () => {
    const s = summarize(DEFAULT_SURVEY, []);
    assert.equal(fmtPct(s.satisfaction.all.rate), '-');
    assert.equal(s.questions[0].all.average, null);
});

test('문항 번호와 필수문항', () => {
    const no = (id) => questionNo(DEFAULT_SURVEY, DEFAULT_SURVEY.questions.find((q) => q.id === id));
    assert.deepEqual(['w2', 'w5', 'g2', 'g5', 'c6', 'c8'].map(no), [2, 5, 2, 5, 6, 8]);
    assert.equal(commentNo(DEFAULT_SURVEY), 9);
    assert.deepEqual(validateSurvey(DEFAULT_SURVEY), []);
});

test('복제하면 회차·연도가 바뀌고 원본은 그대로다', () => {
    const c = cloneSurvey({ ...DEFAULT_SURVEY, status: 'closed', publishedAt: new Date() }, 2027, 10);
    assert.match(c.title, /제10회/);
    assert.match(c.reportTitle, /2027년 제10회/);
    assert.match(c.intro, /제10회/);
    assert.equal(c.publishedAt, undefined);
    c.questions[0].text = 'x';
    assert.notEqual(DEFAULT_SURVEY.questions[0].text, 'x');
});
