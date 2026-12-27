import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Database, FileSpreadsheet, Printer } from 'lucide-react';
import { AdminGate, LoadError, StateBadge, btnPlain, btnPrimary, fileStamp, formatDay, saveBlob } from './ui';
import StatsPanel from './StatsPanel';
import ManagePanel from './ManagePanel';
import QuestionsPanel from './QuestionsPanel';
import ResponsesPanel from './ResponsesPanel';
import { describeError, surveyState, watchSurveyData } from '../api';
import { summarize } from '../stats.js';

const TABS = [['stats', '통계분석'], ['manage', '설문관리'], ['questions', '문항·목표'], ['responses', '응답자료·이력']];

// 설문 하나의 자료. 화면을 보는 동안 자동으로 새로 고친다.
export const useSurveyData = (sid) => {
    const [state, setState] = useState({ data: null, error: null });
    useEffect(() => {
        setState({ data: null, error: null });
        return watchSurveyData(
            sid,
            (data) => setState({ data, error: null }),
            // 한 번 불러온 뒤의 일시적인 오류로 화면을 지우지 않는다.
            (error) => setState((s) => ({ ...s, error })),
        );
    }, [sid]);
    return state;
};

const Detail = () => {
    const { surveyId } = useParams();
    const [params, setParams] = useSearchParams();
    const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'stats';
    const { data, error } = useSurveyData(surveyId);
    const [showTest, setShowTest] = useState(false);
    const [notice, setNotice] = useState('');

    const summary = useMemo(() => (data ? summarize(data.survey, showTest ? data.testResponses : data.responses) : null), [data, showTest]);

    if (!data) return error ? <LoadError error={error} /> : <p className="py-20 text-center text-gray-600">불러오는 중입니다.</p>;
    const { survey, responses, testResponses, tokens, audit } = data;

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
        const body = JSON.stringify({ exportedAt: new Date(), surveyId: id, survey: rest, responses, tokens, audit }, null, 2);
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
            {error && <p role="alert" className="mt-3 text-red-700">새 자료를 불러오지 못해 이전 내용을 보여주고 있습니다. {describeError(error)}</p>}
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
                {tab === 'manage' && <ManagePanel survey={survey} tokens={tokens} testResponses={testResponses} onShowTest={() => { setParams({ tab: 'stats' }, { replace: true }); setShowTest(true); }} />}
                {tab === 'questions' && <QuestionsPanel key={survey.id} survey={survey} />}
                {tab === 'responses' && <ResponsesPanel survey={survey} responses={responses} audit={audit} />}
            </div>
        </div>
    );
};

const SurveyDetail = () => <AdminGate><Detail /></AdminGate>;
export default SurveyDetail;
