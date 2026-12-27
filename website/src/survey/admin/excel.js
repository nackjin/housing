import ExcelJS from 'exceljs/dist/exceljs.min.js';
import { GROUPS, SCALES, commentNo, questionNo } from '../template.js';
import { summarize, validOnly } from '../stats.js';

const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const DATE = 'yyyy-mm-dd hh:mm:ss';
const PCT = '0.0"%"';

// 엑셀은 시간대가 없으므로 화면에 보이는 현지 시각 그대로 넣는다.
const localDate = (d) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000) : null);

const addSheet = (book, name, header, rows, widths) => {
    const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.addRow(header);
    rows.forEach((r) => sheet.addRow(r));
    sheet.columns.forEach((c, i) => { c.width = widths[i] ?? 12; });
    sheet.eachRow((row, n) => {
        row.eachCell({ includeEmpty: true }, (cell) => {
            cell.border = Object.fromEntries(['top', 'left', 'bottom', 'right'].map((k) => [k, { style: 'thin', color: { argb: 'FFBFBFBF' } }]));
            cell.alignment = { vertical: 'middle', wrapText: true };
            if (n === 1) {
                cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF003057' } };
            }
        });
    });
    return sheet;
};
const setFormat = (sheet, columns, format) => columns.forEach((c) => { sheet.getColumn(c).numFmt = format; });
const toBlob = async (book) => new Blob([await book.xlsx.writeBuffer()], { type: MIME });

export const buildWorkbook = (survey, responses, audit) => {
    const s = summarize(survey, responses);
    const book = new ExcelJS.Workbook();
    book.creator = survey.host;
    // 번호는 접수 순서. 제외 응답이 있어도 화면의 번호와 같다.
    const numbers = new Map(responses.map((r, i) => [r.id, i + 1]));

    const rawSheet = (name, group) => {
        const questions = survey.questions.filter((q) => group === 'all' || q.target === 'all' || q.target === group);
        const tag = (q) => (group === 'all' && q.target !== 'all' ? `Q${questionNo(survey, q)} (${GROUPS[q.target]})` : `Q${questionNo(survey, q)}`);
        const sheet = addSheet(book, name,
            ['번호', '응답일시', '응답자 유형', '참여방법', ...questions.map((q) => `${tag(q)}\n${q.text}`), `Q${commentNo(survey)}\n의견`],
            s.responses[group].map((r) => [numbers.get(r.id), localDate(r.submittedAt), GROUPS[r.group], r.via === 'token' ? '일회용 링크' : '공용 주소', ...questions.map((q) => r.answers[q.id] ?? null), r.comment || null]),
            [7, 20, 14, 13, ...questions.map(() => 20), 50]);
        setFormat(sheet, [2], DATE);
    };
    rawSheet('전체 응답 원자료', 'all');
    rawSheet('수상자 응답자료', 'winner');
    rawSheet('일반 참가자 응답자료', 'general');

    const statRows = s.questions.flatMap((i) => [['all', i.question.target === 'all' ? '전체' : GROUPS[i.question.target]], ...(i.question.target === 'all' ? Object.entries(GROUPS) : [])]
        .map(([k, label]) => {
            const st = i[k];
            return [`Q${i.no}`, i.question.text, label, SCALES[i.question.scale].name, st.n, ...st.options.flatMap((o) => [o.count, o.rate]), st.average, st.positive, st.positiveRate];
        }));
    const stat = addSheet(book, '문항별 통계',
        ['문항', '내용', '응답자', '척도', '응답인원', ...[5, 4, 3, 2, 1].flatMap((v) => [`${v}점 인원`, `${v}점 비율`]), '평균(5점)', '긍정응답인원', '긍정응답률'],
        statRows, [7, 50, 13, 18, 10, ...Array(10).fill(10), 10, 13, 12]);
    setFormat(stat, [7, 9, 11, 13, 15, 18], PCT);
    setFormat(stat, [16], '0.00');

    const ind = addSheet(book, '성과지표 달성현황',
        ['성과지표명', '구분', '측정문항', '목표', '유효응답인원', '긍정응답인원', '실제 달성수치', '목표달성률'],
        [s.intent, s.satisfaction].flatMap((d) => [['all', '전체(공식 지표)'], ...Object.entries(GROUPS)].map(([k, label]) => [
            d.name, label, `Q${d.no}`, d.goal, d[k].n, d[k].positive, d[k].rate, k === 'all' ? d[k].attainment : null,
        ])), [28, 18, 10, 10, 14, 14, 14, 14]);
    setFormat(ind, [4, 7, 8], PCT);
    ind.addRow([]);
    [['목표 응답인원', s.goals.all], ['실제 응답인원', s.counts.all], ['통계에서 제외한 응답', s.counts.excluded]].forEach((r) => ind.addRow(r));
    ind.addRow(['긍정응답은 5점과 4점입니다. 목표달성률은 반올림 전 달성수치로 계산했습니다.']);

    const comments = addSheet(book, '주관식 의견', ['번호', '응답일시', '응답자 유형', '의견'],
        s.comments.map((r) => [numbers.get(r.id), localDate(r.submittedAt), GROUPS[r.group], r.comment]), [7, 20, 14, 90]);
    setFormat(comments, [2], DATE);

    // 제외한 응답이 있을 때만, 근거를 함께 남긴다.
    const logs = audit.filter((a) => a.responseId).sort((a, b) => a.at - b.at);
    if (logs.length) {
        const log = addSheet(book, '응답 제외 이력', ['응답 번호', '일시', '처리', '사유', '처리자', '현재 상태'],
            logs.map((a) => {
                const r = responses.find((x) => x.id === a.responseId);
                return [numbers.get(a.responseId), localDate(a.at), a.action === 'exclude' ? '제외' : '제외 취소', a.reason, a.by, r && validOnly([r]).length ? '유효' : '제외'];
            }), [10, 20, 12, 40, 26, 10]);
        setFormat(log, [2], DATE);
    }
    return book;
};

export const surveyToExcel = (survey, responses, audit) => toBlob(buildWorkbook(survey, responses, audit));

export const tokensToExcel = (rows) => {
    const book = new ExcelJS.Workbook();
    addSheet(book, '일회용 참여링크', ['번호', '대상', '링크', '상태'], rows, [8, 14, 80, 12]);
    return toBlob(book);
};
