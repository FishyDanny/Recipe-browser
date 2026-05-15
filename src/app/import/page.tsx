'use client';

import { useState } from 'react';
import { QrCode, Hash, ArrowRight, Loader2 } from 'lucide-react';
import { QRScanner } from '@/components/QRScanner';
import { useRouter } from 'next/navigation';

const IMPORT_CODE_REGEX = /^[A-Z0-9]{8}$/;

function extractImportCode(rawValue: string) {
  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  const directCode = value.toUpperCase();
  if (IMPORT_CODE_REGEX.test(directCode)) {
    return directCode;
  }

  try {
    const parsedUrl = new URL(value);
    const segment = parsedUrl.pathname.split('/').filter(Boolean).at(-1);

    if (segment) {
      const normalizedSegment = segment.toUpperCase();
      if (IMPORT_CODE_REGEX.test(normalizedSegment)) {
        return normalizedSegment;
      }
    }
  } catch {
    // Non-URL input is handled below by token extraction.
  }

  const token = value.toUpperCase().match(/[A-Z0-9]{8}/)?.[0];
  return token && IMPORT_CODE_REGEX.test(token) ? token : null;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Failed to import recipe';
}

export default function ImportPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async (inputValue: string) => {
    const importCode = extractImportCode(inputValue);

    if (!importCode) {
      setError('Enter a valid 8-character recipe code.');
      return;
    }

    setCode(importCode);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/import/${importCode}`);
      if (!res.ok) {
        throw new Error(
          res.status === 404 ? 'Recipe not found' : 'Failed to import'
        );
      }
      const data = await res.json();
      router.push(`/recipes/${data.slug}`);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const onScanSuccess = (decodedText: string) => {
    setShowScanner(false);
    handleImport(decodedText);
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-xl">
      <div className="text-center mb-12">
        <div className="inline-flex p-4 bg-emerald-100 text-emerald-700 rounded-3xl mb-6">
          <QrCode size={40} />
        </div>
        <h1 className="text-4xl font-bold text-stone-900 mb-4">
          Import Recipe
        </h1>
        <p className="text-stone-500">
          Scan a QR code or enter a recipe code to add it to your collection.
        </p>
      </div>

      <div className="space-y-6">
        {/* Alphanumeric Method */}
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-stone-100 rounded-lg text-stone-600">
              <Hash size={20} />
            </div>
            <h2 className="text-xl font-bold text-stone-800">
              Alphanumeric Code
            </h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleImport(code);
            }}
            className="flex gap-2"
          >
            <label htmlFor="import-code-input" className="sr-only">
              8-character recipe code
            </label>
            <input
              id="import-code-input"
              type="text"
              placeholder="e.g. A1B2C3D4"
              className="flex-1 px-4 py-3 rounded-2xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-center uppercase tracking-widest"
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
                )
              }
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={8}
              pattern="[A-Za-z0-9]{8}"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || code.length !== 8}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-200 text-white p-3 rounded-2xl transition-all"
              aria-label="Import recipe"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <ArrowRight size={24} />
              )}
            </button>
          </form>
          {error && (
            <p
              className="mt-3 text-red-500 text-sm text-center font-medium"
              aria-live="polite"
            >
              {error}
            </p>
          )}
        </div>

        {/* QR Scanner Trigger */}
        <button
          onClick={() => setShowScanner(true)}
          className="w-full bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all text-left group"
          type="button"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <QrCode size={20} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-stone-800">
                  Scan QR Code
                </h2>
                <p className="text-sm text-stone-400">
                  Use your camera or upload a photo
                </p>
              </div>
            </div>
            <ArrowRight
              size={20}
              className="text-stone-300 group-hover:text-emerald-600 transition-colors"
            />
          </div>
        </button>
      </div>

      {showScanner && (
        <QRScanner
          onScanSuccess={onScanSuccess}
          onClose={() => setShowScanner(false)}
        />
      )}

      <div className="mt-12 text-center">
        <p className="text-xs text-stone-400 uppercase tracking-widest font-bold">
          Safe & Secure Sharing
        </p>
      </div>
    </div>
  );
}
