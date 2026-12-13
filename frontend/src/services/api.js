import axios from 'axios';

// Detect whether we're on Android / Capacitor Native / Mobile WebView
const isMobileOrCapacitor = () => {
  if (typeof window === 'undefined') return false;
  return (
    Boolean(window.Capacitor?.isNativePlatform()) ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:' ||
    (window.location.hostname === 'localhost' && /Android/i.test(navigator.userAgent))
  );
};

// Choose best initial Base URL
const getInitialBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    // If mobile and points to localhost/127.0.0.1, use Android emulator loopback 10.0.2.2 instead
    if (isMobileOrCapacitor() && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
      return 'http://10.0.2.2:5000/api';
    }
    return envUrl;
  }
  if (isMobileOrCapacitor()) {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://127.0.0.1:5000/api';
};

const api = axios.create({
  baseURL: getInitialBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true'
  },
  timeout: 60000
});

// Dynamic target hosts to try if connection fails
const getTargetHosts = () => {
  const hosts = [];
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    hosts.push(envUrl);
  }
  // Include dynamic standard fallbacks
  hosts.push('http://172.20.10.4:5000/api');
  hosts.push('http://10.0.2.2:5000/api');
  hosts.push('http://127.0.0.1:5000/api');
  return Array.from(new Set(hosts));
};

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('romyntra_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // If on Mobile/Android, ensure we don't accidentally target 127.0.0.1 loopback
  if (isMobileOrCapacitor()) {
    if (config.baseURL?.includes('127.0.0.1') || config.baseURL?.includes('localhost')) {
      const envUrl = import.meta.env.VITE_API_URL;
      if (envUrl && !envUrl.includes('127.0.0.1') && !envUrl.includes('localhost')) {
        config.baseURL = envUrl;
      } else {
        config.baseURL = 'http://10.0.2.2:5000/api';
      }
    }
  }
  return config;
});

// Automatic Fallback Retry Interceptor
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const config = err.config;

    // Retry connection errors across all defined target hosts
    if (!err.response && config && !config._retryCount) {
      config._retryCount = (config._retryCount || 0) + 1;

      for (const targetBase of getTargetHosts()) {
        try {
          console.warn(`⚠️ Retrying Android API request with: ${targetBase}`);
          api.defaults.baseURL = targetBase;

          const retryConfig = {
            ...config,
            baseURL: targetBase,
            url: config.url ? config.url.replace(/^https?:\/\/[^/]+/, '') : config.url
          };

          return await axios(retryConfig);
        } catch (retryErr) {
          if (retryErr.response) {
            const msg = retryErr.response?.data?.message || retryErr.message;
            const e = new Error(msg);
            e.response = retryErr.response;
            return Promise.reject(e);
          }
        }
      }
    }

    const msg = err.response?.data?.message || err.message || 'Something went wrong';
    const e = new Error(msg);
    if (err.response) e.response = err.response;
    return Promise.reject(e);
  }
);

export const getSocketUrl = () => {
  const currentBase = api.defaults.baseURL || '';
  if (currentBase.endsWith('/api')) {
    return currentBase.slice(0, -4);
  }
  return import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5000';
};

export default api;
