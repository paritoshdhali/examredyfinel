import axios from 'axios';

// Create axios instance
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor to add JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// ==================== AUTH APIs ====================

export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
    verifyToken: () => api.get('/auth/verify-token'),
};

// ==================== STRUCTURE APIs ====================

export const structureAPI = {
    getStates: () => api.get('/structure/states'),
    getLanguages: () => api.get('/structure/languages'),
    getCategories: () => api.get('/structure/categories'),
    getBoards: (stateId) => api.get(`/structure/boards/${stateId}`),
    getClasses: (boardId) => api.get(`/structure/classes/${boardId}`),
    getStreams: (classId) => api.get(`/structure/streams/${classId}`),
    getSubjects: (params) => api.get('/structure/subjects', { params }),
    getChapters: (subjectId) => api.get(`/structure/chapters/${subjectId}`),
};

// ==================== MCQ APIs ====================

export const mcqAPI = {
    startSession: (data) => api.post('/mcq/start-session', data),
    submitAnswer: (data) => api.post('/mcq/submit-answer', data),
    completeSession: (data) => api.post('/mcq/complete-session', data),
    getHistory: (params) => api.get('/mcq/history', { params }),
};

// ==================== SUBSCRIPTION APIs ====================

export const subscriptionAPI = {
    getPlans: () => api.get('/subscription/plans'),
    createOrder: (data) => api.post('/subscription/create-order', data),
    verifyPayment: (data) => api.post('/subscription/verify-payment', data),
    getMySubscription: () => api.get('/subscription/my-subscription'),
    checkLimit: () => api.post('/subscription/check-limit'),
};

// ==================== GROUP APIs ====================

export const groupAPI = {
    create: (data) => api.post('/group/create', data),
    join: (sessionId) => api.post(`/group/join/${sessionId}`),
    start: (sessionId) => api.post(`/group/start/${sessionId}`),
    submitAnswer: (data) => api.post('/group/submit-answer', data),
    getLeaderboard: (sessionId) => api.get(`/group/leaderboard/${sessionId}`),
    getStatus: (sessionId) => api.get(`/group/status/${sessionId}`),
};

// ==================== ADMIN APIs ====================

export const adminAPI = {
    // Settings
    getSettings: () => api.get('/admin/settings'),
    updateSetting: (key, data) => api.put(`/admin/settings/${key}`, data),

    // Categories
    getCategories: () => api.get('/admin/categories'),
    createCategory: (data) => api.post('/admin/categories', data),
    updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
    deleteCategory: (id) => api.delete(`/admin/categories/${id}`),

    // States
    getStates: () => api.get('/admin/states'),
    createState: (data) => api.post('/admin/states', data),
    updateState: (id, data) => api.put(`/admin/states/${id}`, data),
    deleteState: (id) => api.delete(`/admin/states/${id}`),

    // Boards
    getBoards: () => api.get('/admin/boards'),
    createBoard: (data) => api.post('/admin/boards', data),
    updateBoard: (id, data) => api.put(`/admin/boards/${id}`, data),
    deleteBoard: (id) => api.delete(`/admin/boards/${id}`),

    // Subjects
    getSubjects: () => api.get('/admin/subjects'),
    createSubject: (data) => api.post('/admin/subjects', data),
    updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
    deleteSubject: (id) => api.delete(`/admin/subjects/${id}`),

    // Chapters
    getChapters: (params) => api.get('/admin/chapters', { params }),
    createChapter: (data) => api.post('/admin/chapters', data),
    updateChapter: (id, data) => api.put(`/admin/chapters/${id}`, data),
    deleteChapter: (id) => api.delete(`/admin/chapters/${id}`),

    // Subscription Plans
    getPlans: () => api.get('/admin/plans'),
    createPlan: (data) => api.post('/admin/plans', data),
    updatePlan: (id, data) => api.put(`/admin/plans/${id}`, data),
    deletePlan: (id) => api.delete(`/admin/plans/${id}`),

    // Users
    getUsers: () => api.get('/admin/users'),
    createUser: (data) => api.post('/admin/users', data),
    updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
    deleteUser: (id) => api.delete(`/admin/users/${id}`),

    // AI
    fetchStates: () => api.post('/admin/ai-fetch/states'),
    fetchBoards: (data) => api.post('/admin/ai-fetch/boards', data),
    getAIProviders: () => api.get('/admin/ai-providers'),
    updateAIProvider: (id, data) => api.put(`/admin/ai-providers/${id}`, data),

    // Ads
    getAdsSettings: () => api.get('/admin/ads'),
    updateAdsSetting: (key, data) => api.put(`/admin/ads/${key}`, data),

    // Analytics
    getAnalytics: () => api.get('/admin/analytics'),
};

export default api;
