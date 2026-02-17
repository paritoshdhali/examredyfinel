import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { subscriptionAPI } from '../services/api';

const Prime = () => {
    const location = useLocation();
    const [plans, setPlans] = useState([]);
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [plansRes, subRes] = await Promise.all([
                subscriptionAPI.getPlans(),
                subscriptionAPI.getMySubscription()
            ]);
            setPlans(plansRes.data.plans);
            setSubscription(subRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectPlan = async (plan) => {
        try {
            const response = await subscriptionAPI.createOrder({ planId: plan.id });

            const options = {
                key: response.data.razorpayKeyId,
                amount: response.data.amount,
                currency: response.data.currency,
                name: 'ExamRedy',
                description: response.data.planName,
                order_id: response.data.orderId,
                handler: async function (razorpayResponse) {
                    try {
                        await subscriptionAPI.verifyPayment({
                            orderId: response.data.orderId,
                            paymentId: razorpayResponse.razorpay_payment_id,
                            signature: razorpayResponse.razorpay_signature
                        });
                        alert('Subscription activated successfully!');
                        window.location.reload();
                    } catch (error) {
                        alert('Payment verification failed');
                    }
                },
                prefill: {
                    email: user.email,
                    name: user.name
                },
                theme: {
                    color: '#0ea5e9'
                }
            };

            const razorpay = new window.Razorpay(options);
            razorpay.open();
        } catch (error) {
            alert('Failed to create payment order');
        }
    };

    const copyReferralLink = () => {
        const referralLink = `${window.location.origin}?ref=${user.referralCode}`;
        navigator.clipboard.writeText(referralLink);
        alert('Referral link copied to clipboard!');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-12 px-4">
            <div className="container mx-auto max-w-6xl">
                <div className="text-center mb-12">
                    <h1 className="text-5xl font-bold gradient-text mb-4">Upgrade to Prime</h1>
                    <p className="text-xl text-gray-700">Unlock unlimited practice and advanced features</p>
                </div>

                {subscription?.hasSubscription && (
                    <div className="max-w-2xl mx-auto mb-12 p-6 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-500 rounded-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-2xl font-bold text-green-800 mb-2">
                                    {subscription.type === 'referral' ? '🎁 Referral Bonus Active' : '⭐ Prime Active'}
                                </h3>
                                {subscription.planName && <p className="text-green-700">{subscription.planName}</p>}
                                <p className="text-sm text-green-600 mt-2">
                                    Expires: {new Date(subscription.expiresAt).toLocaleString()}
                                </p>
                                <p className="text-sm text-green-600">
                                    {subscription.hoursRemaining} hours remaining
                                </p>
                            </div>
                            <div className="text-6xl">✅</div>
                        </div>
                    </div>
                )}

                <div className="grid md:grid-cols-3 gap-8 mb-12">
                    {plans.map((plan) => (
                        <div key={plan.id} className="card hover:scale-105 text-center">
                            <div className="bg-gradient-to-br from-primary-400 to-accent-500 text-white p-8 rounded-t-xl">
                                <h3 className="text-3xl font-bold mb-3">{plan.name}</h3>
                                <div className="text-5xl font-bold mb-2">₹{plan.price}</div>
                                <p className="text-lg opacity-90">{plan.duration_hours} hours</p>
                            </div>
                            <div className="p-8">
                                <ul className="space-y-4 mb-8 text-left">
                                    <li className="flex items-start">
                                        <svg className="w-6 h-6 text-green-500 mr-3 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>Unlimited MCQ Practice</span>
                                    </li>
                                    <li className="flex items-start">
                                        <svg className="w-6 h-6 text-green-500 mr-3 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>AI-Powered Explanations</span>
                                    </li>
                                    <li className="flex items-start">
                                        <svg className="w-6 h-6 text-green-500 mr-3 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>Group Practice Mode</span>
                                    </li>
                                    <li className="flex items-start">
                                        <svg className="w-6 h-6 text-green-500 mr-3 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>Detailed Performance Analytics</span>
                                    </li>
                                    <li className="flex items-start">
                                        <svg className="w-6 h-6 text-green-500 mr-3 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>Multi-Language Support</span>
                                    </li>
                                </ul>
                                <button onClick={() => handleSelectPlan(plan)} className="w-full btn-primary text-lg py-4">
                                    Subscribe Now
                                </button>
                            </div>
                        </div>
                    ))}

                    {/* Referral Card */}
                    <div className="card hover:scale-105 text-center bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-500">
                        <div className="p-8">
                            <div className="text-7xl mb-4">🎁</div>
                            <h3 className="text-3xl font-bold text-green-800 mb-3">Refer & Earn</h3>
                            <p className="text-green-700 font-bold text-xl mb-4">1.5 Hours FREE!</p>
                        </div>
                        <div className="px-8 pb-8">
                            <p className="text-gray-700 mb-6 text-sm">
                                Share your referral link with friends. When they practice for 2 different days, you'll get 1.5 hours of free Prime access!
                            </p>
                            <div className="bg-white p-4 rounded-lg mb-4 border">
                                <p className="text-xs text-gray-600 mb-2">Your Referral Code:</p>
                                <p className="text-lg font-bold text-primary-600">{user.referralCode}</p>
                            </div>
                            <button onClick={copyReferralLink} className="w-full bg-green-500 hover:bg-green-600 text-white px-6 py-4 rounded-lg font-semibold transition-all text-lg">
                                📋 Copy Referral Link
                            </button>
                        </div>
                    </div>
                </div>

                {/* Benefits Section */}
                <div className="mt-16 text-center">
                    <h2 className="text-3xl font-bold mb-8 gradient-text">Why Go Prime?</h2>
                    <div className="grid md:grid-cols-4 gap-6">
                        <div className="card text-center">
                            <div className="text-5xl mb-3">🚀</div>
                            <h4 className="font-bold mb-2">No Limits</h4>
                            <p className="text-sm text-gray-600">Practice as much as you want</p>
                        </div>
                        <div className="card text-center">
                            <div className="text-5xl mb-3">🧠</div>
                            <h4 className="font-bold mb-2">AI Insights</h4>
                            <p className="text-sm text-gray-600">Smart explanations for every question</p>
                        </div>
                        <div className="card text-center">
                            <div className="text-5xl mb-3">📊</div>
                            <h4 className="font-bold mb-2">Track Progress</h4>
                            <p className="text-sm text-gray-600">Detailed performance reports</p>
                        </div>
                        <div className="card text-center">
                            <div className="text-5xl mb-3">⚡</div>
                            <h4 className="font-bold mb-2">Instant Access</h4>
                            <p className="text-sm text-gray-600">Activate immediately after payment</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Prime;
