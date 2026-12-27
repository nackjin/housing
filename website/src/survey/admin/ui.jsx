import React, { useEffect, useRef, useState } from 'react';
import { dataExposed, describeError, loginSurveyAdmin, refreshAccount, setupSurveyAdmin, watchAccount } from '../api';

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

const AccountForm = ({ setup }) => {
    const [form, setForm] = useState({ id: '', password: '', code: '', again: '' });
    const [state, setState] = useState({ busy: false, error: '' });
    const field = (key) => ({ className: input, required: true, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
    const submit = async (e) => {
        e.preventDefault();
        if (setup && form.password !== form.again) { setState({ busy: false, error: '비밀번호가 서로 다릅니다.' }); return; }
        setState({ busy: true, error: '' });
        try { await (setup ? setupSurveyAdmin : loginSurveyAdmin)({ id: form.id, password: form.password, code: form.code }); } catch (error) { setState({ busy: false, error: describeError(error) }); }
    };
    return (
        <form onSubmit={submit} className="max-w-md mx-auto my-16 space-y-5 px-4 break-keep">
            <div>
                <h1 className="text-2xl font-bold text-secondary">{setup ? '설문 관리자 계정 만들기' : '설문 관리자 로그인'}</h1>
                <p className="mt-2 text-gray-600">{setup
                    ? '처음 한 번만 만듭니다. 확인번호는 FTP로 서버의 api/data/setup-code.txt 파일을 열면 볼 수 있습니다.'
                    : '공식 설문자료 보호를 위해 홈페이지 관리자 계정과 별도의 계정으로 로그인합니다.'}</p>
            </div>
            {setup && <Field label="확인번호"><input {...field('code')} autoComplete="off" /></Field>}
            <Field label="아이디"><input {...field('id')} autoComplete="username" /></Field>
            <Field label="비밀번호" hint={setup ? '10자 이상' : undefined}><input {...field('password')} type="password" minLength={setup ? 10 : undefined} autoComplete={setup ? 'new-password' : 'current-password'} /></Field>
            {setup && <Field label="비밀번호 확인"><input {...field('again')} type="password" autoComplete="new-password" /></Field>}
            {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
            <button type="submit" disabled={state.busy} className={`${btnPrimary} w-full`}>{state.busy ? '확인하는 중' : setup ? '계정 만들기' : '로그인'}</button>
        </form>
    );
};

export const LoadError = ({ error }) => (
    <div role="alert" className="max-w-xl mx-auto my-16 px-4 text-lg break-keep">
        <h1 className="text-2xl font-bold text-secondary mb-3">자료를 불러오지 못했습니다</h1>{describeError(error)}
    </div>
);

// 설문 관리자로 로그인한 경우에만 children을 보여준다. 실제 차단은 서버가 한다.
export const AdminGate = ({ children }) => {
    const [account, setAccount] = useState(null);
    const [exposed, setExposed] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        const stop = watchAccount(setAccount);
        refreshAccount().then(dataExposed).then(setExposed).catch(setError);
        return stop;
    }, []);
    if (error) return <LoadError error={error} />;
    if (exposed) return <LoadError error={new Error('설문 저장 폴더(api/data)가 외부에 열려 있어 관리 화면을 잠갔습니다. api/web.config 파일이 올라갔는지 확인해 주세요.')} />;
    if (!account || exposed === null) return <p className="py-20 text-center text-gray-600">로그인 상태를 확인하고 있습니다.</p>;
    return account.state === 'ok' ? children : <AccountForm key={account.state} setup={account.state === 'setup'} />;
};
