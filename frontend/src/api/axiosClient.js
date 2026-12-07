import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
    baseURL: API_URL
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!error.response) {
            return Promise.reject(new Error('Cannot reach the server. Please check your connection.'));
        }

        const { status, data } = error.response;

        if (status === 401) {
            localStorage.removeItem('token');
            if (!window.location.pathname.startsWith('/login')) {
                window.location.href = '/login';
            }
            return Promise.reject(new Error(data?.message || 'Session expired. Please log in again.'));
        }

        if (status === 429) {
            return Promise.reject(new Error('Too many requests. Please wait a moment and try again.'));
        }

        return Promise.reject(new Error(data?.message || 'Something went wrong.'));
    }
);

export const getImageUrl = (profilePicture) => {
    if (!profilePicture) return '';
    if (profilePicture.startsWith('http')) return profilePicture;
    return `${API_URL}${profilePicture}`;
};

export default api;