// 설문 기본 문안과 척도. 새 연도 설문은 이 문안 또는 지난 설문을 복제해 만든다.

export const GROUPS = {
    winner: '수상자',
    general: '일반 참가자',
};

export const GROUP_OPTIONS = [
    { value: 'winner', label: '수상자 및 수상기관·단체 관계자' },
    { value: 'general', label: '일반 참가자' },
];

export const SCALES = {
    agree: {
        name: '동의형 (그렇다)',
        options: [
            { value: 5, label: '매우 그렇다' },
            { value: 4, label: '그렇다' },
            { value: 3, label: '보통이다' },
            { value: 2, label: '그렇지 않다' },
            { value: 1, label: '전혀 그렇지 않다' },
        ],
    },
    satisfy: {
        name: '만족도형 (만족)',
        options: [
            { value: 5, label: '매우 만족' },
            { value: 4, label: '만족' },
            { value: 3, label: '보통' },
            { value: 2, label: '불만족' },
            { value: 1, label: '매우 불만족' },
        ],
    },
};

export const LINK_MODES = {
    public: '공용 주소·QR코드',
    token: '일회용 참여링크만',
    both: '공용 주소와 일회용 링크 모두',
};

export const COMMENT_MAX = 2000;

// target: winner | general | all
const QUESTIONS = [
    { id: 'w2', target: 'winner', scale: 'agree', text: '이번 대한민국주거복지문화대상 참여 및 수상이 향후 주거복지 실천활동과 사업 추진방향 설정에 도움이 되었습니까?' },
    { id: 'w3', target: 'winner', scale: 'satisfy', text: '이번 대회의 공모 및 접수절차에 만족하십니까?' },
    { id: 'w4', target: 'winner', scale: 'satisfy', text: '이번 대회의 심사 및 선정과정에 만족하십니까?' },
    { id: 'w5', target: 'winner', scale: 'agree', text: '이번 수상이 주거복지 실천활동에 대한 자긍심과 지속적인 활동 의지를 높이는 데 도움이 되었습니까?' },
    { id: 'g2', target: 'general', scale: 'agree', text: '이번 보고회가 주거복지문화 및 관련 실천활동을 이해하는 데 도움이 되었습니까?' },
    { id: 'g3', target: 'general', scale: 'satisfy', text: '발표된 주거복지 우수사례의 내용에 만족하십니까?' },
    { id: 'g4', target: 'general', scale: 'agree', text: '이번에 소개된 우수사례가 향후 지역사회 및 소속 기관의 활동에 도움이 될 것으로 생각하십니까?' },
    { id: 'g5', target: 'general', scale: 'satisfy', text: '이번 보고회의 프로그램 구성 및 진행에 만족하십니까?' },
    { id: 'c6', target: 'all', scale: 'satisfy', text: '이번 대한민국주거복지문화대상의 사업 수행과정과 결과에 대해 전반적으로 만족하십니까?' },
    { id: 'c7', target: 'all', scale: 'agree', text: '이번 대한민국주거복지문화대상을 주변 사람들에게 추천하고 싶으십니까?' },
    { id: 'c8', target: 'all', scale: 'agree', text: '향후 주거복지 지원 및 봉사활동에 직접 참여할 의향이 있으십니까?' },
];

export const DEFAULT_SURVEY = {
    year: 2026,
    edition: 9,
    title: '제9회 대한민국주거복지문화대상 만족도 및 주거복지 실천 참여의향 조사',
    reportTitle: '2026년 제9회 대한민국주거복지문화대상 만족도 및 주거복지 실천 참여의향 조사 결과보고서',
    host: '주거복지문화운동본부',
    sponsor: '행정안전부',
    audience: '우수사례 수상자 및 수상기관·단체 관계자\n우수사례보고회 일반 참가자',
    minutes: 2,
    intro: `안녕하십니까.
주거복지문화운동본부입니다.

제9회 대한민국주거복지문화대상에 함께해 주신 모든 분께 진심으로 감사드립니다.

본 설문조사는 주거복지 우수사례 발굴 및 확산사업의 운영성과와 만족도를 확인하고, 향후 주거복지문화 발전 및 사업 개선을 위한 기초자료로 활용하고자 실시합니다.

응답내용은 통계분석 및 사업평가 목적으로만 활용됩니다.
여러분의 소중한 의견을 부탁드립니다.

감사합니다.

주거복지문화운동본부`,
    purpose: '주거복지 우수사례 발굴 및 확산사업의 운영성과와 만족도를 확인하고, 향후 주거복지문화 발전 및 사업 개선을 위한 기초자료로 활용',
    method: '온라인 설문조사 (참여주소 및 QR코드, 5점 척도 및 자유의견)',
    q1Text: '귀하는 다음 중 어디에 해당하십니까?',
    commentText: '주거복지문화 발전 및 향후 행사 개선을 위한 의견이 있으시면 자유롭게 작성해 주십시오.',
    questions: QUESTIONS,
    targets: { winner: 30, general: 30 },
    indicators: {
        intent: { name: '주거복지 실천 참여의향', questionId: 'c8', goal: 60 },
        satisfaction: { name: '수혜자 만족도', questionId: 'c6', goal: 80 },
    },
    linkMode: 'both',
    allowSameDevice: false,
};

export const questionsFor = (survey, group) =>
    survey.questions.filter((q) => q.target === 'all' || q.target === group);

// 응답자가 보는 문항 번호 (Q1은 응답자 유형이므로 2번부터)
export const questionNo = (survey, q) => {
    const group = q.target === 'general' ? 'general' : 'winner';
    return questionsFor(survey, group).findIndex((x) => x.id === q.id) + 2;
};

export const commentNo = (survey, group = 'winner') => questionsFor(survey, group).length + 2;

export const requiredIdsOf = (questions) => ({
    winner: questions.filter((q) => q.target !== 'general').map((q) => q.id),
    general: questions.filter((q) => q.target !== 'winner').map((q) => q.id),
});

export const surveyIdOf = (year, edition) => `${year}-${edition}`;

// 저장 전 검사. 문제가 없으면 빈 배열.
export const validateSurvey = (s) => {
    const errors = [];
    if (!s.title?.trim()) errors.push('설문명을 입력해 주세요.');
    if (!s.q1Text?.trim() || !s.commentText?.trim()) errors.push('Q1과 주관식 문항의 내용을 입력해 주세요.');
    if (s.questions.some((q) => !q.text.trim())) errors.push('내용이 비어 있는 문항이 있습니다.');
    const ids = requiredIdsOf(s.questions);
    // 공통문항 번호가 두 유형에서 같아야 보고서의 "Q6" 표기가 한 가지로 통일된다.
    const own = (g) => s.questions.filter((q) => q.target === g).length;
    if (own('winner') !== own('general')) errors.push('수상자 전용문항과 일반 참가자 전용문항의 개수를 같게 맞춰 주세요. (공통문항 번호가 달라집니다)');
    if (!ids.winner.length || !ids.general.length) errors.push('유형별로 문항이 1개 이상 필요합니다.');
    Object.values(s.indicators).forEach((ind) => {
        const q = s.questions.find((x) => x.id === ind.questionId);
        if (!q || q.target !== 'all') errors.push(`성과지표 "${ind.name}"의 측정문항은 공통문항이어야 합니다.`);
        if (!(ind.goal > 0 && ind.goal <= 100)) errors.push(`성과지표 "${ind.name}"의 목표는 1~100% 사이여야 합니다.`);
    });
    if (!(s.targets.winner >= 0 && s.targets.general >= 0 && s.targets.winner + s.targets.general > 0)) errors.push('목표 응답인원을 확인해 주세요.');
    return errors;
};

// 지난 설문을 새 연도로 복제. 응답·기간·공개상태는 가져오지 않는다.
export const cloneSurvey = (source, year, edition) => {
    const swap = (text) => (text || '')
        .replaceAll(`제${source.edition}회`, `제${edition}회`)
        .replaceAll(`${source.year}년`, `${year}년`);
    const copy = {};
    Object.keys(DEFAULT_SURVEY).forEach((k) => { copy[k] = structuredClone(source[k] ?? DEFAULT_SURVEY[k]); });
    ['title', 'reportTitle', 'intro', 'purpose', 'method', 'audience', 'q1Text', 'commentText'].forEach((k) => { copy[k] = swap(copy[k]); });
    copy.questions = copy.questions.map((q) => ({ ...q, text: swap(q.text) }));
    return { ...copy, year, edition };
};
