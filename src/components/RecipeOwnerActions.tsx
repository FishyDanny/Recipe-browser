'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  MoreVertical,
  Edit,
  Trash2,
  Share2,
  AlertTriangle,
  Link as LinkIcon,
  Mail,
  X as XIcon,
  Hash,
  QrCode as QrIcon,
  RefreshCw,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

interface RecipeOwnerActionsProps {
  recipeId: string;
  recipeSlug: string;
  recipeTitle: string;
  isOwner: boolean;
  initialImportCode: string;
}

export function RecipeOwnerActions({
  recipeId,
  recipeSlug,
  recipeTitle,
  isOwner,
  initialImportCode,
}: RecipeOwnerActionsProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [importCode, setImportCode] = useState(initialImportCode);
  const [regenerating, setRegenerating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/recipes');
        router.refresh();
      } else {
        throw new Error('Failed to delete');
      }
    } catch {
      alert('Error deleting recipe');
      setDeleting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setCopySuccess(true);
      } else {
        // Fallback for non-secure contexts (HTTP/IP)
        const textArea = document.createElement('textarea');
        textArea.value = window.location.href;

        // Ensure it's not visible but part of the DOM
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '0';
        document.body.appendChild(textArea);

        textArea.focus();
        textArea.select();

        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (successful) {
          setCopySuccess(true);
        } else {
          throw new Error('Fallback copy failed');
        }
      }
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      alert(
        'Failed to copy link. Please manually copy the URL from the address bar.'
      );
    }
  };

  const handleRegenerateCode = async () => {
    setRegenerating(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/regenerate-code`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setImportCode(data.importCode);
      }
    } finally {
      setRegenerating(false);
    }
  };

  const downloadQR = (includeCode: boolean) => {
    const canvas = qrRef.current;
    if (!canvas) return;

    const size = canvas.width;
    const padding = 40;
    const headerHeight = 100; // For title
    const footerHeight = includeCode ? 100 : 0;
    const totalWidth = size + padding * 2;
    const totalHeight = size + padding * 2 + headerHeight + footerHeight;

    const newCanvas = document.createElement('canvas');
    newCanvas.width = totalWidth;
    newCanvas.height = totalHeight;
    const ctx = newCanvas.getContext('2d');
    if (!ctx) return;

    // 1. Background
    ctx.fillStyle = '#FAFAF9'; // stone-50
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    // Border
    ctx.strokeStyle = '#E7E5E4'; // stone-200
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, totalWidth - 20, totalHeight - 20);

    // 2. Title
    ctx.fillStyle = '#1C1917'; // stone-900
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    // Wrap text logic could be added here, but simple truncate for now
    const maxWidth = totalWidth - padding * 2;
    let titleText = recipeTitle;
    if (ctx.measureText(titleText).width > maxWidth) {
      // Simple truncate
      while (
        ctx.measureText(titleText + '...').width > maxWidth &&
        titleText.length > 0
      ) {
        titleText = titleText.slice(0, -1);
      }
      titleText += '...';
    }
    ctx.fillText(titleText, totalWidth / 2, padding + 40);

    // Subtitle
    ctx.fillStyle = '#78716C'; // stone-500
    ctx.font = '16px sans-serif';
    ctx.fillText('Scan to cook with me', totalWidth / 2, padding + 70);

    // 3. Draw QR
    // Draw white background box for QR
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(padding, headerHeight + padding, size, size);
    ctx.drawImage(canvas, padding, headerHeight + padding);

    // 4. Code Footer
    if (includeCode) {
      const footerY = totalHeight - footerHeight + 40;

      ctx.fillStyle = '#059669'; // emerald-600
      ctx.font = 'bold 32px monospace';
      ctx.fillText(importCode, totalWidth / 2, footerY);

      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#A8A29E'; // stone-400
      ctx.fillText('Recipe Browser Import Code', totalWidth / 2, footerY + 25);
    }

    const url = newCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${recipeTitle.replace(/\s+/g, '-').toLowerCase()}-qr.png`;
    link.href = url;
    link.click();
  };

  const getShareUrl = () =>
    typeof window !== 'undefined' ? window.location.href : '';
  const getShareText = () => `Check out this recipe on Recipe Browser!`;
  const getQrValue = () => {
    if (typeof window === 'undefined') {
      return `/import/${importCode}`;
    }

    return `${window.location.origin}/import/${importCode}`;
  };

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-full hover:bg-stone-100 text-stone-500 transition-colors"
          aria-label="Recipe actions"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <MoreVertical size={20} />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-stone-100 py-1 z-50 animate-in fade-in zoom-in-95 duration-200" role="menu">
            <button
              onClick={() => {
                setIsOpen(false);
                setShowShareModal(true);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
              role="menuitem"
            >
              <Share2 size={16} /> Share Link
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                setShowCodeModal(true);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
              role="menuitem"
            >
              <Hash size={16} /> Share Code
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                setShowQRModal(true);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
              role="menuitem"
            >
              <QrIcon size={16} /> Share QR Code
            </button>

            {isOwner && (
              <>
                <div className="border-t border-stone-100 my-1" />
                <button
                  onClick={() => router.push(`/recipes/${recipeSlug}/edit`)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
                  role="menuitem"
                >
                  <Edit size={16} /> Edit Recipe
                </button>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setShowDeleteConfirm(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
                  role="menuitem"
                >
                  <Trash2 size={16} /> Delete Recipe
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative">
            <button
              onClick={() => setShowShareModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"
            >
              <XIcon size={20} />
            </button>
            <h3 className="text-xl font-bold text-stone-800 mb-6 text-center">
              Share Link
            </h3>

            <div className="grid grid-cols-4 gap-4 mb-6">
              <a
                href={`mailto:?subject=${encodeURIComponent(getShareText())}&body=${encodeURIComponent(getShareUrl())}`}
                className="flex flex-col items-center gap-2 text-stone-600 hover:text-emerald-600 transition-colors group"
              >
                <div className="p-3 bg-stone-100 rounded-full group-hover:bg-emerald-100 transition-colors">
                  <Mail size={24} />
                </div>
                <span className="text-xs font-medium">Email</span>
              </a>
              <button
                onClick={handleCopyLink}
                className="flex flex-col items-center gap-2 text-stone-600 hover:text-emerald-600 transition-colors group"
              >
                <div className="p-3 bg-stone-100 rounded-full group-hover:bg-emerald-100 transition-colors">
                  <LinkIcon size={24} />
                </div>
                <span className="text-xs font-medium">
                  {copySuccess ? 'Copied!' : 'Copy'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Code Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative text-center">
            <button
              onClick={() => setShowCodeModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"
            >
              <XIcon size={20} />
            </button>
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
              <Hash size={32} />
            </div>
            <h3 className="text-xl font-bold text-stone-800 mb-2">
              Import Code
            </h3>
            <p className="text-stone-500 text-sm mb-6">
              Share this code with friends to import this recipe instantly.
            </p>

            <div className="bg-stone-100 p-4 rounded-xl mb-6">
              <div className="text-3xl font-mono font-bold text-stone-800 tracking-widest">
                {importCode}
              </div>
            </div>

            {isOwner && (
              <button
                onClick={handleRegenerateCode}
                disabled={regenerating}
                className="flex items-center justify-center gap-2 w-full py-3 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors text-stone-600 font-medium"
              >
                <RefreshCw
                  size={18}
                  className={regenerating ? 'animate-spin' : ''}
                />
                Generate New Code
              </button>
            )}
          </div>
        </div>
      )}

      {/* Share QR Modal */}
      {showQRModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative text-center">
            <button
              onClick={() => setShowQRModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"
            >
              <XIcon size={20} />
            </button>
            <h3 className="text-xl font-bold text-stone-800 mb-6">
              Recipe QR Code
            </h3>

            <div className="bg-white p-4 rounded-xl border border-stone-200 inline-block mb-6">
              <QRCodeCanvas
                ref={qrRef}
                value={getQrValue()}
                size={200}
                level="H"
                includeMargin={true}
              />
            </div>
            <p className="text-stone-500 text-sm mb-4">
              Scan with the Recipe Browser app to import.
            </p>

            <div className="flex gap-3 justify-center">
              <button
                onClick={() => downloadQR(false)}
                className="flex flex-1 items-center justify-center gap-2 py-2 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition-colors text-sm font-medium"
              >
                <Download size={16} /> Save QR
              </button>
              <button
                onClick={() => downloadQR(true)}
                className="flex flex-1 items-center justify-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors text-sm font-medium"
              >
                <ImageIcon size={16} /> With Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-lg font-bold">Delete Recipe?</h3>
            </div>
            <p className="text-stone-500 text-sm mb-6">
              This action cannot be undone. This will permanently remove your
              recipe.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-stone-600 font-medium hover:bg-stone-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700"
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
