import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, CloudOff, RefreshCw, ScanLine, Settings2, XCircle } from 'lucide-react';
import { useGateStore } from '@/stores/gateStore.js';

const decisionStyles = {
  ACCEPTED: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  ACCEPTED_OFFLINE: 'border-amber-300 bg-amber-50 text-amber-800',
  ALREADY_USED: 'border-slate-300 bg-slate-50 text-slate-800',
  CONFLICT: 'border-red-300 bg-red-50 text-red-800',
  INVALID: 'border-red-300 bg-red-50 text-red-800',
  EXPIRED: 'border-red-300 bg-red-50 text-red-800',
  CANCELLED: 'border-red-300 bg-red-50 text-red-800',
};

export default function GateScanner() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [manualToken, setManualToken] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [scanning, setScanning] = useState(false);
  const { gateId, setGateId, queueCount, syncing, lastResult, error, initialize, scanQr, syncQueue } = useGateStore();

  useEffect(() => {
    initialize();
    const handleOnline = () => syncQueue();
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
      stopCamera();
    };
  }, [initialize, syncQueue]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const handleToken = async (token) => {
    if (!token?.trim()) return;
    stopCamera();
    setManualToken('');
    await scanQr(token.trim());
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia || !('BarcodeDetector' in window)) {
      setCameraError('Trình duyệt chưa hỗ trợ quét camera tự động. Hãy dùng ô nhập thủ công.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setScanning(true);
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const tick = async () => {
        if (!streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) {
            await handleToken(codes[0].rawValue);
            return;
          }
        } catch (scanError) {
          setCameraError(scanError.message || 'Không đọc được QR từ camera');
        }
        if (streamRef.current) window.setTimeout(tick, 350);
      };
      tick();
    } catch (cameraException) {
      setCameraError(cameraException.message || 'Không thể truy cập camera');
      stopCamera();
    }
  };

  const submitManual = async (event) => {
    event.preventDefault();
    await handleToken(manualToken);
  };

  const style = decisionStyles[lastResult?.decision] || 'border-slate-200 bg-white text-slate-800';

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-blue-600">Gate Operations</p>
          <h1 className="text-3xl font-bold text-slate-900">Quét QR tại cổng</h1>
          <p className="mt-1 text-slate-500">Kiểm tra vé online hoặc tiếp tục nhận vé khi mất mạng.</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm shadow-sm">
          {queueCount > 0 ? <CloudOff className="h-4 w-4 text-amber-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          <span>{queueCount} scan chờ đồng bộ</span>
          <button className="rounded-md p-1 hover:bg-slate-100" onClick={() => syncQueue()} disabled={syncing} title="Đồng bộ">
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Camera className="h-5 w-5" /> Camera</h2>
            {scanning && <button className="text-sm text-red-600" onClick={stopCamera}>Dừng camera</button>}
          </div>
          <div className="overflow-hidden rounded-lg bg-slate-950">
            <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
          </div>
          <div className="mt-4 flex gap-3">
            <button className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700" onClick={startCamera} disabled={scanning}>
              <ScanLine className="h-4 w-4" /> Bật camera
            </button>
            {scanning && <button className="inline-flex items-center gap-2 rounded-md border px-4 py-2" onClick={stopCamera}><XCircle className="h-4 w-4" /> Dừng</button>}
          </div>
          {cameraError && <p className="mt-3 text-sm text-red-600">{cameraError}</p>}
        </section>

        <section className="space-y-6">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><ScanLine className="h-5 w-5" /> Nhập QR thủ công</h2>
            <form onSubmit={submitManual} className="space-y-3">
              <textarea value={manualToken} onChange={(event) => setManualToken(event.target.value)} className="min-h-28 w-full rounded-md border p-3 font-mono text-xs" placeholder="Dán compact QR token..." />
              <button className="w-full rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700" type="submit">Kiểm tra vé</button>
            </form>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Settings2 className="h-5 w-5" /> Thiết bị</h2>
            <label className="text-sm text-slate-600">Mã cổng</label>
            <input value={gateId} onChange={(event) => setGateId(event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
            <p className="mt-2 text-xs text-slate-500">Mã thiết bị được lưu cục bộ và dùng làm idempotency scope.</p>
          </div>
        </section>
      </div>

      {(lastResult || error) && (
        <section className={`rounded-xl border p-5 shadow-sm ${style}`}>
          <div className="flex items-start gap-3">
            {lastResult?.decision?.startsWith('ACCEPTED') ? <CheckCircle2 className="mt-0.5 h-6 w-6" /> : <XCircle className="mt-0.5 h-6 w-6" />}
            <div>
              <p className="text-sm font-medium uppercase tracking-wide">{lastResult?.decision || 'ERROR'}</p>
              <p className="mt-1 text-lg font-semibold">{lastResult?.message || error}</p>
              {lastResult?.bookingId && <p className="mt-2 text-sm">Booking #{lastResult.bookingId} · Gate {lastResult.gateId || gateId}</p>}
              {lastResult?.reasonCode && <p className="mt-1 text-xs opacity-80">Mã: {lastResult.reasonCode}</p>}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
