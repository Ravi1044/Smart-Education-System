const resolveApiBaseUrl = () => {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:5000/api`;
  }

  return 'http://localhost:5000/api';
};

export const API_BASE_URL = resolveApiBaseUrl();
export const ASSET_BASE_URL = API_BASE_URL.replace(/\/api$/, '');

export const getErrorMessage = (error: any, fallbackMessage: string) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.response?.data?.errors?.length > 0) {
    return error.response.data.errors[0].msg || fallbackMessage;
  }

  if (error?.code === 'ERR_NETWORK') {
    return `Unable to reach the backend server at ${API_BASE_URL}. Make sure the backend is running and accessible from this device.`;
  }

  return error?.message || fallbackMessage;
};
