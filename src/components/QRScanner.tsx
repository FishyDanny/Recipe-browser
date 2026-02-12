'use client';

import { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { Camera, Upload, X } from 'lucide-react';

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export function QRScanner({ onScanSuccess, onClose }: QRScannerProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'file'>('camera');
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (activeTab === 'camera') {
      const scanner = new Html5QrcodeScanner(
        'qr-reader',
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );

      scanner.render(
        (decodedText) => {
          scanner.clear();
          onScanSuccess(decodedText);
        },
        (err) => {
          // Silent scan errors (happens when no QR is in frame)
        }
      );

      scannerRef.current = scanner;
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current
          .clear()
          .catch((e) => console.error('Failed to clear scanner', e));
      }
    };
  }, [activeTab, onScanSuccess]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const html5QrCode = new Html5Qrcode('qr-reader-file');
    try {
      const decodedText = await html5QrCode.scanFile(file, true);
      onScanSuccess(decodedText);
    } catch {
      setError('Could not find a valid QR code in this image.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-stone-100 flex justify-between items-center">
          <h3 className="font-bold text-stone-800">Scan Recipe QR</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex border-b border-stone-100">
          <button
            onClick={() => setActiveTab('camera')}
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'camera'
                ? 'text-emerald-600 border-b-2 border-emerald-600'
                : 'text-stone-500 hover:bg-stone-50'
            }`}
          >
            <Camera size={18} /> Camera
          </button>
          <button
            onClick={() => setActiveTab('file')}
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'file'
                ? 'text-emerald-600 border-b-2 border-emerald-600'
                : 'text-stone-500 hover:bg-stone-50'
            }`}
          >
            <Upload size={18} /> Image
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'camera' ? (
            <div
              id="qr-reader"
              className="overflow-hidden rounded-2xl border-2 border-dashed border-stone-200"
            />
          ) : (
            <div className="space-y-4">
              <div
                id="qr-reader-file"
                className="hidden" // Just for the library to hook into
              />
              <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-stone-200 rounded-2xl hover:border-emerald-400 hover:bg-emerald-50 transition-all cursor-pointer group">
                <Upload
                  size={40}
                  className="text-stone-300 group-hover:text-emerald-500 mb-2"
                />
                <span className="text-sm text-stone-500">
                  Select a photo of a QR code
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </label>
              {error && (
                <p className="text-red-500 text-xs text-center">{error}</p>
              )}
            </div>
          )}
        </div>

        <div className="p-4 bg-stone-50 text-center">
          <p className="text-xs text-stone-400">
            Position the QR code within the frame to scan
          </p>
        </div>
      </div>
    </div>
  );
}
