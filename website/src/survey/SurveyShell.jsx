import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';

// 응답자 화면의 공통 틀. 집중할 수 있도록 홈페이지 메뉴는 넣지 않는다.
const SurveyShell = ({ children, survey, test }) => (
    <div className="min-h-screen flex flex-col bg-white text-gray-900 break-keep">
        <header className="border-b border-gray-200">
            <div className="max-w-2xl mx-auto px-5 h-16 flex items-center">
                <Link to="/" aria-label="주거복지문화운동본부 홈페이지로 이동">
                    <img src={logo} alt="주거복지문화운동본부" className="h-9 w-auto" />
                </Link>
            </div>
        </header>
        {test && (
            <p className="bg-amber-100 text-amber-900 text-center font-semibold px-4 py-3" role="status">
                테스트 모드입니다. 이 응답은 공식 통계에 포함되지 않습니다.
            </p>
        )}
        <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-8 md:py-12">{children}</main>
        <footer className="border-t border-gray-200 text-gray-600 text-base">
            <div className="max-w-2xl mx-auto px-5 py-6">
                <p>주최 {survey?.host || '주거복지문화운동본부'}{survey?.sponsor && <span className="ml-4">후원 {survey.sponsor}</span>}</p>
                <p className="mt-1">문의 <a className="underline" href="tel:02-533-8910">02-533-8910</a></p>
            </div>
        </footer>
    </div>
);

export const Notice = ({ title, children }) => (
    <div className="py-16 text-center">
        <h1 className="text-2xl font-bold text-secondary mb-4">{title}</h1>
        <div className="text-lg text-gray-700 leading-relaxed">{children}</div>
    </div>
);

export default SurveyShell;
