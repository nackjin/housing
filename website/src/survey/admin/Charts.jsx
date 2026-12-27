import React from 'react';
import { fmtAvg, fmtPct, isPositive } from '../stats.js';

// 선택지별 가로 막대. 모든 막대에 인원과 비율을 직접 표기한다.
export const OptionBars = ({ stats }) => (
    <table className="w-full tabular-nums">
        <caption className="sr-only">선택지별 응답인원 및 비율</caption>
        <tbody>
            {stats.options.map((o) => (
                <tr key={o.value}>
                    <th scope="row" className="w-[8.5rem] pr-3 py-1 text-left font-normal whitespace-nowrap">{o.label}</th>
                    <td className="py-1">
                        <div className="h-4 bg-gray-100 rounded-r print-exact">
                            <div className={`h-full rounded-r print-exact ${isPositive(o.value) ? 'bg-teal-700' : 'bg-slate-400'}`} style={{ width: `${o.rate || 0}%` }} />
                        </div>
                    </td>
                    <td className="w-[4rem] pl-3 py-1 text-right whitespace-nowrap">{o.count}명</td>
                    <td className="w-[4.5rem] pl-2 py-1 text-right font-semibold whitespace-nowrap">{fmtPct(o.rate)}</td>
                </tr>
            ))}
        </tbody>
    </table>
);

export const StatLine = ({ stats }) => (
    <dl className="flex flex-wrap gap-x-6 gap-y-1">
        {[['응답인원', `${stats.n}명`], ['평균', stats.average === null ? '-' : `${fmtAvg(stats.average)}점 / 5점`], ['긍정응답률', fmtPct(stats.positiveRate)]].map(([k, v]) => (
            <div key={k} className="flex gap-2"><dt className="text-gray-600">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
        ))}
    </dl>
);

// 수상자·일반 참가자 비교표
export const CompareTable = ({ item }) => {
    const cols = [['수상자', item.winner], ['일반 참가자', item.general], ['전체', item.all]];
    const cell = 'px-2 py-1.5 text-right border border-gray-300 whitespace-nowrap';
    const row = (label, get) => (
        <tr key={label}>
            <th scope="row" className="px-2 py-1.5 text-left font-normal border border-gray-300 whitespace-nowrap">{label}</th>
            {cols.map(([name, s]) => <td key={name} className={cell}>{get(s)}</td>)}
        </tr>
    );
    return (
        <table className="w-full border-collapse tabular-nums text-[0.95em]">
            <thead><tr className="bg-gray-100 print-exact"><th className="px-2 py-1.5 text-left border border-gray-300">구분</th>{cols.map(([name]) => <th key={name} className={cell}>{name}</th>)}</tr></thead>
            <tbody>
                {row('응답인원', (s) => `${s.n}명`)}
                {item.all.options.map((o, i) => row(o.label, (s) => `${s.options[i].count}명 (${fmtPct(s.options[i].rate)})`))}
                {row('평균(5점)', (s) => fmtAvg(s.average))}
                {row('긍정응답률', (s) => fmtPct(s.positiveRate))}
            </tbody>
        </table>
    );
};
