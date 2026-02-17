import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { structureAPI, mcqAPI, subscriptionAPI } from '../services/api';
import MCQSession from '../components/MCQSession';
import PrimePopup from '../components/PrimePopup';

const Practice = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [step, setStep] = useState('mode'); // mode, category, subject, chapter, session
    const [practiceMode, setPracticeMode] = useState(null); // 'individual' or 'group'

    // Data states
    const [categories, setCategories] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [chapters, setChapters] = useState([]);
    const [languages, setLanguages] = useState([]);

    // Selected values
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [selectedLanguage, setSelectedLanguage] = useState(null);

    // Session states
    const [sessionData, setSessionData] = useState(null);
    const [showPrimePopup, setShowPrimePopup] = useState(false);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchInitialData();
        if (location.state?.category) {
            setSelectedCategory(location.state.category);
            setStep('subject');
        }
    }, []);

    const fetchInitialData = async () => {
        try {
            const [categoriesRes, languagesRes, plansRes] = await Promise.all([
                structureAPI.getCategories(),
                structureAPI.getLanguages(),
                subscriptionAPI.getPlans()
            ]);
            setCategories(categoriesRes.data.categories);
            setLanguages(languagesRes.data.languages);
            setPlans(plansRes.data.plans);
            if (languagesRes.data.languages.length > 0) {
                setSelectedLanguage(languagesRes.data.languages[0].id);
            }
        } catch (error) {
            console.error('Failed to fetch initial data:', error);
        }
    };

    const handleCategorySelect = async (category) => {
        setSelectedCategory(category);
        setStep('subject');
        setLoading(true);
        try {
            const response = await structureAPI.getSubjects({ categoryId: category.id });
            setSubjects(response.data.subjects);
        } catch (error) {
            console.error('Failed to fetch subjects:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubjectSelect = async (subject) => {
        setSelectedSubject(subject);
        setStep('chapter');
        setLoading(true);
        try {
            const response = await structureAPI.getChapters(subject.id);
            setChapters(response.data.chapters);
        } catch (error) {
            console.error('Failed to fetch chapters:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleChapterSelect = (chapter) => {
        setSelectedChapter(chapter);
    };

    const handleStartPractice = async () => {
        if (!selectedSubject || !selectedChapter) {
            alert('Please select subject and chapter');
            return;
        }

        setLoading(true);
        try {
            const response = await mcqAPI.startSession({
                subjectId: selectedSubject.id,
                chapterId: selectedChapter.id,
                languageId: selectedLanguage
            });

            setSessionData(response.data);
            setStep('session');
        } catch (error) {
            if (error.response?.data?.limitReached) {
                setShowPrimePopup(true);
            } else {
                alert(error.response?.data?.error || 'Failed to start session');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleModeSelect = (mode) => {
        setPracticeMode(mode);
        if (mode === 'group') {
            navigate('/group');
        } else {
            setStep('category');
        }
    };

    if (step === 'mode') {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto max-w-6xl">
                    <h1 className="text-4xl font-bold text-center mb-4 gradient-text">Choose Practice Mode</h1>
                    <p className="text-center text-gray-700 mb-12 text-lg">Select how you want to practice today</p>

                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <div onClick={() => handleModeSelect('individual')} className="card cursor-pointer hover:scale-105">
                            <div className="text-center p-8">
                                <div className="text-6xl mb-4">👤</div>
                                <h2 className="text-3xl font-bold mb-4">Individual Practice</h2>
                                <p className="text-gray-600 mb-6">Practice at your own pace with personalized questions</p>
                                <div className="space-y-2 text-left text-sm text-gray-700">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Unique questions every time
                                    </div>
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Instant explanations
                                    </div>
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Track your progress
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div onClick={() => handleModeSelect('group')} className="card cursor-pointer hover:scale-105 border-2 border-accent-500">
                            <div className="text-center p-8">
                                <div className="text-6xl mb-4">👥</div>
                                <h2 className="text-3xl font-bold mb-4">Group Competition</h2>
                                <p className="text-gray-600 mb-6">Compete with friends in real-time challenges</p>
                                <div className="space-y-2 text-left text-sm text-gray-700">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Challenge your friends
                                    </div>
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Real-time leaderboard
                                    </div>
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        See who scores highest
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'category') {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto max-w-6xl">
                    <button onClick={() => setStep('mode')} className="mb-6 text-primary-600 hover:text-primary-700 flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-4xl font-bold mb-8 gradient-text">Select Category</h1>
                    <div className="grid md:grid-cols-3 gap-6">
                        {categories.map((category) => (
                            <div key={category.id} onClick={() => handleCategorySelect(category)} className="card cursor-pointer hover:scale-105">
                                <div className="text-center p-6">
                                    <div className="text-5xl mb-4">📚</div>
                                    <h3 className="text-xl font-bold mb-2">{category.name}</h3>
                                    <p className="text-sm text-gray-600">{category.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'subject') {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto max-w-6xl">
                    <button onClick={() => setStep('category')} className="mb-6 text-primary-600 hover:text-primary-700 flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-4xl font-bold mb-8 gradient-text">Select Subject</h1>
                    {loading ? (
                        <div className="flex justify-center"><div className="spinner"></div></div>
                    ) : (
                        <div className="grid md:grid-cols-3 gap-6">
                            {subjects.map((subject) => (
                                <div key={subject.id} onClick={() => handleSubjectSelect(subject)} className="card cursor-pointer hover:scale-105">
                                    <h3 className="text-xl font-bold mb-2">{subject.name}</h3>
                                    <p className="text-sm text-gray-600">{subject.board_name} - {subject.class_name}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (step === 'chapter') {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto max-w-6xl">
                    <button onClick={() => setStep('subject')} className="mb-6 text-primary-600 hover:text-primary-700 flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-4xl font-bold mb-8 gradient-text">Select Chapter</h1>

                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
                        <select value={selectedLanguage} onChange={(e) => setSelectedLanguage(e.target.value)} className="w-full max-w-xs px-4 py-2 border border-gray-300 rounded-lg">
                            {languages.map((lang) => (
                                <option key={lang.id} value={lang.id}>{lang.name}</option>
                            ))}
                        </select>
                    </div>

                    {loading ? (
                        <div className="flex justify-center"><div className="spinner"></div></div>
                    ) : (
                        <>
                            <div className="grid md:grid-cols-3 gap-6 mb-8">
                                {chapters.map((chapter) => (
                                    <div key={chapter.id} onClick={() => handleChapterSelect(chapter)}
                                        className={`card cursor-pointer hover:scale-105 ${selectedChapter?.id === chapter.id ? 'border-2 border-primary-500' : ''}`}>
                                        <h3 className="text-lg font-bold">{chapter.name}</h3>
                                        {chapter.chapter_number && <p className="text-sm text-gray-600">Chapter {chapter.chapter_number}</p>}
                                    </div>
                                ))}
                            </div>

                            {selectedChapter && (
                                <div className="text-center">
                                    <button onClick={handleStartPractice} disabled={loading} className="btn-primary">
                                        {loading ? 'Starting...' : 'Start Practice'}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        );
    }

    if (step === 'session' && sessionData) {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto">
                    <MCQSession
                        questions={sessionData.questions}
                        onSubmitAnswer={mcqAPI.submitAnswer}
                        onCompleteSession={mcqAPI.completeSession}
                        sessionId={sessionData.sessionId}
                    />
                </div>
            </div>
        );
    }

    if (showPrimePopup) {
        return <PrimePopup plans={plans} onClose={() => setShowPrimePopup(false)} onSelectPlan={(plan) => navigate('/prime', { state: { plan } })} />;
    }

    return null;
};

export default Practice;
