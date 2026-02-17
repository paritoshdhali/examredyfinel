import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { subscriptionAPI } from '../services/api';

const Header = ({ user, onLogout }) => {
    const [subscription, setSubscription] = useState(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        if (user) {
            fetchSubscription();
        }
    }, [user]);

    const fetchSubscription = async () => {
        try {
            const response = await subscriptionAPI.getMySubscription();
            setSubscription(response.data);
        } catch (error) {
            console.error('Failed to fetch subscription:', error);
        }
    };

    const getStatusBadge = () => {
        if (!user) return null;

        if (subscription?.hasSubscription) {
            if (subscription.type === 'referral') {
                return (
                    <span className="px-3 py-1 bg-gradient-to-r from-green-400 to-emerald-500 text-white text-xs font-bold rounded-full">
                        REFERRAL BONUS
                    </span>
                );
            }
            return (
                <span className="px-3 py-1 bg-gradient-to-r from-yellow-400 to-amber-500 text-white text-xs font-bold rounded-full">
                    ⭐ PRIME
                </span>
            );
        }
        return (
            <span className="px-3 py-1 bg-gray-200 text-gray-700 text-xs font-semibold rounded-full">
                FREE USER
            </span>
        );
    };

    return (
        <header className="bg-white shadow-lg sticky top-0 z-50">
            <div className="container mx-auto px-4 py-4">
                <div className="flex items-center justify-between">
                    {/* Logo */}
                    <Link to="/" className="flex items-center space-x-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-xl">E</span>
                        </div>
                        <span className="text-2xl font-bold gradient-text">ExamRedy</span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center space-x-6">
                        <Link to="/" className="text-gray-700 hover:text-primary-600 font-medium transition-colors">
                            Home
                        </Link>
                        {user && (
                            <>
                                <Link to="/practice" className="text-gray-700 hover:text-primary-600 font-medium transition-colors">
                                    Practice
                                </Link>
                                <Link to="/prime" className="text-gray-700 hover:text-primary-600 font-medium transition-colors">
                                    Prime
                                </Link>
                                <Link to="/group" className="text-gray-700 hover:text-primary-600 font-medium transition-colors">
                                    Group Practice
                                </Link>
                                {user.isAdmin && (
                                    <Link to="/admin" className="text-gray-700 hover:text-primary-600 font-medium transition-colors">
                                        Admin
                                    </Link>
                                )}
                            </>
                        )}
                    </nav>

                    {/* User Section */}
                    <div className="hidden md:flex items-center space-x-4">
                        {user ? (
                            <>
                                {getStatusBadge()}
                                <div className="flex items-center space-x-3">
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-gray-800">{user.name}</p>
                                        <p className="text-xs text-gray-500">{user.email}</p>
                                    </div>
                                    <button
                                        onClick={onLogout}
                                        className="px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                                    >
                                        Logout
                                    </button>
                                </div>
                            </>
                        ) : (
                            <Link to="/login" className="btn-primary">
                                Login / Register
                            </Link>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="md:hidden p-2 rounded-lg hover:bg-gray-100"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {isMenuOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>

                {/* Mobile Menu */}
                {isMenuOpen && (
                    <div className="md:hidden mt-4 pb-4 border-t pt-4">
                        <nav className="flex flex-col space-y-3">
                            <Link to="/" className="text-gray-700 hover:text-primary-600 font-medium">
                                Home
                            </Link>
                            {user && (
                                <>
                                    <Link to="/practice" className="text-gray-700 hover:text-primary-600 font-medium">
                                        Practice
                                    </Link>
                                    <Link to="/prime" className="text-gray-700 hover:text-primary-600 font-medium">
                                        Prime
                                    </Link>
                                    <Link to="/group" className="text-gray-700 hover:text-primary-600 font-medium">
                                        Group Practice
                                    </Link>
                                    {user.isAdmin && (
                                        <Link to="/admin" className="text-gray-700 hover:text-primary-600 font-medium">
                                            Admin
                                        </Link>
                                    )}
                                    <div className="pt-3 border-t">
                                        {getStatusBadge()}
                                        <p className="text-sm font-semibold text-gray-800 mt-2">{user.name}</p>
                                        <button
                                            onClick={onLogout}
                                            className="mt-3 w-full px-4 py-2 bg-red-500 text-white rounded-lg font-medium"
                                        >
                                            Logout
                                        </button>
                                    </div>
                                </>
                            )}
                            {!user && (
                                <Link to="/login" className="btn-primary text-center">
                                    Login / Register
                                </Link>
                            )}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
