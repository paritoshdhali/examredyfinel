const PrimePopup = ({ onClose, plans, onSelectPlan }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto fade-in">
                <div className="p-6 border-b flex justify-between items-center">
                    <h2 className="text-3xl font-bold gradient-text">Upgrade to Prime</h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6">
                    <p className="text-center text-gray-600 mb-8">
                        You've reached your free practice limit. Upgrade to continue learning!
                    </p>

                    <div className="grid md:grid-cols-3 gap-6">
                        {/* Subscription Plans */}
                        {plans && plans.map((plan) => (
                            <div key={plan.id} className="card text-center hover:scale-105">
                                <div className="bg-gradient-to-br from-primary-400 to-accent-500 text-white p-6 rounded-t-xl">
                                    <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                                    <p className="text-4xl font-bold">₹{plan.price}</p>
                                    <p className="text-sm opacity-90 mt-1">{plan.duration_hours} hours access</p>
                                </div>
                                <div className="p-6">
                                    <ul className="space-y-3 mb-6 text-left text-sm">
                                        <li className="flex items-center">
                                            <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                            Unlimited Practice
                                        </li>
                                        <li className="flex items-center">
                                            <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                            AI-Powered Explanations
                                        </li>
                                        <li className="flex items-center">
                                            <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                            Group Practice Mode
                                        </li>
                                    </ul>
                                    <button
                                        onClick={() => onSelectPlan(plan)}
                                        className="w-full btn-primary"
                                    >
                                        Subscribe Now
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* Referral Option */}
                        <div className="card text-center hover:scale-105 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-500">
                            <div className="p-6">
                                <div className="text-5xl mb-4">🎁</div>
                                <h3 className="text-2xl font-bold text-green-800 mb-2">Refer & Earn</h3>
                                <p className="text-green-700 font-semibold mb-4">Get 1.5 Hours FREE!</p>
                            </div>
                            <div className="px-6 pb-6">
                                <p className="text-sm text-gray-700 mb-6">
                                    Share your referral link. When your friend practices for 2 different days, you get 1.5 hours of free access!
                                </p>
                                <button
                                    onClick={() => {
                                        const user = JSON.parse(localStorage.getItem('user') || '{}');
                                        const referralLink = `${window.location.origin}?ref=${user.referralCode}`;
                                        navigator.clipboard.writeText(referralLink);
                                        alert('Referral link copied to clipboard!');
                                    }}
                                    className="w-full bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-all"
                                >
                                    Copy Referral Link
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrimePopup;
