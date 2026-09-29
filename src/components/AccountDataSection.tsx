'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { Dialog } from './Dialog';

interface DeleteResponse {
  error?: string;
}

/** Profile section for downloading your data and deleting your account. */
export function AccountDataSection() {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeDelete = () => {
    if (deleting) return;
    setShowDelete(false);
    setPassword('');
    setError(null);
  };

  const handleDelete = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data: DeleteResponse = await res.json().catch(() => ({}));
        setError(data.error ?? "Couldn't delete your account. Try again.");
        setDeleting(false);
        return;
      }
      // Refresh so the header drops the deleted session straight away.
      router.replace('/account-deleted');
      router.refresh();
    } catch {
      setError("Couldn't reach RecipeBrowser. Check your connection and try again.");
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="your-data-heading" className="rounded-2xl border border-stone-200 bg-white p-5 mt-12">
      <h2 id="your-data-heading" className="text-lg font-bold text-stone-900">
        Your data
      </h2>
      <p className="text-stone-700 mt-1 max-w-2xl">
        Download a copy of everything you have added: your profile, recipes, comments, ratings, likes, saves, follows,
        meal plan and shopping list. Passwords and sign-in details are never included.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 mt-4">
        <a
          href="/api/account/export"
          download
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100"
        >
          <Download size={18} aria-hidden="true" /> Download my data
        </a>
        <button
          type="button"
          onClick={() => setShowDelete(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-red-300 bg-white text-red-800 font-semibold hover:bg-red-50"
        >
          <Trash2 size={18} aria-hidden="true" /> Delete my account
        </button>
      </div>

      {showDelete && (
        <Dialog title="Delete your account?" onClose={closeDelete} className="max-w-md">
          <form onSubmit={handleDelete}>
            <p className="text-stone-700 text-sm mb-3">
              This permanently deletes your account, your recipes and their comments, and your comments, ratings, likes,
              saves, follows, meal plan and shopping list. It can&apos;t be undone.
            </p>
            <p className="text-stone-700 text-sm mb-4">
              Remixes other cooks made of your recipes stay, without the link back to yours. Download your data first if
              you want a copy.
            </p>
            <label htmlFor="delete-password" className="block text-sm font-semibold text-stone-800 mb-1">
              Your password
            </label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white mb-4"
            />
            {error && (
              <p role="alert" className="text-sm text-red-700 mb-4">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeDelete}
                className="px-4 py-2 text-stone-700 font-medium hover:bg-stone-100 rounded-lg"
              >
                Keep my account
              </button>
              <button
                type="submit"
                disabled={deleting || !password}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-700 text-white font-medium rounded-lg hover:bg-red-800 disabled:opacity-60"
              >
                {deleting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                Delete my account
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
