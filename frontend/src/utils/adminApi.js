
import axios from "axios";

const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const ADMIN_API = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Admin authentication token
ADMIN_API.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem("adminToken");

        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle admin authentication errors
ADMIN_API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            console.warn("Admin session expired or unauthorized.");

            sessionStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminUser");
            sessionStorage.removeItem("adminUserId");
            sessionStorage.removeItem("adminUserEmail");
            sessionStorage.removeItem("adminUserRole");
            sessionStorage.removeItem("adminAuthenticated");
        }

        return Promise.reject(error);
    }
);

export default ADMIN_API;
