import React, { useState } from 'react';
import { CompareTable, OptionBars, StatLine } from './Charts';
import { Section, formatDate } from './ui';
import { GROUPS, commentNo } from '../template.js';
import { byGroup, fmtPct, questionsInFilter } from '../stats.js';

const Tile = ({ label, value, note }) => (
    <div className="p-4 border border-gray-200 rounded-lg">
        <p className="text-gray-700">{label}</p>
        <p className="mt-1 text-3xl font-bold text-secondary">{value}</p>
        {note && <p className="mt-1 text-sm text-gray-600">{note}</p>}
    </div>
);

const IndicatorBlock = ({ title, ind, rows }) => {
    const met = ind.all.rate !== null && ind.all.positive * 100 >= ind.goal * ind.all.n;
    return (
        <div className="border-2 border-teal-700 rounded-lg p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-secondary">{title}</h3>
                <span className="text-gray-700">측정문항 Q{ind.no} · 목표 {ind.goal}% 이상</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
                {rows.map(([label, value]) => <div key={label}><p className="text-gray-700">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}
            </div>
            <div className="relative mt-5 h-4 bg-gray-100 rounded-r" aria-hidden="true">
                <div className="h-full bg-teal-700 rounded-r" style={{ width: `${ind.all.rate || 0}%` }} />
                <div className="absolute -top-1 -bottom-1 w-0.5 bg-secondary" style={{ left: `${ind.goal}%` }} />
            </div>
            <p className="mt-2 text-gray-700">세로선은 목표 {ind.goal}%입니다. {ind.all.n === 0 ? '아직 응답이 없습니다.' : met ? '목표를 달성했습니다.' : '아직 목표에 미치지 못했습니다.'}</p>
        </div>
    );
};

const StatsPanel = ({ survey, summary }) => {
    const [filter, setFilter] = useState('all');
    const { counts, goals, participation, intent, satisfaction } = summary;
    const items = summary.questions.filter((i) => questionsInFilter(survey, filter).includes(i.question));
    const comments = byGroup(summary.comments, filter);

    return (
        <>
            <Section title="응답 현황" description={`저장된 유효응답만 집계합니다. 제외 처리된 응답 ${counts.excluded}건은 통계에 들어가지 않습니다.`}>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <Tile label="전체 응답인원" value={`${counts.all}명`} note={`목표 ${goals.all}명`} />
                    <Tile label="수상자 응답인원" value={`${counts.winner}명`} note={`목표 ${goals.winner}명`} />
                    <Tile label="일반 참가자 응답인원" value={`${counts.general}명`} note={`목표 ${goals.general}명`} />
                    <Tile label="목표 대비 참여율" value={fmtPct(participation.all)} note={`수상자 ${fmtPct(participation.winner)}, 일반 ${fmtPct(participation.general)}`} />
                </div>
            </Section>

            <Section title="핵심 성과지표" description="행정안전부 최종보고서에 쓰는 두 가지 지표입니다.">
                <div className="grid lg:grid-cols-2 gap-4">
                    <IndicatorBlock title={intent.name} ind={intent} rows={[
                        ['전체 응답자', `${intent.all.n}명`], ['긍정응답자', `${intent.all.positive}명`],
                        ['참여의향률', fmtPct(intent.all.rate)], ['목표달성률', fmtPct(intent.all.attainment)],
                    ]} />
                    <IndicatorBlock title={satisfaction.name} ind={satisfaction} rows={[
                        ['수상자 만족도', fmtPct(satisfaction.winner.rate)], ['일반 참가자 만족도', fmtPct(satisfaction.general.rate)],
                        ['종합만족도', fmtPct(satisfaction.all.rate)], ['목표달성률', fmtPct(satisfaction.all.attainment)],
                    ]} />
                </div>
            </Section>

            <Section
                title="문항별 통계"
                description="보조 분석자료입니다. 진한 막대가 긍정응답(5점, 4점)입니다."
                actions={(
                    <div role="group" aria-label="응답자 유형 선택" className="inline-flex rounded-lg border border-gray-300 overflow-hidden">
                        {[['all', '전체'], ...Object.entries(GROUPS)].map(([value, label]) => (
                            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`px-4 min-h-[42px] font-semibold ${filter === value ? 'bg-secondary text-white' : 'bg-white text-gray-800 hover:bg-gray-50'}`}>{label}</button>
                        ))}
                    </div>
                )}
            >
                <div className="divide-y divide-gray-200">
                    {items.map((item) => {
                        const common = item.question.target === 'all';
                        const stats = common ? item[filter] : item.all;
                        return (
                            <article key={item.question.id} className="py-6 first:pt-0">
                                <h3 className="text-lg font-bold leading-snug">
                                    <span className="text-teal-700">Q{item.no}.</span> {item.question.text}
                                </h3>
                                <p className="mt-1 mb-3 text-gray-600">{common ? '공통문항' : `${GROUPS[item.question.target]} 전용문항`}</p>
                                <StatLine stats={stats} />
                                <div className="mt-3 grid lg:grid-cols-2 gap-6">
                                    <OptionBars stats={stats} />
                                    {common && filter === 'all' && <div className="overflow-x-auto"><CompareTable item={item} /></div>}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </Section>

            <Section title={`Q${commentNo(survey)}. 주관식 의견 ${comments.length}건`} description={survey.commentText}>
                {comments.length === 0 ? <p className="text-gray-600">작성된 의견이 없습니다.</p> : (
                    <ul className="divide-y divide-gray-200 border-y border-gray-200">
                        {comments.map((r) => (
                            <li key={r.id} className="py-3">
                                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{r.comment}</p>
                                <p className="mt-1 text-sm text-gray-600">{GROUPS[r.group]}, {formatDate(r.submittedAt)}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>
        </>
    );
};

export default StatsPanel;
