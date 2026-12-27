import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { AccessError, AdminGate, btnPlain, btnPrimary, formatDay } from './ui';
import { CompareTable, OptionBars, StatLine } from './Charts';
import { useSurveyData } from './SurveyDetail';
import { GROUPS, commentNo } from '../template.js';
import { describeError, surveyState } from '../api';
import { fmtAvg, fmtPct, summarize } from '../stats.js';

const cell = 'border border-gray-400 px-2.5 py-1.5';
const head = `${cell} bg-gray-100 font-semibold print-exact`;

const Table = ({ columns, rows, align = 'text-right' }) => (
    <table className="w-full border-collapse tabular-nums break-inside-avoid">
        <thead><tr>{columns.map((c) => <th key={c} className={`${head} text-center`}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((v, i) => (i === 0
            ? <th key={columns[i]} scope="row" className={`${cell} text-left font-semibold`}>{v}</th>
            : <td key={columns[i]} className={`${cell} ${align}`}>{v}</td>))}</tr>)}</tbody>
    </table>
);

const Part = ({ no, title, children }) => (
    <section className="mt-8">
        <h2 className="text-[13.5pt] font-bold text-secondary border-b-2 border-secondary pb-1 mb-3 break-after-avoid">{no}. {title}</h2>
        {children}
    </section>
);

const QuestionResult = ({ item, stats, compare, text }) => (
    <article className="break-inside-avoid mb-6">
        <h3 className="font-bold leading-snug mb-1.5"><span className="text-teal-800">Q{item.no}.</span> {text || item.question.text}</h3>
        <StatLine stats={stats} />
        <div className="mt-2"><OptionBars stats={stats} /></div>
        {compare && <div className="mt-2"><CompareTable item={item} /></div>}
    </article>
);

const Report = ({ user }) => {
    const { surveyId } = useParams();
    const { survey, responses, error, ready } = useSurveyData(surveyId);
    const s = useMemo(() => (ready && survey ? summarize(survey, responses) : null), [ready, survey, responses]);
    const printed = formatDay(new Date());

    useEffect(() => {
        if (!survey) return undefined;
        const previous = document.title;
        document.title = survey.reportTitle; // PDF로 저장할 때 파일명이 된다
        return () => { document.title = previous; };
    }, [survey]);

    if (error) return <div className="max-w-2xl mx-auto px-4"><AccessError user={user} error={error} message={describeError(error)} /></div>;
    if (!ready) return <p className="py-20 text-center text-gray-600">불러오는 중입니다.</p>;
    if (!survey) return <p className="py-20 text-center">설문을 찾을 수 없습니다.</p>;

    const { intent, satisfaction, counts, goals, participation } = s;
    const itemOf = (ind) => s.questions.find((i) => i.question.id === ind.questionId);
    const satisfactionItem = itemOf(satisfaction);
    const running = ['open', 'upcoming', 'draft'].includes(surveyState(survey));
    const indicatorTable = (ind, key, rateLabel) => (
        <Table columns={['유효응답자', '긍정응답자', rateLabel]} rows={[[`${ind[key].n}명`, `${ind[key].positive}명`, fmtPct(ind[key].rate)]]} />
    );

    return (
        <div className="min-h-screen bg-gray-200 print:bg-white break-keep">
            <style>{`
                @page { size: A4 portrait; margin: 16mm 16mm 18mm;
                    @bottom-left { content: "${(survey.host || '').replace(/["\\\n]/g, '')}"; font: 9pt Pretendard, sans-serif; color: #444; }
                    @bottom-center { content: counter(page) " / " counter(pages); font: 9pt Pretendard, sans-serif; color: #444; }
                    @bottom-right { content: "출력일자 ${printed}"; font: 9pt Pretendard, sans-serif; color: #444; } }
            `}</style>
            <div className="print:hidden sticky top-0 z-10 bg-white border-b border-gray-300">
                <div className="max-w-[210mm] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <Link to={`/admin/survey/${surveyId}`} className={btnPlain}><ArrowLeft size={18} />통계화면으로</Link>
                    <button type="button" className={btnPrimary} onClick={() => window.print()}><Printer size={18} />인쇄 또는 PDF로 저장</button>
                </div>
                {running && <p className="max-w-[210mm] mx-auto px-4 pb-3 text-amber-900">설문이 아직 마감되지 않았습니다. 최종 제출용은 마감한 뒤 출력해 주세요.</p>}
            </div>

            <div className="overflow-x-auto print:overflow-visible">
                <div className="report w-[210mm] mx-auto my-6 print:my-0 print:w-auto bg-white p-[16mm] print:p-0 text-[10.5pt] leading-normal text-black shadow print:shadow-none">
                    <h1 className="text-center text-[18pt] font-bold leading-snug border-y-[3px] border-secondary py-5 [text-wrap:balance]">{survey.reportTitle}</h1>
                    {running && <p className="mt-3 text-center font-semibold">중간 집계 ({printed} 기준, 조사 마감 전)</p>}

                    <Part no={1} title="조사개요">
                        <table className="w-full border-collapse"><tbody>
                            {[
                                ['조사목적', survey.purpose],
                                ['조사기간', survey.startAt ? `${formatDay(survey.startAt)} ~ ${formatDay(survey.endAt)}` : '미정'],
                                ['조사대상', survey.audience],
                                ['조사방법', survey.method],
                                ['응답인원', `유효응답 ${counts.all}명 (목표 ${goals.all}명, 참여율 ${fmtPct(participation.all)})${counts.excluded ? `\n무효 처리로 제외한 응답 ${counts.excluded}건은 통계에 포함하지 않음` : ''}`],
                            ].map(([k, v]) => <tr key={k}><th scope="row" className={`${head} w-28`}>{k}</th><td className={`${cell} whitespace-pre-line`}>{v}</td></tr>)}
                        </tbody></table>
                    </Part>

                    <Part no={2} title="응답자 구성">
                        <Table columns={['구분', '목표인원', '응답인원', '구성비', '목표 대비 참여율']} rows={[['수상자', 'winner'], ['일반 참가자', 'general'], ['전체', 'all']].map(([label, k]) => [
                            label, `${goals[k]}명`, `${counts[k]}명`, fmtPct(counts.all ? Math.round((counts[k] * 1000) / counts.all) / 10 : null), fmtPct(participation[k]),
                        ])} />
                    </Part>

                    <Part no={3} title="성과지표 목표 대비 실적">
                        <Table columns={['성과지표명', '목표', '실제 응답인원', '긍정응답인원', '실제 달성수치', '목표달성률']} rows={[intent, satisfaction].map((i) => [
                            i.name, `${i.goal}% 이상`, `${i.all.n}명`, `${i.all.positive}명`, fmtPct(i.all.rate), fmtPct(i.all.attainment),
                        ])} />
                        <p className="mt-2 text-[9.5pt] leading-relaxed">
                            긍정응답은 5점 척도 중 상위 두 항목(5점, 4점)입니다. 달성수치 = 긍정응답인원 ÷ 유효응답인원 × 100, 목표달성률 = 달성수치 ÷ 목표 × 100이며,
                            반올림 전 값으로 계산해 소수점 첫째 자리까지 표시했습니다.
                        </p>
                    </Part>

                    <Part no={4} title={`${intent.name} 조사 결과`}>
                        <QuestionResult item={itemOf(intent)} stats={itemOf(intent).all} />
                        <Table columns={['구분', '유효응답자', '긍정응답자', '참여의향률']} rows={[['수상자', 'winner'], ['일반 참가자', 'general'], ['전체', 'all']].map(([l, k]) => [l, `${intent[k].n}명`, `${intent[k].positive}명`, fmtPct(intent[k].rate)])} />
                    </Part>

                    <Part no={5} title="수상자 만족도 조사 결과">
                        <QuestionResult item={satisfactionItem} stats={satisfactionItem.winner} />
                        {indicatorTable(satisfaction, 'winner', '수상자 만족도')}
                    </Part>
                    <Part no={6} title="일반 참가자 만족도 조사 결과">
                        <QuestionResult item={satisfactionItem} stats={satisfactionItem.general} />
                        {indicatorTable(satisfaction, 'general', '일반 참가자 만족도')}
                    </Part>
                    <Part no={7} title="종합만족도 조사 결과">
                        <QuestionResult item={satisfactionItem} stats={satisfactionItem.all} />
                        {indicatorTable(satisfaction, 'all', '종합만족도')}
                    </Part>

                    <Part no={8} title="문항별 세부 통계 및 그래프">
                        <Table columns={['문항', '대상', '응답인원', '평균(5점)', '긍정응답률']} rows={s.questions.map((i) => [
                            `Q${i.no}${i.question.target === 'all' ? '' : ` (${GROUPS[i.question.target]})`}`, i.question.target === 'all' ? '공통' : GROUPS[i.question.target], `${i.all.n}명`, fmtAvg(i.all.average), fmtPct(i.all.positiveRate),
                        ])} />
                        {[['winner', '수상자 전용문항'], ['general', '일반 참가자 전용문항'], ['all', '공통문항']].map(([target, label]) => (
                            <div key={target} className="mt-6">
                                <h3 className="font-bold text-[12pt] mb-3 break-after-avoid">[{label}]</h3>
                                {s.questions.filter((i) => i.question.target === target).map((i) => <QuestionResult key={i.question.id} item={i} stats={i.all} compare={target === 'all'} />)}
                            </div>
                        ))}
                    </Part>

                    <Part no={9} title="주관식 의견">
                        <p className="mb-2 font-semibold">Q{commentNo(survey)}. {survey.commentText}</p>
                        {s.comments.length === 0 ? <p>작성된 의견이 없습니다.</p> : [['winner'], ['general']].map(([g]) => {
                            const list = s.comments.filter((r) => r.group === g);
                            return list.length > 0 && (
                                <div key={g} className="mt-3">
                                    <h3 className="font-bold break-after-avoid">{GROUPS[g]} ({list.length}건)</h3>
                                    <ol className="mt-1 list-decimal pl-6 space-y-1">{list.map((r) => <li key={r.id} className="whitespace-pre-wrap [overflow-wrap:anywhere] break-inside-avoid">{r.comment}</li>)}</ol>
                                </div>
                            );
                        })}
                    </Part>

                    <footer className="mt-12 pt-5 border-t-2 border-secondary text-center break-inside-avoid">
                        <p>출력일자 {printed}</p>
                        <p className="mt-1 text-[14pt] font-bold">{survey.host}</p>
                    </footer>
                </div>
            </div>
        </div>
    );
};

const SurveyReport = () => <AdminGate>{(user) => <Report user={user} />}</AdminGate>;
export default SurveyReport;
