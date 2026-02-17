import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CategorySlider from '../components/CategorySlider';
import { structureAPI } from '../services/api';

const Home = () => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const response = await structureAPI.getCategories();
            setCategories(response.data.categories);
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCategoryClick = (category) => {
        navigate('/practice', { state: { category } });
    };

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative py-20 px-4 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-500 via-accent-500 to-purple-600 opacity-10"></div>
                <div className="container mx-auto relative z-10">
                    <div className="text-center max-w-4xl mx-auto">
                        <h1 className="text-5xl md:text-7xl font-bold mb-6 gradient-text animate-fade-in">
                            Master Your Exams with AI-Powered Practice
                        </h1>
                        <p className="text-xl md:text-2xl text-gray-700 mb-8 animate-slide-up">
                            Unlimited MCQs for School, University, UPSC, SSC, Banking, Railway & More
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up">
                            <button onClick={() => navigate('/practice')} className="btn-primary text-lg px-8 py-4">
                                Start Practicing Now 🚀
                            </button>
                            <button onClick={() => navigate('/prime')} className="btn-secondary text-lg px-8 py-4">
                                Go Prime ⭐
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-16 px-4 bg-white">
                <div className="container mx-auto">
                    <h2 className="text-4xl font-bold text-center mb-12 gradient-text">Why Choose ExamRedy?</h2>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="card text-center">
                            <div className="text-6xl mb-4">🤖</div>
                            <h3 className="text-2xl font-bold mb-3">AI-Powered</h3>
                            <p className="text-gray-600">
                                Get intelligent explanations and personalized question recommendations powered by advanced AI
                            </p>
                        </div>
                        <div className="card text-center">
                            <div className="text-6xl mb-4">📚</div>
                            <h3 className="text-2xl font-bold mb-3">Vast Question Bank</h3>
                            <p className="text-gray-600">
                                Access thousands of MCQs across all subjects, updated regularly with new content
                            </p>
                        </div>
                        <div className="card text-center">
                            <div className="text-6xl mb-4">🎯</div>
                            <h3 className="text-2xl font-bold mb-3">Exam-Focused</h3>
                            <p className="text-gray-600">
                                Practice questions designed specifically for your target exam with detailed solutions
                            </p>
                        </div>
                        <div className="card text-center">
                            <div className="text-6xl mb-4">👥</div>
                            <h3 className="text-2xl font-bold mb-3">Group Practice</h3>
                            <p className="text-gray-600">
                                Compete with friends in real-time group sessions and track your performance
                            </p>
                        </div>
                        <div className="card text-center">
                            <div className="text-6xl mb-4">📊</div>
                            <h3 className="text-2xl font-bold mb-3">Track Progress</h3>
                            <p className="text-gray-600">
                                Monitor your improvement with detailed analytics and performance reports
                            </p>
                        </div>
                        <div className="card text-center">
                            <div className="text-6xl mb-4">🌐</div>
                            <h3 className="text-2xl font-bold mb-3">Multi-Language</h3>
                            <p className="text-gray-600">
                                Practice in your preferred language - supports all major Indian languages
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories Section */}
            <section className="py-16 px-4">
                <div className="container mx-auto">
                    <h2 className="text-4xl font-bold text-center mb-4 gradient-text">Choose Your Category</h2>
                    <p className="text-center text-gray-600 mb-12 text-lg">
                        Select from our wide range of exam categories
                    </p>
                    {loading ? (
                        <div className="flex justify-center">
                            <div className="spinner"></div>
                        </div>
                    ) : (
                        <CategorySlider categories={categories} onCategoryClick={handleCategoryClick} />
                    )}
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20 px-4 bg-gradient-to-r from-primary-500 to-accent-500">
                <div className="container mx-auto text-center text-white">
                    <h2 className="text-4xl md:text-5xl font-bold mb-6">
                        Ready to Ace Your Exams?
                    </h2>
                    <p className="text-xl mb-8 opacity-90">
                        Join thousands of students who are preparing smarter with ExamRedy
                    </p>
                    <button
                        onClick={() => navigate('/login')}
                        className="bg-white text-primary-600 px-8 py-4 rounded-lg font-bold text-lg hover:shadow-2xl transform hover:scale-105 transition-all"
                    >
                        Get Started Free
                    </button>
                </div>
            </section>
        </div>
    );
};

export default Home;
