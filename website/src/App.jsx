import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import AboutPage from './pages/AboutPage'
import MyPage from './pages/MyPage'
import NewsPage from './pages/NewsPage'
import AdminPost from './pages/AdminPost'
import AdminAwards from './pages/AdminAwards'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import SocialContributionPage from './pages/SocialContributionPage'
import BestPractices from './pages/BestPractices'
import ProjectsPage from './pages/ProjectsPage'

// 설문조사는 필요한 사람만 내려받도록 따로 나눈다.
const SurveyPage = lazy(() => import('./survey/SurveyPage'))
const CurrentSurvey = lazy(() => import('./survey/SurveyPage').then((m) => ({ default: m.CurrentSurvey })))
const SurveyComplete = lazy(() => import('./survey/SurveyComplete'))
const SurveyTest = lazy(() => import('./survey/admin/SurveyTest'))
const SurveyList = lazy(() => import('./survey/admin/SurveyList'))
const SurveyDetail = lazy(() => import('./survey/admin/SurveyDetail'))
const SurveyReport = lazy(() => import('./survey/admin/SurveyReport'))

const load = (element) => (
    <Suspense fallback={<p className="py-24 text-center text-gray-600">불러오는 중입니다.</p>}>{element}</Suspense>
)

function App() {
    return (
        <Routes>
            {/* 설문 응답 화면과 보고서는 홈페이지 메뉴 없이 표시 */}
            <Route path="/survey" element={load(<CurrentSurvey />)} />
            <Route path="/survey/:surveyId" element={load(<SurveyPage />)} />
            <Route path="/survey/:surveyId/complete" element={load(<SurveyComplete />)} />
            <Route path="/survey/:surveyId/test" element={load(<SurveyTest />)} />
            <Route path="/admin/survey/:surveyId/report" element={load(<SurveyReport />)} />

            <Route path="/" element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="about/*" element={<AboutPage />} />
                <Route path="best-practices" element={<BestPractices />} />
                <Route path="projects/*" element={<ProjectsPage />} />
                <Route path="social-partners" element={<SocialContributionPage />} />

                {/* News Routes */}
                <Route path="news" element={<NewsPage />} />
                <Route path="news/:category" element={<NewsPage />} />
                <Route path="news/:category/:id" element={<NewsPage />} />

                <Route path="login" element={<LoginPage />} />
                <Route path="signup" element={<SignupPage />} />
                <Route path="mypage" element={<MyPage />} />

                {/* Admin Routes */}
                <Route path="admin/write" element={<AdminPost />} />
                <Route path="admin/awards" element={<AdminAwards />} />
                <Route path="admin/survey" element={load(<SurveyList />)} />
                <Route path="admin/survey/:surveyId" element={load(<SurveyDetail />)} />
                <Route path="admin/*" element={<AboutPage />} />
            </Route>
        </Routes>
    )
}

export default App
