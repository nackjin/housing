import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Database, FileSpreadsheet, Printer } from 'lucide-react';
import { AccessError, AdminGate, StateBadge, btnPlain, btnPrimary, fileStamp, formatDay, saveBlob } from './ui';
import StatsPanel from './StatsPanel';
import ManagePanel from './ManagePanel';
import QuestionsPanel from './QuestionsPanel';
import ResponsesPanel from './ResponsesPanel';
import { describeError, surveyState, watchAudit, watchResponses, watchSurvey } from '../api';
import { summarize } from '../stats.js';

const TABS = [['stats', '통계분석'], ['manage', '설문관리'], ['questions', '문항·목표'], ['responses', '응답자료·이력']];

// 설문 하나의 실시간 데이터
export const useSurveyData = (sid) => {
    const [data, setData] = useState({});
    const [error, setError] = useState(null);
    useEffect(() => {
        setData({});
        setError(null);
        const put = (key) => (value) => setData((d) => ({ ...d, [key]: value }));
        const stops = [
            watchSurvey(sid, put('survey'), setError),
            watchResponses(sid, put('responses'), setError),
            watchAudit(sid, put('audit'), setError),
        ];
        return () => stops.forEach((stop) => stop());
    }, [sid]);
    const ready = data.survey !== undefined && data.responses && data.audit;
    return { ...data, error, ready };
};

const Detail = ({ user }) => {
    const { surveyId } = useParams();
    const [params, setParams] = useSearchParams();
    const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'stats';
    const { survey, responses, audit, error, ready } = useSurveyData(surveyId);
    const [testResponses, setTestResponses] = useState([]);
    const [showTest, setShowTest] = useState(false);
    const [notice, setNotice] = useState('');

    useEffect(() => watchResponses(surveyId, setTestResponses, () => {}, true), [surveyId]);
    const summary = useMemo(() => (ready && survey ? summarize(survey, showTest ? testResponses : responses) : null), [ready, survey, responses, testResponses, showTest]);

    if (error) return <div className="container mx-auto px-4"><AccessError user={user} error={error} message={describeError(error)} /></div>;
    if (!ready) return <p className="py-20 text-center text-gray-600">불러오는 중입니다.</p>;
    if (!survey) return <p className="py-20 text-center">설문을 찾을 수 없습니다. <Link className="underline" to="/admin/survey">목록으로</Link></p>;

    const go = (key) => { setShowTest(false); setParams({ tab: key }, { replace: true }); };
    const downloadExcel = async () => {
        setNotice('엑셀 파일을 만드는 중입니다.');
        try {
            const { surveyToExcel } = await import('./excel.js');
            saveBlob(await surveyToExcel(survey, responses, audit), `설문결과_${survey.id}_${fileStamp()}.xlsx`);
            setNotice('');
        } catch (e) { setNotice(`엑셀 파일을 만들지 못했습니다. ${describeError(e)}`); }
    };
    const downloadBackup = () => {
        const { id, ...rest } = survey;
        const body = JSON.stringify({ exportedAt: new Date(), surveyId: id, survey: rest, responses, audit }, null, 2);
        saveBlob(new Blob([body], { type: 'application/json' }), `설문백업_${id}_${fileStamp()}.json`);
    };

    return (
        <div className="container mx-auto px-4 py-8 max-w-6xl break-keep">
            <Link to="/admin/survey" className="inline-flex items-center gap-1 text-gray-700 hover:text-secondary"><ArrowLeft size={18} />설문 목록</Link>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 min-w-[18rem]">
                    <h1 className="text-2xl md:text-3xl font-bold text-secondary leading-snug">{survey.title}</h1>
                    <p className="mt-2 flex flex-wrap items-center gap-3 text-gray-700">
                        <StateBadge state={surveyState(survey)} />
                        {survey.startAt ? `${formatDay(survey.startAt)} ~ ${formatDay(survey.endAt)}` : '조사기간 미정'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link to={`/admin/survey/${survey.id}/report`} className={btnPrimary}><Printer size={18} />설문조사 결과보고서 출력</Link>
                    <button type="button" className={btnPlain} onClick={downloadExcel}><FileSpreadsheet size={18} />엑셀 다운로드</button>
                    <button type="button" className={btnPlain} onClick={downloadBackup}><Database size={18} />백업 저장</button>
                </div>
            </div>
            {notice && <p role="status" className="mt-3 text-gray-700">{notice}</p>}

            <nav aria-label="설문 관리 메뉴" className="mt-7 mb-7 flex overflow-x-auto border-b border-gray-300">
                {TABS.map(([key, label]) => (
                    <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => go(key)} className={`px-5 py-3 font-semibold whitespace-nowrap border-b-[3px] ${tab === key ? 'border-teal-700 text-secondary' : 'border-transparent text-gray-600 hover:text-secondary'}`}>{label}</button>
                ))}
            </nav>

            <div>
                {tab === 'stats' && showTest && (
                    <p className="mb-6 p-4 rounded-lg bg-amber-100 text-amber-950 font-semibold">테스트 응답 통계입니다. 공식 자료가 아닙니다. <button type="button" className="underline ml-2" onClick={() => setShowTest(false)}>공식 통계로 돌아가기</button></p>
                )}
                {tab === 'stats' && <StatsPanel survey={survey} summary={summary} />}
                {tab === 'manage' && <ManagePanel user={user} survey={survey} testResponses={testResponses} onShowTest={() => { setParams({ tab: 'stats' }, { replace: true }); setShowTest(true); }} />}
                {tab === 'questions' && <QuestionsPanel key={survey.id} user={user} survey={survey} />}
                {tab === 'responses' && <ResponsesPanel user={user} survey={survey} responses={responses} audit={audit} />}
            </div>
        </div>
    );
};

const SurveyDetail = () => <AdminGate>{(user) => <Detail user={user} />}</AdminGate>;
export default SurveyDetail;
