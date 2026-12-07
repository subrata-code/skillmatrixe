
import axios from "axios";

const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Employee authentication token
API.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem("employeeToken");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle unauthorized employee sessions
API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            console.warn("Employee session expired or unauthorized.");

            sessionStorage.removeItem("employeeToken");
            sessionStorage.removeItem("employeeUser");
            sessionStorage.removeItem("employeeId");
            sessionStorage.removeItem("employeeEmail");
            sessionStorage.removeItem("employeeRole");
        }

        return Promise.reject(error);
    }
);

export default API;
