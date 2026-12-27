import React, { useEffect, useRef, useState } from 'react';
import { loginSurveyAdmin, useSurveyAdmin } from '../auth';
import { describeError, rulesApplied } from '../api';

export const btn = 'inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-lg font-semibold whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700';
export const btnPrimary = `${btn} bg-secondary text-white hover:bg-[#00427a]`;
export const btnPlain = `${btn} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`;
export const btnDanger = `${btn} border border-red-300 bg-white text-red-700 hover:bg-red-50`;
export const input = 'w-full px-3 py-2 rounded-lg border border-gray-300 bg-white focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:bg-gray-100 disabled:text-gray-600';
export const th = 'px-3 py-2.5 text-left font-semibold text-gray-700 whitespace-nowrap';
export const td = 'px-3 py-2.5 align-top';

export const STATE_LABEL = {
    draft: ['작성 중', 'bg-gray-100 text-gray-800'],
    upcoming: ['시작 전', 'bg-sky-100 text-sky-900'],
    open: ['진행 중', 'bg-teal-100 text-teal-900'],
    ended: ['기간 종료', 'bg-amber-100 text-amber-900'],
    closed: ['마감', 'bg-gray-200 text-gray-800'],
};
export const StateBadge = ({ state }) => (
    <span className={`inline-block px-2.5 py-1 rounded text-sm font-semibold ${STATE_LABEL[state][1]}`}>{STATE_LABEL[state][0]}</span>
);

export const Section = ({ title, description, actions, children }) => (
    <section className="py-7 border-t border-gray-200 first:border-0 first:pt-0">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
                <h2 className="text-xl font-bold text-secondary">{title}</h2>
                {description && <p className="mt-1 text-gray-600 max-w-3xl">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        {children}
    </section>
);

export const Field = ({ label, hint, children }) => (
    <label className="block">
        <span className="block mb-1.5 font-semibold text-gray-800">{label}</span>
        {children}
        {hint && <span className="block mt-1 text-sm text-gray-600">{hint}</span>}
    </label>
);

export const formatDate = (d) => (d ? d.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }) : '-');
export const formatDay = (d) => (d ? `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.` : '');

export const saveBlob = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
};
export const fileStamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
};

export const Dialog = ({ title, onClose, children }) => {
    const ref = useRef(null);
    useEffect(() => { ref.current.showModal(); }, []);
    return (
        <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title} className="w-[min(92vw,30rem)] rounded-xl p-6 shadow-2xl backdrop:bg-black/40">
            <h2 className="text-xl font-bold text-secondary mb-4">{title}</h2>
            {children}
        </dialog>
    );
};

const Login = () => {
    const [form, setForm] = useState({ email: '', password: '' });
    const [state, setState] = useState({ busy: false, error: '' });
    const submit = async (e) => {
        e.preventDefault();
        setState({ busy: true, error: '' });
        try { await loginSurveyAdmin(form.email, form.password); } catch (error) { setState({ busy: false, error: error.message }); }
    };
    return (
        <form onSubmit={submit} className="max-w-md mx-auto my-16 space-y-5 px-4">
            <div>
                <h1 className="text-2xl font-bold text-secondary">설문 관리자 로그인</h1>
                <p className="mt-2 text-gray-600">공식 설문자료 보호를 위해 홈페이지 관리자 계정과 별도의 계정으로 로그인합니다.</p>
            </div>
            <Field label="이메일"><input type="email" required autoComplete="username" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="비밀번호"><input type="password" required autoComplete="current-password" className={input} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
            <button type="submit" disabled={state.busy} className={`${btnPrimary} w-full`}>{state.busy ? '확인하는 중' : '로그인'}</button>
        </form>
    );
};

const Message = ({ title, children }) => (
    <div role="alert" className="max-w-xl mx-auto my-16 px-4 text-lg break-keep"><h1 className="text-2xl font-bold text-secondary mb-3">{title}</h1>{children}</div>
);

// 로그인했고 보안 규칙이 적용된 경우에만 children(user)를 보여준다.
export const AdminGate = ({ children }) => {
    const user = useSurveyAdmin();
    const [rules, setRules] = useState({});
    useEffect(() => {
        if (user) rulesApplied().then((ok) => setRules({ ok })).catch((error) => setRules({ error }));
    }, [user]);
    if (user === null) return <Login />;
    if (rules.error) return <Message title="연결하지 못했습니다">{describeError(rules.error)}</Message>;
    if (rules.ok === false) return <Message title="보안 규칙이 아직 적용되지 않았습니다">지금 설문을 시작하면 응답이 외부에 공개될 수 있어 관리 화면을 열지 않았습니다. Firebase 콘솔에서 firestore.rules 내용을 게시한 뒤 다시 접속해 주세요.</Message>;
    if (!user || !rules.ok) return <p className="py-20 text-center text-gray-600">로그인 상태를 확인하고 있습니다.</p>;
    return children(user);
};

export const AccessError = ({ user, error, message }) => (
    <div role="alert" className="my-10 p-5 rounded-lg bg-red-50 text-red-900">
        <p className="font-semibold">{message}</p>
        {error?.code === 'permission-denied' && <p className="mt-2">이 계정의 사용자 UID: <code className="select-all bg-white px-2 py-1 rounded break-all">{user.uid}</code><br />보안 규칙(firestore.rules)의 관리자 목록에 이 UID가 있어야 합니다.</p>}
    </div>
);
