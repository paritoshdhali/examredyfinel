import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const Admin = () => {
    const [activeTab, setActiveTab] = useState('analytics');
    const [analytics, setAnalytics] = useState(null);
    const [settings, setSettings] = useState([]);
    const [categories, setCategories] = useState([]);
    const [users, setUsers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            switch (activeTab) {
                case 'analytics':
                    const analyticsRes = await adminAPI.getAnalytics();
                    setAnalytics(analyticsRes.data);
                    break;
                case 'settings':
                    const settingsRes = await adminAPI.getSettings();
                    setSettings(settingsRes.data.settings);
                    break;
                case 'categories':
                    const categoriesRes = await adminAPI.getCategories();
                    setCategories(categoriesRes.data.categories);
                    break;
                case 'users':
                    const usersRes = await adminAPI.getUsers();
                    setUsers(usersRes.data.users);
                    break;
                case 'plans':
                    const plansRes = await adminAPI.getPlans();
                    setPlans(plansRes.data.plans);
                    break;
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateSetting = async (key, value) => {
        try {
            await adminAPI.updateSetting(key, { value });
            alert('Setting updated successfully');
            loadData();
        } catch (error) {
            alert('Failed to update setting');
        }
    };

    return (
        <div className="min-h-screen py-8 px-4">
            <div className="container mx-auto max-w-7xl">
                <h1 className="text-4xl font-bold gradient-text mb-8">Admin Dashboard</h1>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 mb-8 overflow-x-auto">
                    {['analytics', 'settings', 'categories', 'users', 'plans', 'states', 'boards', 'subjects', 'chapters', 'ai'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-3 rounded-lg font-semibold transition-all ${activeTab === tab
                                    ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="spinner"></div>
                    </div>
                ) : (
                    <div className="card">
                        {activeTab === 'analytics' && analytics && (
                            <div>
                                <h2 className="text-2xl font-bold mb-6">Dashboard Analytics</h2>
                                <div className="grid md:grid-cols-4 gap-6 mb-8">
                                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl">
                                        <div className="text-3xl font-bold text-blue-600">{analytics.totalUsers}</div>
                                        <div className="text-sm text-gray-700 mt-1">Total Users</div>
                                    </div>
                                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl">
                                        <div className="text-3xl font-bold text-green-600">{analytics.activeSubscriptions}</div>
                                        <div className="text-sm text-gray-700 mt-1">Active Subscriptions</div>
                                    </div>
                                    <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 rounded-xl">
                                        <div className="text-3xl font-bold text-yellow-600">₹{analytics.totalRevenue}</div>
                                        <div className="text-sm text-gray-700 mt-1">Total Revenue</div>
                                    </div>
                                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl">
                                        <div className="text-3xl font-bold text-purple-600">{analytics.totalSessions}</div>
                                        <div className="text-sm text-gray-700 mt-1">Practice Sessions</div>
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold mb-4">Recent Payments</h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="px-4 py-2 text-left">User</th>
                                                <th className="px-4 py-2 text-left">Plan</th>
                                                <th className="px-4 py-2 text-left">Amount</th>
                                                <th className="px-4 py-2 text-left">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {analytics.recentPayments.map((payment) => (
                                                <tr key={payment.id} className="border-b">
                                                    <td className="px-4 py-2">{payment.user_name}</td>
                                                    <td className="px-4 py-2">{payment.plan_name}</td>
                                                    <td className="px-4 py-2">₹{payment.amount}</td>
                                                    <td className="px-4 py-2">{new Date(payment.created_at).toLocaleDateString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'settings' && (
                            <div>
                                <h2 className="text-2xl font-bold mb-6">System Settings</h2>
                                <div className="space-y-4">
                                    {settings.map((setting) => (
                                        <div key={setting.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                            <div className="flex-1">
                                                <div className="font-semibold">{setting.setting_key}</div>
                                                <div className="text-sm text-gray-600">{setting.description}</div>
                                            </div>
                                            <input
                                                type="text"
                                                defaultValue={setting.setting_value}
                                                onBlur={(e) => handleUpdateSetting(setting.setting_key, e.target.value)}
                                                className="w-32 px-3 py-2 border border-gray-300 rounded-lg"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'categories' && (
                            <div>
                                <h2 className="text-2xl font-bold mb-6">Manage Categories</h2>
                                <div className="grid gap-4">
                                    {categories.map((category) => (
                                        <div key={category.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                            <div>
                                                <div className="font-semibold">{category.name}</div>
                                                <div className="text-sm text-gray-600">{category.description}</div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${category.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {category.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'users' && (
                            <div>
                                <h2 className="text-2xl font-bold mb-6">Manage Users</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="px-4 py-2 text-left">Name</th>
                                                <th className="px-4 py-2 text-left">Email</th>
                                                <th className="px-4 py-2 text-left">Role</th>
                                                <th className="px-4 py-2 text-left">Active Sub</th>
                                                <th className="px-4 py-2 text-left">Joined</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.map((user) => (
                                                <tr key={user.id} className="border-b">
                                                    <td className="px-4 py-2">{user.name}</td>
                                                    <td className="px-4 py-2">{user.email}</td>
                                                    <td className="px-4 py-2">
                                                        <span className={`px-2 py-1 rounded text-xs ${user.is_admin ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                                                            }`}>
                                                            {user.is_admin ? 'Admin' : 'User'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2">{user.has_active_subscription > 0 ? '✅' : '❌'}</td>
                                                    <td className="px-4 py-2">{new Date(user.created_at).toLocaleDateString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'plans' && (
                            <div>
                                <h2 className="text-2xl font-bold mb-6">Subscription Plans</h2>
                                <div className="grid md:grid-cols-2 gap-4">
                                    {plans.map((plan) => (
                                        <div key={plan.id} className="p-6 bg-gradient-to-br from-primary-50 to-accent-50 rounded-xl">
                                            <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                                            <div className="text-3xl font-bold text-primary-600 mb-2">₹{plan.price}</div>
                                            <div className="text-sm text-gray-700">{plan.duration_hours} hours</div>
                                            <div className="mt-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${plan.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {plan.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {['states', 'boards', 'subjects', 'chapters', 'ai'].includes(activeTab) && (
                            <div className="text-center py-12">
                                <div className="text-6xl mb-4">🚧</div>
                                <h3 className="text-2xl font-bold mb-2">Coming Soon</h3>
                                <p className="text-gray-600">
                                    Management interface for {activeTab} will be available in the full administration panel.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Admin;
