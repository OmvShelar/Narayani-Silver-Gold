import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import {
  Camera,
  CameraOff,
  Flashlight,
  Keyboard,
  Search,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface ScannerWidgetProps {
  onScan: (code: string, source: 'camera' | 'usb_hid' | 'manual') => Promise<void> | void;
  placeholder?: string;
  autoStartCamera?: boolean;
  compact?: boolean;
  cooldownMs?: number;
}

export const ScannerWidget: React.FC<ScannerWidgetProps> = ({
  onScan,
  placeholder = 'Scan or type SKU / Barcode / QR Token...',
  autoStartCamera = false,
  compact = false,
  cooldownMs = 2500,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);
  const controlsRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const hidBufferRef = useRef<string>('');
  const hidTimerRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [manualCode, setManualCode] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [hidListening, setHidListening] = useState(true);

  const playFeedback = useCallback(
    (isSuccess = true) => {
      if (soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = isSuccess ? 'sine' : 'sawtooth';
          osc.frequency.setValueAtTime(isSuccess ? 1046.5 : 320, ctx.currentTime);
          gain.gain.setValueAtTime(0.12, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + (isSuccess ? 0.12 : 0.25));
        } catch {
          // Ignore audio context restriction
        }
      }
      if (navigator.vibrate) {
        navigator.vibrate(isSuccess ? 80 : [100, 50, 100]);
      }
    },
    [soundEnabled]
  );

  const handleDetectedCode = useCallback(
    async (rawCode: string, source: 'camera' | 'usb_hid' | 'manual') => {
      const code = rawCode.trim();
      if (!code) return;

      const now = Date.now();
      if (
        source !== 'manual' &&
        lastScanRef.current.code === code &&
        now - lastScanRef.current.time < cooldownMs
      ) {
        return; // Duplicate scan prevention
      }

      lastScanRef.current = { code, time: now };
      try {
        await onScan(code, source);
        playFeedback(true);
        setStatusMsg({ type: 'success', text: `Scanned: ${code}` });
      } catch (err: any) {
        playFeedback(false);
        setStatusMsg({
          type: 'error',
          text: err?.response?.data?.error || err?.message || `Failed to process: ${code}`,
        });
      }
    },
    [onScan, cooldownMs, playFeedback]
  );

  // External USB/Bluetooth HID keyboard scanner listener
  useEffect(() => {
    if (!hidListening) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      // If user is typing in a normal form input (other than our manual scanner input), ignore HID capture
      if (isInputFocused && !target.dataset.scannerInput) {
        return;
      }

      if (e.key === 'Enter') {
        if (hidBufferRef.current.length >= 4 && !isInputFocused) {
          e.preventDefault();
          const captured = hidBufferRef.current;
          hidBufferRef.current = '';
          handleDetectedCode(captured, 'usb_hid');
        } else {
          hidBufferRef.current = '';
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!isInputFocused) {
          hidBufferRef.current += e.key;
          if (hidTimerRef.current) window.clearTimeout(hidTimerRef.current);
          hidTimerRef.current = window.setTimeout(() => {
            hidBufferRef.current = '';
          }, 180);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (hidTimerRef.current) window.clearTimeout(hidTimerRef.current);
    };
  }, [hidListening, handleDetectedCode]);

  const stopCamera = useCallback(() => {
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // ignore
      }
      controlsRef.current = null;
    }
    setCameraActive(false);
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const startCamera = useCallback(
    async (deviceIdOverride?: string) => {
      stopCamera();
      setStatusMsg(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setStatusMsg({
            type: 'error',
            text: 'Camera API unavailable. Ensure HTTPS or localhost is used.',
          });
          return;
        }

        const reader = new BrowserMultiFormatReader();
        codeReaderRef.current = reader;

        const videoDevices = await BrowserMultiFormatReader.listVideoInputDevices();
        setDevices(videoDevices);

        let targetDeviceId = deviceIdOverride || selectedDeviceId;
        if (!targetDeviceId && videoDevices.length > 0) {
          const rear = videoDevices.find((d) => /back|rear|environment/i.test(d.label));
          targetDeviceId = rear ? rear.deviceId : videoDevices[videoDevices.length - 1].deviceId;
          setSelectedDeviceId(targetDeviceId);
        }

        setCameraActive(true);

        setTimeout(async () => {
          if (!videoRef.current) return;
          try {
            const controls = await reader.decodeFromVideoDevice(
              targetDeviceId || undefined,
              videoRef.current,
              (result) => {
                if (result) {
                  handleDetectedCode(result.getText(), 'camera');
                }
              }
            );
            controlsRef.current = controls;

            // Check torch capability
            const stream = videoRef.current.srcObject as MediaStream | null;
            const track = stream?.getVideoTracks?.()[0];
            if (track && typeof track.getCapabilities === 'function') {
              const caps = track.getCapabilities() as any;
              setTorchSupported(!!caps.torch);
            }
          } catch (camErr: any) {
            setCameraActive(false);
            setStatusMsg({
              type: 'error',
              text: camErr?.message || 'Camera permission denied or device unavailable.',
            });
          }
        }, 100);
      } catch (err: any) {
        setCameraActive(false);
        setStatusMsg({
          type: 'error',
          text: err?.message || 'Unable to initialize camera scanner.',
        });
      }
    },
    [selectedDeviceId, stopCamera, handleDetectedCode]
  );

  useEffect(() => {
    if (autoStartCamera) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, []);

  const toggleTorch = async () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks?.()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] as any });
      setTorchOn(next);
    } catch {
      setStatusMsg({ type: 'error', text: 'Torch is not supported on this camera.' });
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleDetectedCode(manualCode, 'manual');
    setManualCode('');
  };

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-4 space-y-3">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (cameraActive ? stopCamera() : startCamera())}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
              cameraActive
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
            }`}
          >
            {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            {cameraActive ? 'Stop Camera' : 'Start Camera Scan'}
          </button>

          {cameraActive && torchSupported && (
            <button
              type="button"
              onClick={toggleTorch}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border ${
                torchOn
                  ? 'bg-amber-100 border-amber-400 text-amber-900'
                  : 'bg-stone-100 border-stone-300 text-stone-700'
              }`}
            >
              <Flashlight className="w-4 h-4" />
              {torchOn ? 'Torch On' : 'Torch'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 hover:bg-stone-200"
            title="Toggle Beep Feedback"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setHidListening(!hidListening)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border ${
            hidListening
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-stone-50 border-stone-200 text-stone-500'
          }`}
          title="USB / Bluetooth HID Scanner Ready"
        >
          <Keyboard className="w-3.5 h-3.5" />
          {hidListening ? 'USB/BT Scanner Ready' : 'HID Paused'}
        </button>
      </div>

      {/* Camera Selection */}
      {cameraActive && devices.length > 1 && (
        <div className="flex items-center gap-2">
          <label className="text-xs text-stone-500 font-medium">Camera:</label>
          <select
            value={selectedDeviceId}
            onChange={(e) => {
              setSelectedDeviceId(e.target.value);
              startCamera(e.target.value);
            }}
            className="text-xs border border-stone-300 rounded-lg px-2 py-1 bg-white"
          >
            {devices.map((d, idx) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Video Viewfinder */}
      {cameraActive && (
        <div className={`relative overflow-hidden rounded-xl bg-stone-950 ${compact ? 'h-48' : 'h-64 md:h-72'}`}>
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-56 h-32 border-2 border-amber-400/80 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
          <div className="absolute bottom-2 left-0 right-0 text-center text-[11px] text-amber-200 font-medium">
            Align Barcode or QR Code inside the frame
          </div>
        </div>
      )}

      {/* Manual SKU / Barcode Fallback */}
      <form onSubmit={handleManualSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            data-scanner-input="true"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-stone-900 text-amber-50 text-sm font-medium hover:bg-stone-800 shrink-0"
        >
          Lookup
        </button>
      </form>

      {/* Status Message */}
      {statusMsg && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : statusMsg.type === 'error'
              ? 'bg-red-50 text-red-800 border border-red-200'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{statusMsg.text}</span>
        </div>
      )}
    </div>
  );
};
