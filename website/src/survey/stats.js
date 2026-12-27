// 통계는 저장된 유효응답만으로 계산한다. 보정이나 직접 입력 경로는 두지 않는다.
import { SCALES, questionsFor, questionNo } from './template.js';

export const isPositive = (value) => value >= 4;

// 소수점 첫째 자리 반올림. 나눗셈을 마지막에 한 번만 해서 오차를 막는다.
const ratio1 = (numerator, denominator) =>
    denominator > 0 ? Math.round((numerator * 10) / denominator) / 10 : null;

export const percent = (part, total) => ratio1(part * 100, total);

// 목표달성률 = (긍정 ÷ 유효 × 100) ÷ 목표 × 100. 반올림 전 값으로 계산.
export const attainment = (positive, total, goal) => ratio1(positive * 10000, total * goal);

export const fmtPct = (v) => (v === null || v === undefined ? '-' : `${v.toFixed(1)}%`);
export const fmtAvg = (v) => (v === null || v === undefined ? '-' : v.toFixed(2));

export const validOnly = (responses) => responses.filter((r) => r.excluded !== true);

export const byGroup = (responses, group) =>
    group === 'all' ? responses : responses.filter((r) => r.group === group);

export const questionStats = (question, responses) => {
    const values = responses.map((r) => r.answers?.[question.id]).filter((v) => v >= 1 && v <= 5);
    const n = values.length;
    const positive = values.filter(isPositive).length;
    const sum = values.reduce((a, b) => a + b, 0);
    return {
        n,
        positive,
        positiveRate: percent(positive, n),
        average: n ? Math.round((sum * 100) / n) / 100 : null,
        options: SCALES[question.scale].options.map((o) => {
            const count = values.filter((v) => v === o.value).length;
            return { ...o, count, rate: percent(count, n) };
        }),
    };
};

const measure = (question, responses, goal) => {
    const s = questionStats(question, responses);
    return { n: s.n, positive: s.positive, rate: s.positiveRate, attainment: attainment(s.positive, s.n, goal) };
};

// responses에는 제외 응답이 섞여 있어도 된다. 여기서 한 번 더 걸러낸다.
export const summarize = (survey, responses) => {
    const all = validOnly(responses);
    const winner = byGroup(all, 'winner');
    const general = byGroup(all, 'general');
    const goalCount = survey.targets.winner + survey.targets.general;

    const indicator = (key) => {
        const def = survey.indicators[key];
        const question = survey.questions.find((q) => q.id === def.questionId);
        return {
            ...def,
            question,
            no: questionNo(survey, question),
            all: measure(question, all, def.goal),
            winner: measure(question, winner, def.goal),
            general: measure(question, general, def.goal),
        };
    };

    return {
        counts: { all: all.length, winner: winner.length, general: general.length, excluded: responses.length - all.length },
        goals: { all: goalCount, ...survey.targets },
        participation: {
            all: percent(all.length, goalCount),
            winner: percent(winner.length, survey.targets.winner),
            general: percent(general.length, survey.targets.general),
        },
        intent: indicator('intent'),
        satisfaction: indicator('satisfaction'),
        questions: survey.questions.map((q) => ({
            question: q,
            no: questionNo(survey, q),
            all: questionStats(q, all),
            winner: q.target === 'general' ? null : questionStats(q, winner),
            general: q.target === 'winner' ? null : questionStats(q, general),
        })),
        comments: all.filter((r) => r.comment?.trim()),
        responses: { all, winner, general },
    };
};

export const questionsInFilter = (survey, filter) =>
    filter === 'all' ? survey.questions : questionsFor(survey, filter);
