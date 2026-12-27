import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, LogOut, Plus } from 'lucide-react';
import { AccessError, AdminGate, Dialog, Field, StateBadge, btnPlain, btnPrimary, formatDay, input, td, th } from './ui';
import { DEFAULT_SURVEY, cloneSurvey, surveyIdOf } from '../template.js';
import { createSurvey, describeError, listSurveys, surveyState } from '../api';
import { logoutSurveyAdmin } from '../auth';

const CreateDialog = ({ user, source, onClose }) => {
    const navigate = useNavigate();
    const [year, setYear] = useState(source ? source.year + 1 : DEFAULT_SURVEY.year);
    const [edition, setEdition] = useState(source ? source.edition + 1 : DEFAULT_SURVEY.edition);
    const [state, setState] = useState({ busy: false, error: '' });
    const submit = async (e) => {
        e.preventDefault();
        setState({ busy: true, error: '' });
        const id = surveyIdOf(year, edition);
        try {
            await createSurvey(user, id, cloneSurvey(source || DEFAULT_SURVEY, Number(year), Number(edition)));
            navigate(`/admin/survey/${id}?tab=questions`);
        } catch (error) { setState({ busy: false, error: describeError(error) }); }
    };
    return (
        <Dialog title={source ? '설문 복제' : '새 설문 만들기'} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <p className="text-gray-700">{source
                    ? `제${source.edition}회 설문의 문항과 목표를 복사합니다. 응답은 복사되지 않으며, 만든 뒤 문항과 목표를 바꿀 수 있습니다.`
                    : '기본 문항으로 설문을 만듭니다. 만든 뒤 공개하기 전까지 내용을 바꿀 수 있습니다.'}</p>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="연도"><input type="number" required min="2020" max="2100" className={input} value={year} onChange={(e) => setYear(e.target.value)} /></Field>
                    <Field label="회차"><input type="number" required min="1" max="200" className={input} value={edition} onChange={(e) => setEdition(e.target.value)} /></Field>
                </div>
                {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" className={btnPlain} onClick={onClose}>취소</button>
                    <button type="submit" className={btnPrimary} disabled={state.busy}>만들기</button>
                </div>
            </form>
        </Dialog>
    );
};

const List = ({ user }) => {
    const [surveys, setSurveys] = useState(null);
    const [error, setError] = useState(null);
    const [dialog, setDialog] = useState(null);
    const load = useCallback(() => { listSurveys().then(setSurveys).catch(setError); }, []);
    useEffect(load, [load]);

    return (
        <div className="container mx-auto px-4 py-10 max-w-6xl break-keep">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                <h1 className="text-3xl font-bold text-secondary">설문조사 관리</h1>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnPrimary} onClick={() => setDialog({})} disabled={!surveys}><Plus size={18} />새 설문 만들기</button>
                    <button type="button" className={btnPlain} onClick={logoutSurveyAdmin}><LogOut size={18} />설문 관리자 로그아웃</button>
                </div>
            </div>
            {error && <AccessError user={user} error={error} message={describeError(error)} />}
            {!surveys && !error && <p className="text-gray-600">불러오는 중입니다.</p>}
            {surveys?.length === 0 && <p className="py-14 text-center text-gray-700 bg-gray-50 rounded-lg">아직 만든 설문이 없습니다. ‘새 설문 만들기’를 누르면 2026년 제9회 설문이 기본 문항으로 준비됩니다.</p>}
            {surveys?.length > 0 && (
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full">
                        <thead className="bg-gray-50"><tr><th className={th}>연도</th><th className={th}>설문명</th><th className={th}>조사기간</th><th className={th}>상태</th><th className={th}><span className="sr-only">작업</span></th></tr></thead>
                        <tbody className="divide-y divide-gray-200">
                            {surveys.map((s) => (
                                <tr key={s.id}>
                                    <td className={`${td} whitespace-nowrap`}>{s.year}년 제{s.edition}회</td>
                                    <td className={`${td} min-w-[16rem]`}><Link className="font-semibold text-secondary underline underline-offset-4" to={`/admin/survey/${s.id}`}>{s.title}</Link></td>
                                    <td className={`${td} whitespace-nowrap`}>{s.startAt ? `${formatDay(s.startAt)} ~ ${formatDay(s.endAt)}` : '미정'}</td>
                                    <td className={td}><StateBadge state={surveyState(s)} /></td>
                                    <td className={td}><button type="button" className={btnPlain} onClick={() => setDialog({ source: s })}><Copy size={16} />복제</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {dialog && <CreateDialog user={user} source={dialog.source} onClose={() => setDialog(null)} />}
        </div>
    );
};

const SurveyList = () => <AdminGate>{(user) => <List user={user} />}</AdminGate>;
export default SurveyList;
