import axios from "axios";
// import { toast } from "react-toastify";

const Base_url ="http://127.0.0.1:8000/"
const Main_Api = axios.create({
  baseURL: Base_url,
});

// Main Api
const AuthHeader = (config) => {
  const jwt_token = localStorage.getItem("jwt_token");
  const token = jwt_token && jwt_token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

Main_Api.interceptors.request.use(AuthHeader);

Main_Api.interceptors.response.use(
  (response) => response,
  (error) => {
    const pathname = window.location.pathname;
    if (
      pathname !== "/" &&
      (error.response.status === 401 || error.response.status === 422)
    ) {
      localStorage.removeItem("jwt_token");
      window.location.href = "/";
    }

    return Promise.reject(error);
  }
);

export default Main_Api;