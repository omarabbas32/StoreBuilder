import axios from 'axios';
import useAuthStore from '../store/authStore';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
export const ASSET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

// Create axios instance
const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: false, // Set to true if using httpOnly cookies
});

// Request interceptor - attach JWT token
apiClient.interceptors.request.use(
    (config) => {
        // Pull token directly from Zustand state
        const token = useAuthStore.getState().token;

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle standardized structure
apiClient.interceptors.response.use(
    (response) => {
        // If it's a standardized backend response
        if (response.data && response.data.success !== undefined) {
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message,
                pagination: response.data.pagination,
                error: response.data.success ? undefined : (response.data.message || response.data.error)
            };
        }
        // Fallback for non-standardized/external APIs
        return {
            success: true,
            data: response.data
        };
    },
    (error) => {
        const status = error.response?.status;
        const message = error.response?.data?.message || error.response?.data?.error ||
            (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
                ? 'The request timed out. Please try again.'
                : 'An unexpected error occurred');

        // Log error for developers
        console.error(`API Error [${status}]:`, message);

        if (status === 401) {
            useAuthStore.getState().clearAuth();
            // We could trigger a global event or store action here to redirect to login
        }

        // Return standardized error object instead of throwing
        // to simplify service implementation
        return {
            success: false,
            error: message,
            status: status
        };
    }
);

export default apiClient;
