import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Ban, Copy, Download, FlaskConical, RotateCcw } from 'lucide-react';
import { Field, Section, StateBadge, btnDanger, btnPlain, btnPrimary, fileStamp, formatDate, input, saveBlob, td, th } from './ui';
import { GROUPS, LINK_MODES, validateSurvey } from '../template.js';
import {
    clearTestResponses, createTokens, deleteDraft, describeError, setSurveyStatus, setTokenRevoked, surveyState, updateSurvey, watchTokens,
} from '../api';

const toLocal = (d) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const TOKEN_GROUPS = { ...GROUPS, any: '구분 없음' };

const CopyButton = ({ text, label = '주소 복사' }) => {
    const [state, setState] = useState('');
    const copy = async () => {
        try { await navigator.clipboard.writeText(text); setState('복사했습니다'); } catch { setState('복사 실패'); }
        setTimeout(() => setState(''), 2000);
    };
    return <button type="button" className={btnPlain} onClick={copy}><Copy size={16} /><span role="status">{state || label}</span></button>;
};

const useAction = () => {
    const [state, setState] = useState({ busy: false, error: '', message: '' });
    const run = async (fn, message = '') => {
        setState({ busy: true, error: '', message: '' });
        try { await fn(); setState({ busy: false, error: '', message }); } catch (e) { setState({ busy: false, error: describeError(e), message: '' }); }
    };
    return [state, run];
};
const ActionResult = ({ state }) => (
    <>
        {state.error && <p role="alert" className="mt-3 text-red-700">{state.error}</p>}
        {state.message && <p role="status" className="mt-3 text-teal-800 font-semibold">{state.message}</p>}
    </>
);

const PeriodSection = ({ user, survey }) => {
    const navigate = useNavigate();
    const [start, setStart] = useState(toLocal(survey.startAt));
    const [end, setEnd] = useState(toLocal(survey.endAt));
    const [state, run] = useAction();
    const dirty = start !== toLocal(survey.startAt) || end !== toLocal(survey.endAt);

    const savePeriod = (e) => {
        e.preventDefault();
        run(async () => {
            const [startAt, endAt] = [new Date(start), new Date(end)];
            if (!(endAt > startAt)) throw new Error('종료일시는 시작일시보다 늦어야 합니다.');
            await updateSurvey(user, survey.id, { startAt, endAt }, `조사기간 ${formatDate(startAt)} ~ ${formatDate(endAt)}`);
        }, '조사기간을 저장했습니다.');
    };
    const open = () => {
        if (!survey.publishedAt && !window.confirm('설문을 활성화하면 문항과 성과지표 목표를 더 이상 바꿀 수 없습니다.\n테스트 응답으로 내용을 확인하셨다면 진행해 주세요.')) return;
        run(async () => {
            const errors = validateSurvey(survey);
            if (errors.length) throw new Error(errors.join(' '));
            await setSurveyStatus(user, survey, 'open');
        }, '설문을 활성화했습니다. 조사기간 동안 응답을 받습니다.');
    };
    const close = () => { if (window.confirm('설문을 마감할까요? 마감하면 더 이상 응답을 받지 않습니다.')) run(() => setSurveyStatus(user, survey, 'closed'), '설문을 마감했습니다.'); };
    const remove = () => { if (window.confirm('작성 중인 이 설문을 삭제할까요? 되돌릴 수 없습니다.')) run(async () => { await deleteDraft(survey.id); navigate('/admin/survey'); }); };

    return (
        <Section title="조사기간과 상태" description="활성화 상태이면서 조사기간 안에 있을 때만 응답이 저장됩니다.">
            <form onSubmit={savePeriod} className="flex flex-wrap items-end gap-4">
                <Field label="시작일시"><input type="datetime-local" required className={input} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
                <Field label="종료일시"><input type="datetime-local" required className={input} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
                <button type="submit" className={btnPlain} disabled={state.busy || !dirty}>조사기간 저장</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-3">
                <span>현재 상태</span><StateBadge state={surveyState(survey)} />
                {survey.status !== 'open'
                    ? <button type="button" className={btnPrimary} disabled={state.busy || !survey.startAt || dirty} onClick={open}>{survey.publishedAt ? '설문 다시 열기' : '설문 활성화'}</button>
                    : <button type="button" className={btnDanger} disabled={state.busy} onClick={close}>설문 마감</button>}
                {!survey.publishedAt && <button type="button" className={btnDanger} disabled={state.busy} onClick={remove}>작성 중인 설문 삭제</button>}
                {survey.status !== 'open' && (!survey.startAt || dirty) && <span className="text-gray-600">조사기간을 먼저 저장해 주세요.</span>}
            </div>
            <ActionResult state={state} />
        </Section>
    );
};

const ShareSection = ({ user, survey }) => {
    const url = `${window.location.origin}/survey/${survey.id}`;
    const [qr, setQr] = useState('');
    const [state, run] = useAction();
    useEffect(() => { QRCode.toDataURL(url, { width: 1000, margin: 3, errorCorrectionLevel: 'M' }).then(setQr); }, [url]);
    return (
        <Section title="참여주소와 QR코드">
            <div className="flex flex-wrap gap-8">
                {qr && (
                    <div>
                        <img src={qr} alt="설문 참여용 QR코드" className="w-48 h-48 border border-gray-200" />
                        <a href={qr} download={`설문QR_${survey.id}.png`} className={`${btnPlain} w-48 mt-2`}><Download size={16} />QR코드 저장</a>
                    </div>
                )}
                <div className="flex-1 min-w-[16rem] space-y-5">
                    <div>
                        <p className="font-semibold mb-1.5">참여주소</p>
                        <p className="flex flex-wrap items-center gap-2"><code className="px-3 py-2 bg-gray-100 rounded [overflow-wrap:anywhere]">{url}</code><CopyButton text={url} /></p>
                        {survey.linkMode === 'token' && <p className="mt-2 text-amber-900">지금은 일회용 링크만 받도록 설정되어 있어 이 주소로는 응답할 수 없습니다.</p>}
                    </div>
                    <Field label="참여 방식">
                        <select className={`${input} max-w-sm`} disabled={state.busy} value={survey.linkMode} onChange={(e) => { const v = e.target.value; run(() => updateSurvey(user, survey.id, { linkMode: v }, `참여 방식: ${LINK_MODES[v]}`)); }}>
                            {Object.entries(LINK_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </Field>
                    <label className="flex items-start gap-3">
                        <input type="checkbox" className="mt-1 w-5 h-5 accent-teal-700" disabled={state.busy} checked={Boolean(survey.allowSameDevice)} onChange={(e) => { const v = e.target.checked; run(() => updateSurvey(user, survey.id, { allowSameDevice: v }, `한 기기 여러 명 응답 ${v ? '허용' : '금지'}`)); }} />
                        <span>한 기기에서 여러 명이 응답할 수 있게 하기<span className="block text-sm text-gray-600">행사장 태블릿처럼 기기를 돌려 쓸 때만 켜 주세요.</span></span>
                    </label>
                    <p className="text-gray-600">공용 주소의 중복응답은 같은 기기·브라우저 단위로만 막습니다. 한 사람 한 번을 확실히 지키려면 아래 일회용 링크를 쓰세요.</p>
                    <ActionResult state={state} />
                </div>
            </div>
        </Section>
    );
};

const TokenSection = ({ user, survey }) => {
    const [tokens, setTokens] = useState([]);
    const [error, setError] = useState('');
    const [group, setGroup] = useState('winner');
    const [count, setCount] = useState(30);
    const [state, run] = useAction();
    useEffect(() => watchTokens(survey.id, setTokens, (e) => setError(describeError(e))), [survey.id]);

    const link = (t) => `${window.location.origin}/survey/${survey.id}?t=${t.id}`;
    const status = (t) => (t.usedAt ? '응답 완료' : t.revoked ? '사용 중지' : '미사용');
    const issue = (e) => {
        e.preventDefault();
        const next = Math.max(0, ...tokens.map((t) => t.no)) + 1;
        run(() => createTokens(user, survey.id, group, Number(count), next), `링크 ${count}개를 만들었습니다.`);
    };
    const download = () => run(async () => {
        const { tokensToExcel } = await import('./excel.js');
        saveBlob(await tokensToExcel(tokens.map((t) => [t.no, TOKEN_GROUPS[t.group], link(t), status(t)])), `일회용참여링크_${survey.id}_${fileStamp()}.xlsx`);
    });

    return (
        <Section
            title="일회용 참여링크"
            description="링크 하나로 한 번만 응답할 수 있습니다. 어떤 링크를 누구에게 보냈는지는 이곳에 저장하지 않습니다. 따로 기록하면 응답자가 특정될 수 있으니 주의해 주세요."
            actions={tokens.length > 0 && <button type="button" className={btnPlain} onClick={download} disabled={state.busy}><Download size={16} />링크 목록 엑셀</button>}
        >
            <form onSubmit={issue} className="flex flex-wrap items-end gap-3">
                <Field label="대상"><select className={input} value={group} onChange={(e) => setGroup(e.target.value)}>{Object.entries(TOKEN_GROUPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="개수"><input type="number" required min="1" max="200" className={`${input} w-28`} value={count} onChange={(e) => setCount(e.target.value)} /></Field>
                <button type="submit" className={btnPrimary} disabled={state.busy}>링크 만들기</button>
            </form>
            <ActionResult state={state} />
            {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
            {tokens.length > 0 && (
                <>
                    <p className="mt-5 mb-2">총 {tokens.length}개 중 {tokens.filter((t) => t.usedAt).length}개 응답 완료</p>
                    <div className="max-h-96 overflow-auto border border-gray-200 rounded-lg">
                        <table className="w-full">
                            <thead className="bg-gray-50 sticky top-0"><tr><th className={th}>번호</th><th className={th}>대상</th><th className={th}>상태</th><th className={th}>링크</th></tr></thead>
                            <tbody className="divide-y divide-gray-200">
                                {tokens.map((t) => (
                                    <tr key={t.id}>
                                        <td className={td}>{t.no}</td><td className={`${td} whitespace-nowrap`}>{TOKEN_GROUPS[t.group]}</td><td className={`${td} whitespace-nowrap`}>{status(t)}</td>
                                        <td className={td}>{!t.usedAt && (
                                            <span className="flex gap-2">
                                                {!t.revoked && <CopyButton text={link(t)} label="링크 복사" />}
                                                <button type="button" className={btnPlain} onClick={() => run(() => setTokenRevoked(survey.id, t.id, !t.revoked))}>{t.revoked ? <><RotateCcw size={16} />다시 사용</> : <><Ban size={16} />사용 중지</>}</button>
                                            </span>
                                        )}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </Section>
    );
};

const TestSection = ({ survey, testResponses, onShowTest }) => {
    const [state, run] = useAction();
    return (
        <Section title="테스트 응답" description="공개 전에 실제와 같은 화면으로 응답해 볼 수 있습니다. 공식 응답과 다른 곳에 저장되며 통계, 보고서, 엑셀에 들어가지 않습니다.">
            <div className="flex flex-wrap items-center gap-3">
                <Link to={`/survey/${survey.id}/test`} className={btnPlain}><FlaskConical size={16} />테스트로 응답해 보기</Link>
                <button type="button" className={btnPlain} disabled={!testResponses.length} onClick={onShowTest}>테스트 통계 보기 ({testResponses.length}건)</button>
                <button type="button" className={btnDanger} disabled={!testResponses.length || state.busy} onClick={() => { if (window.confirm(`테스트 응답 ${testResponses.length}건을 삭제할까요? 공식 응답은 그대로 남습니다.`)) run(() => clearTestResponses(survey.id, testResponses.map((r) => r.id)), '테스트 응답을 삭제했습니다.'); }}>테스트 응답 삭제</button>
            </div>
            <ActionResult state={state} />
        </Section>
    );
};

const ManagePanel = (props) => (
    <>
        <PeriodSection {...props} />
        <ShareSection {...props} />
        <TokenSection {...props} />
        <TestSection {...props} />
    </>
);

export default ManagePanel;
