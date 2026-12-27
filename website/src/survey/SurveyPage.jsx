import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import SurveyShell, { Notice } from './SurveyShell';
import { COMMENT_MAX, GROUP_OPTIONS, SCALES, commentNo, questionNo, questionsFor } from './template.js';
import { describeError, fetchOpenSurvey, fetchSurvey, fetchToken, randomId, submitResponse, surveyState } from './api';

const store = {
    get(area, key) { try { return JSON.parse(window[area].getItem(key)); } catch { return null; } },
    set(area, key, value) { try { window[area].setItem(key, JSON.stringify(value)); } catch { /* 저장이 막힌 브라우저 */ } },
    remove(area, key) { try { window[area].removeItem(key); } catch { /* 저장이 막힌 브라우저 */ } },
};
export const doneKey = (sid) => `survey-done-${sid}`;

const formatDateTime = (d) => d.toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const primaryButton = 'min-h-[60px] px-8 rounded-lg bg-secondary text-white text-xl font-bold hover:bg-[#00427a] disabled:bg-gray-300 disabled:text-gray-600 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-600';
const plainButton = 'min-h-[60px] px-6 rounded-lg border-2 border-gray-300 text-lg font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-600';

const Choice = ({ name, options, value, onChange, labelledBy }) => (
    <div role="radiogroup" aria-labelledby={labelledBy} className="space-y-3">
        {options.map((o) => {
            const checked = value === o.value;
            return (
                <label
                    key={o.value}
                    className={`flex items-center gap-4 min-h-[64px] px-5 py-3 rounded-lg border-2 cursor-pointer text-xl has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-teal-300 ${checked
                        ? 'border-teal-700 bg-teal-50 font-bold text-secondary'
                        : 'border-gray-300 hover:border-teal-600'}`}
                >
                    <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className="w-6 h-6 shrink-0 accent-teal-700" />
                    {o.label}
                </label>
            );
        })}
    </div>
);

const SurveyIntro = ({ survey, onStart }) => (
    <>
        <h1 className="text-[1.7rem] md:text-4xl font-bold text-secondary leading-snug [text-wrap:balance]">{survey.title}</h1>
        <dl className="mt-6 border-y border-gray-200 py-5 text-lg grid grid-cols-[6.5rem_1fr] gap-y-3">
            <dt className="text-gray-600">조사대상</dt><dd className="whitespace-pre-line">{survey.audience}</dd>
            {survey.endAt && <><dt className="text-gray-600">조사기간</dt><dd>{formatDateTime(survey.endAt)}까지</dd></>}
            <dt className="text-gray-600">소요시간</dt><dd>약 {survey.minutes}분</dd>
        </dl>
        <p className="mt-7 text-lg leading-relaxed whitespace-pre-line">{survey.intro}</p>
        <p className="mt-6 text-base text-gray-600">이름, 연락처 등 개인정보는 수집하지 않습니다.</p>
        <button type="button" onClick={onStart} className={`${primaryButton} w-full mt-8`}>설문 시작하기</button>
    </>
);

// 문항을 한 화면에 하나씩 보여주는 응답 양식
const SurveyForm = ({ survey, token, draftKey, submit, onDone }) => {
    const [draft, setDraft] = useState(() => {
        const saved = store.get('sessionStorage', draftKey);
        const fresh = { rid: randomId(), started: false, step: 0, group: null, answers: {}, comment: '' };
        const base = { ...fresh, ...saved };
        // 유형이 정해진 일회용 링크는 Q1을 미리 고정한다.
        return token?.group && token.group !== 'any' ? { ...base, group: token.group } : base;
    });
    const [status, setStatus] = useState('idle'); // idle | sending | slow
    const [error, setError] = useState('');
    const heading = useRef(null);
    const sending = useRef(false);

    useEffect(() => { store.set('sessionStorage', draftKey, draft); }, [draft, draftKey]);
    useEffect(() => {
        if (!draft.started) return;
        window.scrollTo(0, 0);
        heading.current?.focus({ preventScroll: true });
    }, [draft.step, draft.started]);

    const patch = (p) => setDraft((d) => ({ ...d, ...p }));

    if (!draft.started) return <SurveyIntro survey={survey} onStart={() => patch({ started: true })} />;

    const fixedGroup = token?.group && token.group !== 'any';
    const questions = draft.group ? questionsFor(survey, draft.group) : [];
    const total = questionsFor(survey, 'winner').length + 2;
    const step = Math.min(draft.step, draft.group ? questions.length + 1 : 0);
    const question = step >= 1 && step <= questions.length ? questions[step - 1] : null;
    const isComment = draft.group && step === questions.length + 1;
    const value = question ? draft.answers[question.id] : draft.group;
    const answered = isComment || Boolean(value);

    const chooseGroup = (group) => setDraft((d) => {
        if (group === d.group) return d;
        // 유형을 바꾸면 공통문항 답만 남긴다.
        const common = survey.questions.filter((q) => q.target === 'all').map((q) => q.id);
        return { ...d, group, answers: Object.fromEntries(Object.entries(d.answers).filter(([id]) => common.includes(id))) };
    });

    const handleSubmit = async () => {
        if (sending.current) return;
        const missing = questions.findIndex((q) => !draft.answers[q.id]);
        if (missing >= 0) { patch({ step: missing + 1 }); return; }
        sending.current = true;
        setError('');
        setStatus('sending');
        const timer = setTimeout(() => setStatus('slow'), 12000);
        try {
            await submit(draft.rid, { group: draft.group, answers: draft.answers, comment: draft.comment });
            store.remove('sessionStorage', draftKey);
            onDone();
        } catch (e) {
            setError(e?.code === 'permission-denied'
                ? '응답을 저장하지 못했습니다. 설문이 마감되었거나 이미 제출된 응답일 수 있습니다. 문제가 계속되면 02-533-8910으로 연락해 주세요.'
                : describeError(e));
            setStatus('idle');
        } finally {
            sending.current = false;
            clearTimeout(timer);
        }
    };

    return (
        <form onSubmit={(e) => { e.preventDefault(); if (!answered) return; if (isComment) handleSubmit(); else patch({ step: step + 1 }); }}>
            <div className="flex justify-between text-lg text-gray-700 mb-2">
                <span>설문 진행률</span>
                <span className="font-bold tabular-nums">{step + 1} / {total}</span>
            </div>
            <div className="h-3 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-label="설문 진행률" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
                <div className="h-full bg-teal-700 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((step + 1) / total) * 100}%` }} />
            </div>

            <h1 id="question" ref={heading} tabIndex={-1} className="mt-8 mb-6 text-2xl md:text-[1.75rem] font-bold leading-snug outline-none">
                <span className="text-teal-700 mr-2">Q{step === 0 ? 1 : isComment ? commentNo(survey, draft.group) : questionNo(survey, question)}.</span>
                {step === 0 ? survey.q1Text : isComment ? survey.commentText : question.text}
                <span className="ml-2 text-lg font-medium text-gray-600">({isComment ? '선택' : '필수'})</span>
            </h1>

            {step === 0 && (fixedGroup
                ? <p className="px-5 py-5 rounded-lg border-2 border-teal-700 bg-teal-50 text-xl font-bold text-secondary">{GROUP_OPTIONS.find((g) => g.value === draft.group).label}</p>
                : <Choice name="group" labelledBy="question" options={GROUP_OPTIONS} value={draft.group} onChange={chooseGroup} />)}
            {question && (
                <Choice
                    name={question.id}
                    labelledBy="question"
                    options={SCALES[question.scale].options}
                    value={value}
                    onChange={(v) => setDraft((d) => ({ ...d, answers: { ...d.answers, [question.id]: v } }))}
                />
            )}
            {isComment && (
                <>
                    <textarea
                        aria-labelledby="question"
                        aria-describedby="comment-help"
                        value={draft.comment}
                        maxLength={COMMENT_MAX}
                        rows={7}
                        onChange={(e) => patch({ comment: e.target.value })}
                        className="w-full p-4 text-xl leading-relaxed rounded-lg border-2 border-gray-300 focus:border-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200"
                    />
                    <p id="comment-help" className="mt-2 text-base text-gray-600">이름, 전화번호 같은 개인정보는 적지 말아 주세요. 의견이 없으면 비워 두고 제출하셔도 됩니다.</p>
                </>
            )}

            {error && <p role="alert" className="mt-6 p-4 rounded-lg bg-red-50 text-red-800 text-lg">{error}</p>}
            {status === 'slow' && <p role="status" className="mt-6 p-4 rounded-lg bg-amber-50 text-amber-900 text-lg">인터넷 연결이 느려 전송이 늦어지고 있습니다. 화면을 닫지 말고 잠시만 기다려 주세요.</p>}

            <div className="mt-8 flex gap-3">
                <button type="button" disabled={status !== 'idle'} onClick={() => patch(step === 0 ? { started: false } : { step: step - 1 })} className={plainButton}>이전</button>
                <button type="submit" disabled={!answered || status !== 'idle'} className={`${primaryButton} flex-1`}>
                    {status !== 'idle' ? '제출하는 중' : isComment ? '설문 제출하기' : '다음'}
                </button>
            </div>
        </form>
    );
};

const blockedNotice = (survey, state, token, tokenId, done) => {
    if (state === 'draft') return ['설문을 준비하고 있습니다', '설문이 시작되면 참여하실 수 있습니다.'];
    if (state === 'upcoming') return ['아직 설문 기간이 아닙니다', `${formatDateTime(survey.startAt)}부터 참여하실 수 있습니다.`];
    if (state !== 'open') return ['설문조사가 마감되었습니다', '관심을 가져 주셔서 감사합니다.'];
    if (tokenId) {
        if (survey.linkMode === 'public') return ['사용할 수 없는 참여링크입니다', '안내받으신 설문 주소로 다시 접속해 주세요.'];
        if (!token || token.revoked) return ['사용할 수 없는 참여링크입니다', '받으신 주소가 정확한지 확인해 주세요. 문의 02-533-8910'];
        if (token.usedAt) return ['이미 응답이 완료된 참여링크입니다', '이 링크로는 한 번만 참여하실 수 있습니다. 참여해 주셔서 감사합니다.'];
        return null;
    }
    if (survey.linkMode === 'token') return ['개별 참여링크가 필요합니다', '문자나 메일로 받으신 참여링크를 눌러 접속해 주세요.'];
    if (done) return ['이미 설문에 참여하셨습니다', '한 분당 한 번만 응답하실 수 있습니다. 참여해 주셔서 감사합니다.'];
    return null;
};

const SurveyPage = () => {
    const { surveyId } = useParams();
    const [params] = useSearchParams();
    const tokenId = params.get('t');
    const navigate = useNavigate();
    const [state, setState] = useState({ loading: true });

    useEffect(() => {
        let cancelled = false;
        setState({ loading: true });
        (async () => {
            try {
                const survey = await fetchSurvey(surveyId);
                const token = survey && tokenId ? await fetchToken(surveyId, tokenId) : null;
                if (!cancelled) setState({ survey, token });
            } catch (e) {
                // 공개 전(작성중) 설문은 규칙에서 읽기가 막힌다.
                if (!cancelled) setState(e?.code === 'permission-denied' ? { draft: true } : { error: describeError(e) });
            }
        })();
        return () => { cancelled = true; };
    }, [surveyId, tokenId]);

    const { loading, survey, token, draft, error } = state;
    useEffect(() => {
        if (!survey) return undefined;
        const previous = document.title;
        document.title = survey.title;
        return () => { document.title = previous; };
    }, [survey]);

    if (loading) return <SurveyShell><Notice title="설문을 불러오고 있습니다">잠시만 기다려 주세요.</Notice></SurveyShell>;
    if (error) {
        return (
            <SurveyShell>
                <Notice title="설문을 불러오지 못했습니다">
                    <p>{error}</p>
                    <button type="button" className={`${primaryButton} mt-6`} onClick={() => window.location.reload()}>다시 시도</button>
                </Notice>
            </SurveyShell>
        );
    }
    if (!survey && !draft) return <SurveyShell><Notice title="설문을 찾을 수 없습니다">주소가 정확한지 확인해 주세요.</Notice></SurveyShell>;

    const done = !survey?.allowSameDevice && store.get('localStorage', doneKey(surveyId));
    const blocked = blockedNotice(survey, draft ? 'draft' : surveyState(survey), token, tokenId, done);
    if (blocked) return <SurveyShell survey={survey}><Notice title={blocked[0]}>{blocked[1]}</Notice></SurveyShell>;

    return (
        <SurveyShell survey={survey}>
            <SurveyForm
                key={`${surveyId}:${tokenId || ''}`}
                survey={survey}
                token={token}
                draftKey={`survey-draft-${surveyId}-${tokenId || 'public'}`}
                submit={(rid, body) => submitResponse(surveyId, rid, { ...body, token: tokenId })}
                onDone={() => {
                    if (!tokenId) store.set('localStorage', doneKey(surveyId), true);
                    navigate(`/survey/${surveyId}/complete`, { replace: true, state: { again: !tokenId && survey.allowSameDevice } });
                }}
            />
        </SurveyShell>
    );
};

// /survey : 현재 진행 중인 설문으로 이동
export const CurrentSurvey = () => {
    const [target, setTarget] = useState(undefined);
    useEffect(() => { fetchOpenSurvey().then((s) => setTarget(s?.id || null)).catch(() => setTarget(null)); }, []);
    if (target) return <Navigate to={`/survey/${target}`} replace />;
    return (
        <SurveyShell>
            {target === null
                ? <Notice title="진행 중인 설문이 없습니다">설문이 시작되면 이 주소에서 참여하실 수 있습니다.</Notice>
                : <Notice title="설문을 불러오고 있습니다">잠시만 기다려 주세요.</Notice>}
        </SurveyShell>
    );
};

export { SurveyForm };
export default SurveyPage;
