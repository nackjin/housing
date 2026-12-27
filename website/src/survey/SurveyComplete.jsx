import React from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import SurveyShell from './SurveyShell';

const SurveyComplete = () => {
    const { surveyId } = useParams();
    const { state } = useLocation();
    // 제출하지 않고 주소로 바로 들어온 경우
    if (!state) return <Navigate to={`/survey/${surveyId}`} replace />;
    return (
        <SurveyShell test={state?.test}>
            <div className="py-12 text-center">
                <CheckCircle2 size={72} className="mx-auto text-teal-700" aria-hidden="true" />
                <h1 className="mt-6 text-3xl font-bold text-secondary">설문에 참여해 주셔서 감사합니다</h1>
                <p className="mt-5 text-xl leading-relaxed text-gray-700">
                    응답이 안전하게 저장되었습니다.<br />
                    보내주신 소중한 의견은 주거복지문화 발전과 사업 개선에 활용하겠습니다.
                </p>
                <p className="mt-6 text-lg font-semibold">주거복지문화운동본부</p>
                <div className="mt-10 flex flex-col sm:flex-row justify-center gap-3">
                    {state?.again && (
                        <Link to={`/survey/${surveyId}`} className="min-h-[56px] px-8 inline-flex items-center justify-center rounded-lg bg-secondary text-white text-lg font-bold">다음 분 응답하기</Link>
                    )}
                    <Link to={state?.test ? `/admin/survey/${surveyId}` : '/'} className="min-h-[56px] px-8 inline-flex items-center justify-center rounded-lg border-2 border-gray-300 text-lg font-semibold text-gray-700 hover:bg-gray-50">
                        {state?.test ? '설문 관리로 돌아가기' : '홈페이지로 이동'}
                    </Link>
                </div>
            </div>
        </SurveyShell>
    );
};

export default SurveyComplete;
