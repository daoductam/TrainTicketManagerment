import api from '@/lib/axios.js';

export const gateService = {
  getConfig: async () => (await api.get('/gate/config')).data,
  scan: async (request) => (await api.post('/gate/scans', request)).data,
  scanBatch: async (scans) => (await api.post('/gate/scans/batch', { scans })).data,
};
