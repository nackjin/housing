import React from 'react';
import { Target, Users, Globe, BookOpen, Award, Mic, HeartHandshake, Heart } from 'lucide-react';

const Intro = () => {
    return (
        <div className="space-y-20">
            {/* Overview Section */}
            <section className="relative text-center max-w-4xl mx-auto space-y-6 px-6 py-14 md:py-16 rounded-[2rem] overflow-hidden bg-gradient-to-br from-secondary via-secondary to-primary">
                <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary/30 rounded-full blur-3xl" aria-hidden="true" />
                <div className="absolute -bottom-20 -left-16 w-72 h-72 bg-white/10 rounded-full blur-3xl" aria-hidden="true" />

                <span className="relative inline-block px-4 py-1.5 rounded-full bg-white/10 text-white/90 text-sm font-semibold tracking-wide backdrop-blur-sm border border-white/20">
                    국토교통부 등록 비영리민간단체
                </span>

                <h3 className="relative text-2xl md:text-3xl font-bold leading-normal">
                    <span className="block mb-2 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                        진정한 의미의 '주거 복지' 실현
                    </span>
                    <span className="text-white/95">주거복지문화운동본부가 앞장서겠습니다.</span>
                </h3>
                <p className="relative text-blue-50/90 leading-loose text-lg text-justify md:text-center break-keep">
                    주거복지문화운동본부는 주거 취약계층의 주거 안정뿐만 아니라, <br className="hidden md:block" />
                    교육과 문화 접촉 기회를 확대하여 진정한 의미의 '주거 복지'를 실현하기 위해 설립되었습니다.
                </p>
                <p className="relative text-blue-50/90 leading-loose text-lg text-justify md:text-center break-keep">
                    우리는 주거 환경의 격차를 줄이고, 여성·장애인·청년 등 다양한 계층의 자립 생활을 지원함으로써 <br className="hidden md:block" />
                    국민의 삶의 질을 높이고 대한민국 주거복지 문화를 발전시키는 데 이바지하고 있습니다.
                </p>
            </section>

            {/* Mission Section */}
            <section>
                <div className="text-center mb-12">
                    <span className="text-primary font-bold tracking-wider uppercase text-sm">Our Mission</span>
                    <h3 className="text-3xl font-bold text-gray-900 mt-2">핵심 가치 및 미션</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Mission Item 1 */}
                    <div className="relative bg-gray-50 rounded-2xl p-8 hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-transparent hover:border-gray-100 group overflow-hidden">
                        <span className="absolute top-6 right-7 text-5xl font-black text-gray-100 group-hover:text-primary/10 transition-colors select-none">01</span>
                        <div className="relative w-14 h-14 bg-gradient-to-br from-blue-100 to-primary/20 text-primary rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <Target size={28} />
                        </div>
                        <h4 className="relative text-xl font-bold text-gray-900 mb-3">주거환경 격차 해소</h4>
                        <p className="relative text-gray-600 leading-relaxed">
                            주거 취약계층을 위한 환경 개선 및 실질적인 정책 제안을 통해 격차를 줄여나갑니다.
                        </p>
                    </div>

                    {/* Mission Item 2 */}
                    <div className="relative bg-gray-50 rounded-2xl p-8 hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-transparent hover:border-gray-100 group overflow-hidden">
                        <span className="absolute top-6 right-7 text-5xl font-black text-gray-100 group-hover:text-green-100 transition-colors select-none">02</span>
                        <div className="relative w-14 h-14 bg-gradient-to-br from-green-100 to-green-200/60 text-green-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <Users size={28} />
                        </div>
                        <h4 className="relative text-xl font-bold text-gray-900 mb-3">자립과 상생</h4>
                        <p className="relative text-gray-600 leading-relaxed">
                            여성, 장애인, 1인 가구의 자립을 지원하고 함께 살아가는 사회를 위한 인식 개선 교육을 진행합니다.
                        </p>
                    </div>

                    {/* Mission Item 3 */}
                    <div className="relative bg-gray-50 rounded-2xl p-8 hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-transparent hover:border-gray-100 group overflow-hidden">
                        <span className="absolute top-6 right-7 text-5xl font-black text-gray-100 group-hover:text-orange-100 transition-colors select-none">03</span>
                        <div className="relative w-14 h-14 bg-gradient-to-br from-orange-100 to-orange-200/60 text-orange-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <Globe size={28} />
                        </div>
                        <h4 className="relative text-xl font-bold text-gray-900 mb-3">문화의 확산</h4>
                        <p className="relative text-gray-600 leading-relaxed">
                            '대한민국 주거복지문화대상'을 통해 숨어있는 우수 사례를 발굴하고 널리 전파합니다.
                        </p>
                    </div>

                    {/* Mission Item 4 */}
                    <div className="relative bg-gray-50 rounded-2xl p-8 hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-transparent hover:border-gray-100 group overflow-hidden">
                        <span className="absolute top-6 right-7 text-5xl font-black text-gray-100 group-hover:text-purple-100 transition-colors select-none">04</span>
                        <div className="relative w-14 h-14 bg-gradient-to-br from-purple-100 to-purple-200/60 text-purple-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <BookOpen size={28} />
                        </div>
                        <h4 className="relative text-xl font-bold text-gray-900 mb-3">미래 세대 육성</h4>
                        <p className="relative text-gray-600 leading-relaxed">
                            청년 및 아동·청소년을 위한 미래 주거 교육 프로그램을 운영하여 건강한 주거관을 확립합니다.
                        </p>
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="relative rounded-3xl p-10 md:p-16 overflow-hidden bg-gradient-to-br from-gray-50 to-blue-50/60 border border-blue-100/50">
                <div className="text-center mb-12">
                    <span className="text-primary font-bold tracking-wider uppercase text-sm">Achivements</span>
                    <h3 className="text-3xl font-bold text-gray-900 mt-2">숫자로 보는 우리의 발자취</h3>
                    <p className="text-gray-600 mt-4">저희는 현장과 정책을 잇는 가교로서 쉼 없이 활동해왔습니다.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {/* Stat 1 */}
                    <div className="text-center bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-shadow">
                        <Award className="mx-auto text-primary mb-4" size={32} />
                        <div className="text-4xl font-black bg-gradient-to-br from-primary to-secondary bg-clip-text text-transparent mb-1">제8회</div>
                        <div className="text-sm text-gray-500 font-medium mb-3">2018~2025</div>
                        <p className="text-gray-600 text-sm break-keep">대한민국 주거복지문화대상 개최 및 우수사례 보고</p>
                    </div>

                    {/* Stat 2 */}
                    <div className="text-center bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-shadow">
                        <Mic className="mx-auto text-green-600 mb-4" size={32} />
                        <div className="text-4xl font-black bg-gradient-to-br from-green-500 to-green-700 bg-clip-text text-transparent mb-1">900회+</div>
                        <div className="text-sm text-gray-500 font-medium mb-3">2025.12 기준</div>
                        <p className="text-gray-600 text-sm break-keep">찾아가는 직장 내 장애인 인식개선 무료 교육 돌파</p>
                    </div>

                    {/* Stat 3 */}
                    <div className="text-center bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-shadow">
                        <HeartHandshake className="mx-auto text-orange-600 mb-4" size={32} />
                        <div className="text-4xl font-black bg-gradient-to-br from-orange-500 to-orange-700 bg-clip-text text-transparent mb-1">80개</div>
                        <div className="text-sm text-gray-500 font-medium mb-3">2022~2025</div>
                        <p className="text-gray-600 text-sm break-keep">주거복지 발전을 위한 민관 공동협약 기관 체결</p>
                    </div>

                    {/* Stat 4 */}
                    <div className="text-center bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-shadow">
                        <Heart className="mx-auto text-purple-600 mb-4" size={32} />
                        <div className="text-4xl font-black bg-gradient-to-br from-purple-500 to-purple-700 bg-clip-text text-transparent mb-1">All</div>
                        <div className="text-sm text-gray-500 font-medium mb-3">전 세대</div>
                        <p className="text-gray-600 text-sm break-keep">어린이·청소년부터 청년, 신혼부부, 중장년 1인 가구까지</p>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Intro;
