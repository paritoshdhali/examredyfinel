import { useState } from 'react';
import { groupAPI } from '../services/api';

const Group = () => {
    const [mode, setMode] = useState('menu'); // menu, create, join, waiting, leaderboard
    const [sessionId, setSessionId] = useState('');
    const [groupSession, setGroupSession] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);

    const handleCreateSession = async () => {
        // For demo purposes - would need subject/chapter selection
        alert('Group session creation requires subject and chapter selection. This would follow the same flow as individual practice.');
    };

    const handleJoinSession = async () => {
        if (!sessionId) {
            alert('Please enter a session ID');
            return;
        }

        try {
            const response = await groupAPI.join(sessionId);
            alert(response.data.message);
            setMode('waiting');
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to join session');
        }
    };

    const handleViewLeaderboard = async () => {
        if (!sessionId) {
            alert('Please enter a session ID');
            return;
        }

        try {
            const response = await groupAPI.getLeaderboard(sessionId);
            setLeaderboard(response.data.leaderboard);
            setMode('leaderboard');
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to fetch leaderboard');
        }
    };

    if (mode === 'leaderboard') {
        return (
            <div className="min-h-screen py-12 px-4">
                <div className="container mx-auto max-w-4xl">
                    <button onClick={() => setMode('menu')} className="mb-6 text-primary-600 hover:text-primary-700 flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>

                    <div className="card">
                        <h1 className="text-4xl font-bold gradient-text mb-8 text-center">🏆 Leaderboard</h1>

                        {leaderboard.length === 0 ? (
                            <p className="text-center text-gray-600">No results available yet</p>
                        ) : (
                            <div className="space-y-3">
                                {leaderboard.map((entry, index) => (
                                    <div key={entry.userId} className={`p-4 rounded-lg flex items-center justify-between ${index === 0 ? 'bg-gradient-to-r from-yellow-100 to-amber-100 border-2 border-yellow-500' :
                                            index === 1 ? 'bg-gradient-to-r from-gray-100 to-slate-100 border-2 border-gray-400' :
                                                index === 2 ? 'bg-gradient-to-r from-orange-100 to-amber-100 border-2 border-orange-400' :
                                                    'bg-gray-50'
                                        }`}>
                                        <div className="flex items-center space-x-4">
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl ${index === 0 ? 'bg-yellow-500 text-white' :
                                                    index === 1 ? 'bg-gray-400 text-white' :
                                                        index === 2 ? 'bg-orange-400 text-white' :
                                                            'bg-gray-300 text-gray-700'
                                                }`}>
                                                {entry.rank}
                                            </div>
                                            <div>
                                                <p className="font-bold text-lg">{entry.name}</p>
                                                <p className="text-sm text-gray-600">{entry.totalAnswered} questions answered</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-2xl font-bold text-primary-600">{entry.score}</p>
                                            <p className="text-sm text-gray-600">{entry.accuracy}% accuracy</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-12 px-4">
            <div className="container mx-auto max-w-4xl">
                <h1 className="text-5xl font-bold text-center mb-4 gradient-text">Group Practice Mode</h1>
                <p className="text-center text-gray-700 mb-12 text-lg">
                    Challenge your friends and compete in real-time!
                </p>

                <div className="grid md:grid-cols-2 gap-8 mb-12">
                    <div className="card hover:scale-105 cursor-pointer" onClick={handleCreateSession}>
                        <div className="text-center p-8">
                            <div className="text-6xl mb-4">➕</div>
                            <h2 className="text-2xl font-bold mb-3">Create Session</h2>
                            <p className="text-gray-600 mb-6">
                                Start a new group session and invite your friends
                            </p>
                            <button className="btn-primary w-full">
                                Create New Session
                            </button>
                        </div>
                    </div>

                    <div className="card">
                        <div className="text-center p-8">
                            <div className="text-6xl mb-4">🔗</div>
                            <h2 className="text-2xl font-bold mb-3">Join Session</h2>
                            <p className="text-gray-600 mb-6">
                                Enter a session ID to join an existing group
                            </p>
                            <input
                                type="text"
                                value={sessionId}
                                onChange={(e) => setSessionId(e.target.value)}
                                placeholder="Enter Session ID"
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-primary-500"
                            />
                            <button onClick={handleJoinSession} className="btn-primary w-full">
                                Join Session
                            </button>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="text-center p-8">
                        <div className="text-6xl mb-4">🏆</div>
                        <h2 className="text-2xl font-bold mb-3">View Leaderboard</h2>
                        <p className="text-gray-600 mb-6">
                            Check the results of a completed session
                        </p>
                        <input
                            type="text"
                            value={sessionId}
                            onChange={(e) => setSessionId(e.target.value)}
                            placeholder="Enter Session ID"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-primary-500"
                        />
                        <button onClick={handleViewLeaderboard} className="btn-secondary w-full">
                            View Leaderboard
                        </button>
                    </div>
                </div>

                {/* How it Works */}
                <div className="mt-12 card">
                    <h3 className="text-2xl font-bold mb-6 text-center gradient-text">How It Works</h3>
                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="text-center">
                            <div className="text-4xl mb-3">1️⃣</div>
                            <h4 className="font-bold mb-2">Create or Join</h4>
                            <p className="text-sm text-gray-600">Start a session or join using a session ID</p>
                        </div>
                        <div className="text-center">
                            <div className="text-4xl mb-3">2️⃣</div>
                            <h4 className="font-bold mb-2">Practice Together</h4>
                            <p className="text-sm text-gray-600">All participants get unique questions</p>
                        </div>
                        <div className="text-center">
                            <div className="text-4xl mb-3">3️⃣</div>
                            <h4 className="font-bold mb-2">See Rankings</h4>
                            <p className="text-sm text-gray-600">Compare scores and compete on the leaderboard</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Group;
