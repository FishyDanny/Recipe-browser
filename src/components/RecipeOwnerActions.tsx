'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Edit, Trash2, Share2, Link as LinkIcon, Mail, RefreshCw, Download, Loader2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Dialog } from './Dialog';

interface RecipeOwnerActionsProps {
  recipeId: string;
  recipeSlug: string;
  recipeTitle: string;
  isOwner: boolean;
  initialImportCode: string;
}

/**
 * Share (code, QR and link) for everyone, plus edit and delete for the
 * recipe's author.
 */
export function RecipeOwnerActions({
  recipeId,
  recipeSlug,
  recipeTitle,
  isOwner,
  initialImportCode,
}: RecipeOwnerActionsProps) {
  const router = useRouter();
  const [showShare, setShowShare] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [importCode, setImportCode] = useState(initialImportCode);
  const [regenerating, setRegenerating] = useState(false);
  const qrRef = useRef<HTMLCanvasElement>(null);

  const getShareUrl = () =>
    typeof window !== 'undefined' ? `${window.location.origin}/recipes/${recipeSlug}` : `/recipes/${recipeSlug}`;
  const getQrValue = () =>
    typeof window !== 'undefined' ? `${window.location.origin}/import/${importCode}` : `/import/${importCode}`;

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/recipes/${recipeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      router.push('/recipes');
      router.refresh();
    } catch {
      setDeleteError("Couldn't delete the recipe. Check your connection and try again.");
      setDeleting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    setTimeout(() => setCopyState('idle'), 2500);
  };

  const handleRegenerateCode = async () => {
    setRegenerating(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/regenerate-code`, { method: 'POST' });
      if (res.ok) {
        const data: { importCode: string } = await res.json();
        setImportCode(data.importCode);
      }
    } finally {
      setRegenerating(false);
    }
  };

  const downloadQR = () => {
    const canvas = qrRef.current;
    if (!canvas) return;
    const padding = 40;
    const header = 90;
    const footer = 90;
    const size = canvas.width;
    const output = document.createElement('canvas');
    output.width = size + padding * 2;
    output.height = size + padding * 2 + header + footer;
    const ctx = output.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.fillStyle = '#2e2620';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Georgia, serif';
    let title = recipeTitle;
    while (ctx.measureText(`${title}...`).width > output.width - padding * 2 && title.length > 0) {
      title = title.slice(0, -1);
    }
    ctx.fillText(title === recipeTitle ? title : `${title}...`, output.width / 2, padding + 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(padding, header + padding, size, size);
    ctx.drawImage(canvas, padding, header + padding);
    ctx.fillStyle = '#b8472b';
    ctx.font = 'bold 32px monospace';
    ctx.fillText(importCode, output.width / 2, output.height - footer + 36);
    ctx.fillStyle = '#54483d';
    ctx.font = '15px sans-serif';
    ctx.fillText('Enter this code at RecipeBrowser > Import', output.width / 2, output.height - footer + 64);

    const link = document.createElement('a');
    link.download = `${recipeSlug}-qr.png`;
    link.href = output.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setShowShare(true)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-800 font-semibold hover:bg-stone-100 transition-colors"
      >
        <Share2 size={18} aria-hidden="true" /> Share
      </button>

      {isOwner && (
        <>
          <Link
            href={`/recipes/${recipeSlug}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-800 font-semibold hover:bg-stone-100 transition-colors"
          >
            <Edit size={18} aria-hidden="true" /> Edit
          </Link>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-red-700 font-semibold hover:bg-red-50 transition-colors"
          >
            <Trash2 size={18} aria-hidden="true" /> Delete
          </button>
        </>
      )}

      {showShare && (
        <Dialog title="Share this recipe" onClose={() => setShowShare(false)} className="max-w-md">
          <p className="text-stone-600 text-sm mb-4">
            Read out the code, or let someone scan the QR. They type the code into Import or the search bar and the
            recipe opens.
          </p>
          <div className="bg-stone-100 rounded-xl p-4 text-center mb-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">Share code</div>
            <div className="text-3xl font-mono font-bold text-stone-900 tracking-widest" data-testid="import-code">
              {importCode}
            </div>
          </div>
          <div className="flex justify-center mb-4">
            <div className="bg-white p-2 rounded-xl border border-stone-200">
              <QRCodeCanvas
                ref={qrRef}
                value={getQrValue()}
                size={176}
                level="M"
                marginSize={2}
                title={`QR code for ${recipeTitle}`}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium"
            >
              <LinkIcon size={16} aria-hidden="true" />
              {copyState === 'copied' ? 'Link copied' : copyState === 'failed' ? 'Copy failed' : 'Copy link'}
            </button>
            <a
              href={`mailto:?subject=${encodeURIComponent(recipeTitle)}&body=${encodeURIComponent(`${recipeTitle}: ${getShareUrl()}`)}`}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium"
            >
              <Mail size={16} aria-hidden="true" /> Email
            </a>
            <button
              type="button"
              onClick={downloadQR}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium"
            >
              <Download size={16} aria-hidden="true" /> Save QR
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={handleRegenerateCode}
                disabled={regenerating}
                className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium disabled:opacity-60"
              >
                <RefreshCw size={16} aria-hidden="true" className={regenerating ? 'animate-spin' : ''} /> New code
              </button>
            )}
          </div>
          <p role="status" className="sr-only">
            {copyState === 'copied' ? 'Link copied to the clipboard' : ''}
          </p>
        </Dialog>
      )}

      {showDeleteConfirm && (
        <Dialog title="Delete this recipe?" onClose={() => setShowDeleteConfirm(false)}>
          <p className="text-stone-600 text-sm mb-6">
            This permanently removes the recipe and its comments. Remixes other people made stay, but lose their link
            back to it.
          </p>
          {deleteError && (
            <p role="alert" className="text-sm text-red-700 mb-4">
              {deleteError}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(false)}
              className="px-4 py-2 text-stone-700 font-medium hover:bg-stone-100 rounded-lg"
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-700 text-white font-medium rounded-lg hover:bg-red-800 disabled:opacity-60"
            >
              {deleting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              Delete recipe
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
