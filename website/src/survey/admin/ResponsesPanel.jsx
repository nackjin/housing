import React, { useState } from 'react';
import { Dialog, Field, Section, btnDanger, btnPlain, btnPrimary, formatDate, input, td, th } from './ui';
import { GROUPS, questionNo, questionsFor } from '../template.js';
import { describeError, setExcluded } from '../api';

const ACTIONS = { create: '설문 생성', settings: '설정 변경', status: '상태 변경', tokens: '링크 발급', exclude: '응답 제외', restore: '제외 취소' };

const ReasonDialog = ({ user, survey, target, no, onClose }) => {
    const exclude = !target.excluded;
    const [reason, setReason] = useState('');
    const [state, setState] = useState({ busy: false, error: '' });
    const submit = async (e) => {
        e.preventDefault();
        setState({ busy: true, error: '' });
        try { await setExcluded(user, survey.id, target.id, exclude, reason.trim()); onClose(); } catch (error) { setState({ busy: false, error: describeError(error) }); }
    };
    return (
        <Dialog title={`${no}번 응답 ${exclude ? '통계에서 제외' : '제외 취소'}`} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <p className="text-gray-700">{exclude ? '응답은 삭제되지 않고 통계에서만 빠집니다.' : '이 응답을 다시 통계에 포함합니다.'} 사유와 처리자, 일시가 변경이력에 남습니다.</p>
                <Field label="사유 (필수)"><textarea required rows={3} maxLength={300} pattern=".*\S.*" className={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="예: 동일인이 두 번 응답함" /></Field>
                {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" className={btnPlain} onClick={onClose}>닫기</button>
                    <button type="submit" className={btnPrimary} disabled={state.busy || !reason.trim()}>{exclude ? '제외하기' : '다시 포함하기'}</button>
                </div>
            </form>
        </Dialog>
    );
};

const ResponsesPanel = ({ user, survey, responses, audit }) => {
    const [target, setTarget] = useState(null);
    const numbers = new Map(responses.map((r, i) => [r.id, i + 1]));
    return (
        <>
            <Section title={`응답자료 ${responses.length}건`} description="답변 내용은 관리자도 고치거나 지울 수 없습니다. 중복 등 무효응답은 사유를 남기고 통계에서 제외할 수 있습니다.">
                {responses.length === 0 ? <p className="text-gray-600">아직 저장된 응답이 없습니다.</p> : (
                    <div className="max-h-[70vh] overflow-auto border border-gray-200 rounded-lg">
                        <table className="w-full tabular-nums">
                            <thead className="bg-gray-50 sticky top-0"><tr>{['번호', '응답일시', '유형', '참여방법', '답변', '의견', '상태', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                            <tbody className="divide-y divide-gray-200">
                                {responses.map((r) => (
                                    <tr key={r.id} className={r.excluded ? 'bg-gray-50 text-gray-600' : ''}>
                                        <td className={td}>{numbers.get(r.id)}</td>
                                        <td className={`${td} whitespace-nowrap`}>{formatDate(r.submittedAt)}</td>
                                        <td className={`${td} whitespace-nowrap`}>{GROUPS[r.group]}</td>
                                        <td className={`${td} whitespace-nowrap`}>{r.via === 'token' ? '일회용 링크' : '공용 주소'}</td>
                                        <td className={`${td} whitespace-nowrap`}>{questionsFor(survey, r.group).map((q) => `Q${questionNo(survey, q)}:${r.answers[q.id]}`).join('  ')}</td>
                                        <td className={`${td} min-w-[14rem] whitespace-pre-wrap [overflow-wrap:anywhere]`}>{r.comment || '-'}</td>
                                        <td className={`${td} min-w-[7rem]`}>{r.excluded ? `제외: ${r.excludeReason}` : '유효'}</td>
                                        <td className={td}><button type="button" className={r.excluded ? btnPlain : btnDanger} onClick={() => setTarget(r)}>{r.excluded ? '제외 취소' : '제외'}</button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>
            <Section title="변경이력" description="추가만 되고 고치거나 지울 수 없습니다.">
                <div className="max-h-96 overflow-auto border border-gray-200 rounded-lg">
                    <table className="w-full">
                        <thead className="bg-gray-50 sticky top-0"><tr>{['일시', '구분', '내용', '처리자'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                        <tbody className="divide-y divide-gray-200">
                            {audit.map((a) => (
                                <tr key={a.id}>
                                    <td className={`${td} whitespace-nowrap`}>{formatDate(a.at)}</td><td className={`${td} whitespace-nowrap`}>{ACTIONS[a.action] || a.action}</td>
                                    <td className={td}>{a.responseId ? `${numbers.get(a.responseId) ?? '?'}번 응답. 사유: ${a.reason}` : a.detail}</td><td className={td}>{a.by}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>
            {target && <ReasonDialog user={user} survey={survey} target={target} no={numbers.get(target.id)} onClose={() => setTarget(null)} />}
        </>
    );
};

export default ResponsesPanel;
