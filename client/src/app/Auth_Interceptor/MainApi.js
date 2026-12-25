import axios from "axios";

const Main_Api = axios.create({
    baseURL: "http://localhost:8000/",
    withCredentials: true,
});

Main_Api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        if (status === 401 && window.location.pathname !== "/login") {
            localStorage.clear();
            window.location.href = "/login";   
        } else if (status === 403 && window.location.pathname !== "/") {
            window.location.href = "/";        
        }

        return Promise.reject(error);
    }
);

export default Main_Api;