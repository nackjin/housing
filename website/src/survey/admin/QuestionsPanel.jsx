import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Field, Section, btn, btnDanger, btnPlain, btnPrimary, input } from './ui';
import { DEFAULT_SURVEY, SCALES, questionNo, validateSurvey } from '../template.js';
import { describeError, updateSurvey } from '../api';

const TARGETS = [['winner', '수상자 전용문항'], ['general', '일반 참가자 전용문항'], ['all', '공통문항']];
const LOCKED = ['q1Text', 'commentText', 'questions', 'indicators'];
const TEXTS = ['title', 'reportTitle', 'host', 'sponsor', 'audience', 'minutes', 'intro', 'purpose', 'method', 'targets'];
const pick = (s, keys) => structuredClone(Object.fromEntries(keys.map((k) => [k, s[k] ?? DEFAULT_SURVEY[k]])));

const QuestionsPanel = ({ user, survey }) => {
    const locked = Boolean(survey.publishedAt);
    const [form, setForm] = useState(() => pick(survey, [...TEXTS, ...LOCKED]));
    const [state, setState] = useState({ busy: false, message: '', errors: [] });

    const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setState((s) => ({ ...s, message: '' })); };
    const setQuestion = (id, p) => set('questions', form.questions.map((q) => (q.id === id ? { ...q, ...p } : q)));
    const move = (q, dir) => {
        const list = [...form.questions];
        const peers = list.filter((x) => x.target === q.target);
        const other = peers[peers.indexOf(q) + dir];
        if (!other) return;
        const [a, b] = [list.indexOf(q), list.indexOf(other)];
        [list[a], list[b]] = [list[b], list[a]];
        set('questions', list);
    };
    const add = (target) => {
        const item = { id: `q${Date.now().toString(36)}`, target, scale: 'agree', text: '' };
        // 공통문항은 항상 전용문항 뒤에 온다.
        const order = (q) => TARGETS.findIndex(([t]) => t === q.target);
        set('questions', [...form.questions, item].sort((a, b) => order(a) - order(b)));
    };
    const setIndicator = (key, p) => set('indicators', { ...form.indicators, [key]: { ...form.indicators[key], ...p } });

    const save = async (e) => {
        e.preventDefault();
        const data = { ...form, minutes: Number(form.minutes) || 1, targets: { winner: Number(form.targets.winner), general: Number(form.targets.general) } };
        data.indicators = Object.fromEntries(Object.entries(form.indicators).map(([k, v]) => [k, { ...v, goal: Number(v.goal) }]));
        const errors = validateSurvey(data);
        if (errors.length) { setState({ busy: false, message: '', errors }); return; }
        if (locked) LOCKED.forEach((k) => delete data[k]);
        setState({ busy: true, message: '', errors: [] });
        try {
            const t = data.targets;
            const old = survey.targets;
            const changed = Object.keys(data).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(survey[k]));
            const targetNote = t.winner !== old.winner || t.general !== old.general
                ? ` (목표인원 수상자 ${old.winner}→${t.winner}, 일반 ${old.general}→${t.general})` : '';
            if (changed.length) await updateSurvey(user, survey.id, data, `문안·목표 수정${targetNote}`);
            setState({ busy: false, message: '저장했습니다.', errors: [] });
        } catch (error) { setState({ busy: false, message: '', errors: [describeError(error)] }); }
    };

    const text = (key, label, rows) => (
        <Field label={label}>{rows
            ? <textarea rows={rows} className={input} value={form[key]} onChange={(e) => set(key, e.target.value)} />
            : <input className={input} value={form[key]} onChange={(e) => set(key, e.target.value)} />}</Field>
    );
    const common = form.questions.filter((q) => q.target === 'all');

    return (
        <form onSubmit={save}>
            {locked && <p className="mb-6 p-4 rounded-lg bg-sky-50 text-sky-950">이미 공개한 설문이라 문항과 성과지표 목표는 바꿀 수 없습니다. 집계 기준이 중간에 달라지는 것을 막기 위해서입니다. 안내문, 보고서 문구, 목표인원은 바꿀 수 있습니다.</p>}
            <Section title="목표 응답인원" description="실제 응답인원과 따로 표시되며, 바꾸면 변경이력에 남습니다.">
                <div className="grid sm:grid-cols-3 gap-4 max-w-2xl">
                    {[['winner', '수상자'], ['general', '일반 참가자']].map(([k, label]) => (
                        <Field key={k} label={`${label} (명)`}><input type="number" min="0" required className={input} value={form.targets[k]} onChange={(e) => set('targets', { ...form.targets, [k]: e.target.value })} /></Field>
                    ))}
                    <Field label="합계"><output className="block py-2 text-xl font-bold">{Number(form.targets.winner) + Number(form.targets.general)}명</output></Field>
                </div>
            </Section>

            <Section title="핵심 성과지표">
                <fieldset disabled={locked} className="space-y-4">
                    {Object.entries(form.indicators).map(([key, ind]) => (
                        <div key={key} className="grid md:grid-cols-[1fr_1.6fr_8rem] gap-4">
                            <Field label="성과지표명"><input className={input} value={ind.name} onChange={(e) => setIndicator(key, { name: e.target.value })} /></Field>
                            <Field label="측정문항 (공통문항)">
                                <select className={input} value={ind.questionId} onChange={(e) => setIndicator(key, { questionId: e.target.value })}>
                                    {!common.some((q) => q.id === ind.questionId) && <option value={ind.questionId}>문항을 선택해 주세요</option>}
                                    {common.map((q) => <option key={q.id} value={q.id}>Q{questionNo(form, q)}. {q.text}</option>)}
                                </select>
                            </Field>
                            <Field label="목표 (%)"><input type="number" min="1" max="100" step="0.1" className={input} value={ind.goal} onChange={(e) => setIndicator(key, { goal: e.target.value })} /></Field>
                        </div>
                    ))}
                </fieldset>
            </Section>

            <Section title="설문문항" description="Q1은 응답자 유형, 마지막 문항은 자유의견(선택응답)으로 고정됩니다. 나머지는 모두 필수응답입니다.">
                <fieldset disabled={locked} className="space-y-8">
                    {text('q1Text', 'Q1. 응답자 유형 질문')}
                    {TARGETS.map(([target, label]) => (
                        <div key={target}>
                            <h3 className="font-bold text-lg mb-3">{label}</h3>
                            <ol className="space-y-3">
                                {form.questions.filter((q) => q.target === target).map((q, i, peers) => (
                                    <li key={q.id} className="grid md:grid-cols-[3rem_1fr_11rem_auto] gap-2 items-start">
                                        <span className="font-bold text-teal-700 pt-2">Q{questionNo(form, q)}</span>
                                        <textarea aria-label={`${label} Q${questionNo(form, q)} 내용`} rows={2} className={input} value={q.text} onChange={(e) => setQuestion(q.id, { text: e.target.value })} />
                                        <select aria-label="응답 척도" className={input} value={q.scale} onChange={(e) => setQuestion(q.id, { scale: e.target.value })}>
                                            {Object.entries(SCALES).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
                                        </select>
                                        {!locked && (
                                            <span className="flex">
                                                <button type="button" aria-label="위로" disabled={i === 0} className={`${btn} px-2`} onClick={() => move(q, -1)}><ArrowUp size={18} /></button>
                                                <button type="button" aria-label="아래로" disabled={i === peers.length - 1} className={`${btn} px-2`} onClick={() => move(q, 1)}><ArrowDown size={18} /></button>
                                                <button type="button" aria-label="문항 삭제" className={`${btnDanger} px-2`} onClick={() => set('questions', form.questions.filter((x) => x.id !== q.id))}><Trash2 size={18} /></button>
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ol>
                            {!locked && <button type="button" className={`${btnPlain} mt-3`} onClick={() => add(target)}><Plus size={18} />문항 추가</button>}
                        </div>
                    ))}
                    {text('commentText', '마지막 문항. 자유의견 질문', 2)}
                </fieldset>
            </Section>

            <Section title="설문 안내와 보고서 문구">
                <div className="space-y-4">
                    {text('title', '설문명')}
                    <div className="grid sm:grid-cols-3 gap-4">{text('host', '주최')}{text('sponsor', '후원')}
                        <Field label="예상 소요시간 (분)"><input type="number" min="1" className={input} value={form.minutes} onChange={(e) => set('minutes', e.target.value)} /></Field></div>
                    {text('audience', '조사대상 (한 줄에 하나씩)', 2)}
                    {text('intro', '설문 안내문', 12)}
                    {text('reportTitle', '결과보고서 제목')}
                    {text('purpose', '조사목적 (보고서)', 2)}
                    {text('method', '조사방법 (보고서)')}
                </div>
            </Section>

            <div className="sticky bottom-0 bg-white border-t border-gray-200 py-4 flex flex-wrap items-center gap-4">
                <button type="submit" disabled={state.busy} className={btnPrimary}>{state.busy ? '저장하는 중' : '변경사항 저장'}</button>
                {state.message && <span role="status" className="text-teal-800 font-semibold">{state.message}</span>}
                {state.errors.length > 0 && <ul role="alert" className="text-red-700">{state.errors.map((m) => <li key={m}>{m}</li>)}</ul>}
            </div>
        </form>
    );
};

export default QuestionsPanel;
