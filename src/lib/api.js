import axios from "axios";

export const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

axios.defaults.timeout = 30000;

axios.interceptors.request.use((config) => {
  if (config.url && String(config.url).startsWith(API_URL)) {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const isNetworkOrServerError = (error) => {
  if (!error?.response) return true;
  const status = error.response.status;
  return status === 408 || status === 429 || status >= 500;
};

export const wakeBackend = () =>
  axios.get(`${API_URL}/health`, { timeout: 60000 }).catch(() => {});

export default axios;