// Alerts + Integrations API layer — uses the same Axios base URL and
// auth token as the rest of the app so there's no duplicate config.
import axios from 'axios';
import { getStorageItem } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://20.102.97.203:8000/api';

const alertsAxios = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
});

alertsAxios.interceptors.request.use((config) => {
    const token = getStorageItem('access_token');
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    return config;
});

export class ApiError extends Error {
    constructor(status, body, url) {
        const message = body?.message || `Request failed (${status}) ${url}`;
        super(message);
        this.status = status;
        this.body   = body;
        this.url    = url;
    }
}

async function request(method, path, data) {
    try {
        const res = await alertsAxios.request({ method, url: path, data });
        return res.data;
    } catch (err) {
        const status = err.response?.status ?? 0;
        const body   = err.response?.data ?? { message: err.message };
        throw new ApiError(status, body, path);
    }
}

const api = {
    get:    (path)        => request('GET',    path),
    post:   (path, body)  => request('POST',   path, body),
    patch:  (path, body)  => request('PATCH',  path, body),
    put:    (path, body)  => request('PUT',    path, body),
    delete: (path)        => request('DELETE', path),
};

export const AlertsApi = {
    list:       (companyId, params = {}) => api.get(`/companies/${companyId}/alerts?${new URLSearchParams(params)}`),
    stats:      (companyId)              => api.get(`/companies/${companyId}/alerts/stats`),
    show:       (alertId)                => api.get(`/alerts/${alertId}`),
    transition: (alertId, payload)       => api.post(`/alerts/${alertId}/transition`, payload),
    assign:     (alertId, payload)       => api.post(`/alerts/${alertId}/assign`, payload),
    addNote:    (alertId, payload)       => api.post(`/alerts/${alertId}/notes`, payload),
};

export const IntegrationsApi = {
    catalog:  ()                       => api.get('/integrations/catalog'),
    list:     (companyId)              => api.get(`/companies/${companyId}/integrations`),
    create:   (companyId, payload)     => api.post(`/companies/${companyId}/integrations`, payload),
    show:     (connectionId)           => api.get(`/integrations/${connectionId}`),
    update:   (connectionId, payload)  => api.patch(`/integrations/${connectionId}`, payload),
    test:     (connectionId)           => api.post(`/integrations/${connectionId}/test`),
    destroy:  (connectionId)           => api.delete(`/integrations/${connectionId}`),
};

export const TicketsApi = {
    listForAlert:     (alertId)          => api.get(`/alerts/${alertId}/integrations/list`),
    createTicket:     (alertId, payload) => api.post(`/alerts/${alertId}/tickets`, payload),
    sendNotification: (alertId, payload) => api.post(`/alerts/${alertId}/notifications`, payload),
    fanOut:           (alertId, payload) => api.post(`/alerts/${alertId}/fanout`, payload),
};
