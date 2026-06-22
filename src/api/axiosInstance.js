import axios from 'axios';

// Axios setup
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

let localAccessToken = null;

export const setLocalAccessToken = (token) => {
  localAccessToken = token;
};

export const getLocalAccessToken = () => {
  return localAccessToken;
};

// Inject token on request
axiosInstance.interceptors.request.use(
  (config) => {
    if (localAccessToken) {
      config.headers.Authorization = `Bearer ${localAccessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle concurrent refresh queue
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

// Handle 401s (token rotation)
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only retry if unauthorized
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      // avoid looping on auth endpoints
      if (originalRequest.url.includes('/auth/refresh') || originalRequest.url.includes('/auth/login')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // hold requests until refreshed
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosInstance(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefreshToken = localStorage.getItem('refreshToken');
        if (!storedRefreshToken) {
          throw new Error('No refresh token available');
        }

        // fetch new tokens using raw axios to avoid interceptor recursion
        const refreshResponse = await axios.post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
          refreshToken: storedRefreshToken,
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data.data;

        // update local keys
        setLocalAccessToken(newAccessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        // replay queued requests
        processQueue(null, newAccessToken);

        // retry first failed request
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // rotation failed, logout user
        processQueue(refreshError, null);
        setLocalAccessToken(null);
        localStorage.removeItem('refreshToken');
        
        // dispatch logout event
        window.dispatchEvent(new Event('auth-logout'));

        // throw clean error
        const customErr = new Error('Session expired. Please log in again.');
        customErr.status = 401;
        return Promise.reject(customErr);
      } finally {
        isRefreshing = false;
      }
    }

    // format server errors
    const errorMessage = error.response?.data?.message || error.message || 'Network request failed';
    const parsedError = new Error(errorMessage);
    parsedError.status = error.response?.status || 500;
    parsedError.data = error.response?.data?.error || null;

    return Promise.reject(parsedError);
  }
);

export default axiosInstance;
