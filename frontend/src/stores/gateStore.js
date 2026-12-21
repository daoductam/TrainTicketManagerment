import { create } from 'zustand';
import { gateService } from '@/services/gateService.js';
import { getConfig, getQueue, getQueueCount, putConfig, putHistory, putQueue, removeQueue } from '@/services/gateOfflineStore.js';
import { localDateTimeString, verifyQrToken } from '@/services/qrVerifier.js';

const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const deviceKey = 'gate-device-id';

export const useGateStore = create((set, get) => ({
  gateId: localStorage.getItem('gate-id') || 'GATE-LOCAL-01',
  deviceId: localStorage.getItem(deviceKey) || makeId(),
  config: null,
  queueCount: 0,
  syncing: false,
  lastResult: null,
  error: null,

  initialize: async () => {
    const cached = await getConfig();
    set({ config: cached });
    set({ queueCount: await getQueueCount() });
    try {
      const fresh = await gateService.getConfig();
      const config = { ...fresh, fetchedAt: Date.now(), expiresAt: Date.now() + (fresh.cacheTtlSeconds || 3600) * 1000 };
      await putConfig(config);
      set({ config });
    } catch {
      if (!cached) set({ error: 'Không tải được cấu hình public key của cổng' });
    }
    localStorage.setItem(deviceKey, get().deviceId);
  },

  setGateId: (gateId) => {
    localStorage.setItem('gate-id', gateId);
    set({ gateId });
  },

  scanQr: async (qrToken) => {
    const { gateId, deviceId, config } = get();
    const idempotencyKey = makeId();
    const online = typeof navigator === 'undefined' || navigator.onLine !== false;
    const request = {
      qrToken, gateId, deviceId, idempotencyKey,
      mode: online ? 'ONLINE' : 'OFFLINE',
      scannedAt: localDateTimeString(),
    };

    if (!config || !(await verifyQrToken(qrToken, config))) {
      if (!online) {
        const result = { idempotencyKey, decision: 'INVALID', message: 'QR không thể xác minh khi offline' };
        await putHistory(result);
        set({ lastResult: result });
        return result;
      }
    }

    if (!online) {
      await putQueue(request);
      const result = { ...request, decision: 'ACCEPTED_OFFLINE', message: 'Đã lưu offline, chờ đồng bộ' };
      await putHistory(result);
      set({ lastResult: result, queueCount: await getQueueCount() });
      return result;
    }

    try {
      const result = await gateService.scan(request);
      await putHistory({ ...result, request });
      set({ lastResult: result, queueCount: await getQueueCount(), error: null });
      return result;
    } catch (error) {
      if (error.response?.status >= 500 || !error.response) {
        await putQueue({ ...request, mode: 'OFFLINE' });
        const result = { ...request, decision: 'ACCEPTED_OFFLINE', message: 'Mất kết nối, đã lưu vào hàng đợi' };
        await putHistory(result);
        set({ lastResult: result, queueCount: await getQueueCount() });
        return result;
      }
      set({ error: error.response?.data?.message || 'Không thể quét QR' });
      throw error;
    }
  },

  syncQueue: async () => {
    if (get().syncing || (typeof navigator !== 'undefined' && navigator.onLine === false)) return [];
    const queue = await getQueue();
    if (!queue.length) { set({ queueCount: 0 }); return []; }
    set({ syncing: true });
    try {
      const response = await gateService.scanBatch(queue);
      const results = response.results || [];
      const removable = results.map((item) => item.idempotencyKey).filter(Boolean);
      if (removable.length) await removeQueue(removable);
      await Promise.all(results.map((item) => putHistory(item)));
      set({ lastResult: results[results.length - 1], queueCount: await getQueueCount() });
      return results;
    } finally {
      set({ syncing: false });
    }
  },
}));
