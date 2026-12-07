import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Home, Users, Award, Sparkles, Bell, Image as ImageIcon, PlayCircle } from 'lucide-react';
import { usePosts } from '../context/PostContext';
import HeroSlider from '../components/HeroSlider';

const quickLinks = [
    { to: '/about/intro', icon: Home, title: '운동본부 소개', desc: '설립 취지와 걸어온 길', color: 'from-primary to-primary-dark' },
    { to: '/projects/awards', icon: Award, title: '주거복지문화대상', desc: '단체·개인 포상과 사례 전파', color: 'from-amber-400 to-orange-500' },
    { to: '/best-practices', icon: Sparkles, title: '주거복지 우수사례', desc: '변화된 삶의 이야기', color: 'from-emerald-400 to-green-600' },
    { to: '/social-partners', icon: Users, title: '사회공헌 파트너', desc: '함께하는 기관과 단체', color: 'from-indigo-400 to-secondary' },
];

const focusAreas = [
    {
        to: '/projects/awards',
        image: '/images/activity1.jpg',
        badge: '주요사업',
        badgeClass: 'bg-primary',
        title: '대한민국주거복지문화대상',
        desc: '주거복지 향상을 위해 노력한 단체와 개인을 발굴하여 포상하고 우수사례를 전파합니다.',
    },
    {
        to: '/projects/disability',
        image: '/images/activity2.png',
        badge: '교육지원',
        badgeClass: 'bg-emerald-500',
        title: '장애인 인식개선 교육',
        desc: '5인 이상 300인 미만 사업장의 법정 의무교육을 집합·원격·체험형 교육으로 지원합니다.',
    },
    {
        to: '/best-practices',
        image: '/images/activity3.png',
        badge: '우수사례',
        badgeClass: 'bg-orange-500',
        title: '주거환경 개선 사례',
        desc: '실제 주거환경 개선을 통해 변화된 삶의 모습들을 소개합니다.',
    },
];

const SectionHeading = ({ eyebrow, title, action }) => (
    <div className="flex justify-between items-end mb-12">
        <div>
            <span className="inline-flex items-center gap-2 text-primary font-bold tracking-[0.2em] uppercase text-xs">
                <span className="w-6 h-[2px] bg-primary rounded-full" />
                {eyebrow}
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-3 tracking-tight">{title}</h2>
        </div>
        {action}
    </div>
);

const PanelHeader = ({ icon: Icon, title, to }) => (
    <div className="flex justify-between items-center mb-6">
        <h3 className="flex items-center gap-3 text-xl font-bold text-gray-900">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Icon size={20} />
            </span>
            {title}
        </h3>
        <Link to={to} className="text-gray-400 hover:text-primary text-sm flex items-center transition-colors">
            더보기 <ChevronRight size={16} />
        </Link>
    </div>
);

const EmptyState = ({ text }) => (
    <div className="flex-1 flex items-center justify-center rounded-xl bg-gray-50 text-gray-400 text-sm py-12">{text}</div>
);

const HomePage = () => {
    const { posts } = usePosts();
    const slideImages = [
        '/images/slide1.jpg',
        '/images/slide2.jpg',
        '/images/slide3.jpg',
        '/images/slide4.jpg'
    ];

    const notices = posts.filter(p => p.category === 'notice').slice(0, 5);
    const photos = posts.filter(p => p.category === 'gallery').slice(0, 4);
    const videos = posts.filter(p => p.category === 'video').slice(0, 1);

    return (
        <div className="flex flex-col">
            {/* Hero Section */}
            <section className="relative min-h-[640px] md:min-h-[720px] flex items-center bg-secondary overflow-hidden pb-24">
                <HeroSlider images={slideImages} interval={6000} />
                <div className="container mx-auto px-4 relative z-10 text-white">
                    <div className="max-w-2xl animate-fade-in-up">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-sm font-semibold text-white/90">
                            <span className="w-2 h-2 rounded-full bg-[#4DB8E8] animate-pulse" />
                            주거복지문화운동본부
                        </span>
                        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-6 leading-[1.2] tracking-tight drop-shadow-lg">
                            집은 사람을 품고 <br />
                            <span className="bg-gradient-to-r from-[#4DB8E8] to-[#8FE3FF] bg-clip-text text-transparent">희망</span>은 삶을 바꿉니다.
                        </h1>
                        <p className="text-lg md:text-xl text-white/80 mb-10 leading-relaxed">
                            주거소외계층에게 쾌적하고 안전한 주거환경을 제공하여{' '}<br className="hidden sm:block" />
                            삶의 질을 높이고 더불어 사는 사회를 만들어갑니다.
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <Link to="/about/intro" className="group bg-primary hover:bg-primary-dark text-white px-8 py-4 rounded-full font-bold text-lg transition-all flex items-center gap-2 shadow-lg shadow-primary/30">
                                운동본부 소개 <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                            <Link to="/projects" className="px-8 py-4 rounded-full font-bold text-lg border border-white/40 bg-white/5 hover:bg-white hover:text-secondary backdrop-blur-sm transition-all">
                                주요사업 보기
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quick Links (overlapping hero) */}
            <section className="relative z-20 -mt-20 pb-8">
                <div className="container mx-auto px-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-0 md:bg-white md:rounded-3xl md:shadow-2xl md:shadow-secondary/10 md:divide-x md:divide-gray-100 overflow-hidden">
                        {quickLinks.map(({ to, icon: Icon, title, desc, color }) => (
                            <Link key={to} to={to} className="group flex items-center gap-4 p-5 md:p-7 bg-white rounded-2xl md:rounded-none shadow-lg md:shadow-none hover:bg-gray-50 transition-colors">
                                <span className={`shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                                    <Icon size={24} />
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-bold text-gray-900 group-hover:text-primary transition-colors text-sm md:text-base">{title}</span>
                                    <span className="hidden sm:block text-xs md:text-sm text-gray-500 mt-0.5 truncate">{desc}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Focus Areas */}
            <section className="py-20 md:py-24 bg-gray-50">
                <div className="container mx-auto px-4">
                    <SectionHeading
                        eyebrow="Focus Areas"
                        title="주요 활동 분야"
                        action={
                            <Link to="/projects" className="hidden md:flex items-center gap-1 text-gray-500 hover:text-primary transition-colors">
                                전체보기 <ChevronRight size={20} />
                            </Link>
                        }
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {focusAreas.map((item) => (
                            <Link key={item.title} to={item.to} className="group flex flex-col bg-white rounded-3xl overflow-hidden shadow-sm ring-1 ring-gray-100 hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300">
                                <div className="h-56 relative overflow-hidden bg-gray-200">
                                    <img src={item.image} alt={item.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-transparent" />
                                    <span className={`absolute top-4 left-4 ${item.badgeClass} text-white text-xs font-bold px-3 py-1 rounded-full shadow`}>{item.badge}</span>
                                </div>
                                <div className="p-8 flex flex-col flex-1">
                                    <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors">{item.title}</h3>
                                    <p className="text-gray-600 mb-6 leading-relaxed flex-1">{item.desc}</p>
                                    <span className="inline-flex items-center text-primary font-bold gap-1 group-hover:gap-2 transition-all">
                                        자세히 보기 <ArrowRight size={16} />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Mission Band */}
            <section className="relative overflow-hidden bg-gradient-to-br from-secondary via-secondary to-primary-dark text-white">
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/30 rounded-full blur-3xl" />
                <div className="absolute -bottom-32 -left-20 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
                <div className="container mx-auto px-4 py-16 md:py-20 relative flex flex-col md:flex-row md:items-center md:justify-between gap-8">
                    <div>
                        <p className="text-[#8FE3FF] font-semibold mb-3">함께 만드는 주거복지 문화</p>
                        <h2 className="text-2xl md:text-3xl font-bold leading-snug">
                            좋은 사례를 나누고, 함께하는 파트너와 함께<br className="hidden md:block" />
                            더불어 사는 주거 문화를 만들어갑니다.
                        </h2>
                    </div>
                    <div className="flex flex-wrap gap-3 shrink-0">
                        <Link to="/best-practices" className="px-6 py-3 rounded-full bg-white text-secondary font-bold hover:bg-[#E6F6FD] transition-colors flex items-center gap-2">
                            우수사례 보기 <ArrowRight size={18} />
                        </Link>
                        <Link to="/social-partners" className="px-6 py-3 rounded-full border border-white/40 font-bold hover:bg-white/10 transition-colors">
                            사회공헌 파트너
                        </Link>
                    </div>
                </div>
            </section>

            {/* News & Gallery Section */}
            <section className="py-20 md:py-24 bg-white">
                <div className="container mx-auto px-4">
                    <SectionHeading eyebrow="News & Community" title="소식 및 갤러리" />

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Column 1: Notice / News */}
                        <div className="bg-white rounded-3xl p-8 ring-1 ring-gray-100 shadow-sm h-full flex flex-col transition-all hover:shadow-xl">
                            <PanelHeader icon={Bell} title="공지사항 / 뉴스" to="/news/notice" />
                            {notices.length === 0 ? <EmptyState text="등록된 소식이 없습니다." /> : (
                                <ul className="flex-1 divide-y divide-gray-100">
                                    {notices.map((item) => {
                                        const d = new Date(item.date);
                                        const valid = !isNaN(d);
                                        return (
                                            <li key={item.id}>
                                                <Link to={`/news/notice/${item.id}`} className="group flex items-center gap-4 py-3.5">
                                                    <span className="shrink-0 w-14 text-center rounded-xl bg-gray-50 group-hover:bg-primary/10 py-1.5 transition-colors">
                                                        <span className="block text-lg font-bold text-gray-800 group-hover:text-primary leading-none">{valid ? String(d.getDate()).padStart(2, '0') : '-'}</span>
                                                        <span className="block text-[11px] text-gray-400 mt-1">{valid ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}` : ''}</span>
                                                    </span>
                                                    <span className="font-medium text-gray-800 group-hover:text-primary transition-colors line-clamp-2">{item.title}</span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>

                        {/* Column 2: Photo Gallery */}
                        <div className="bg-white rounded-3xl p-8 ring-1 ring-gray-100 shadow-sm h-full flex flex-col transition-all hover:shadow-xl">
                            <PanelHeader icon={ImageIcon} title="사진 갤러리" to="/news/gallery" />
                            {photos.length === 0 ? <EmptyState text="등록된 사진이 없습니다." /> : (
                                <div className="grid grid-cols-2 gap-3 flex-1">
                                    {photos.map((item) => (
                                        <Link key={item.id} to={`/news/gallery/${item.id}`} className="group block relative aspect-square rounded-2xl overflow-hidden bg-gray-100">
                                            <img src={item.image || '/images/placeholder.jpg'} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                                                <span className="text-white text-xs font-medium line-clamp-2">{item.title}</span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Column 3: Video Gallery */}
                        <div className="bg-white rounded-3xl p-8 ring-1 ring-gray-100 shadow-sm h-full flex flex-col transition-all hover:shadow-xl">
                            <PanelHeader icon={PlayCircle} title="영상 갤러리" to="/news/video" />
                            {videos.length === 0 ? <EmptyState text="등록된 영상이 없습니다." /> : (
                                <div className="flex flex-col gap-4 flex-1">
                                    {videos.map((item) => {
                                        let videoId = '';
                                        if (item.videoUrl) {
                                            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                                            const match = item.videoUrl.match(regExp);
                                            videoId = (match && match[2].length === 11) ? match[2] : null;
                                        }
                                        return (
                                            <Link key={item.id} to={`/news/video/${item.id}`} className="group block relative aspect-video rounded-2xl overflow-hidden bg-gray-900">
                                                {videoId ? (
                                                    <img src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`} alt={item.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                                                ) : item.image ? (
                                                    <img src={item.image} alt={item.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500 text-sm">No Video</div>
                                                )}
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="w-16 h-16 bg-white/25 backdrop-blur rounded-full flex items-center justify-center group-hover:scale-110 group-hover:bg-primary transition-all shadow-lg">
                                                        <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[13px] border-l-white border-b-[8px] border-b-transparent ml-1"></div>
                                                    </div>
                                                </div>
                                                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                                                    <p className="text-white text-sm font-medium line-clamp-1">{item.title}</p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HomePage;
