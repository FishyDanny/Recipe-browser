'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Settings, User, LogOut, ChevronDown } from 'lucide-react';
import { signOut } from '@/lib/auth-client';

interface UserMenuProps {
  user?: {
    name: string;
    email: string;
    image?: string | null;
  } | null;
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) {
    return (
      <div className="flex items-center gap-4 pl-2">
        <Link
          href="/login"
          className="text-sm font-semibold text-stone-600 hover:text-emerald-700 transition-colors"
        >
          Log In
        </Link>
        <Link
          href="/register"
          className="bg-emerald-600 text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-emerald-700 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
        >
          Sign Up
        </Link>
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 pl-2 hover:opacity-80 transition-opacity"
      >
        <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold overflow-hidden border border-emerald-200">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name}
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            user.name.charAt(0).toUpperCase()
          )}
        </div>
        <ChevronDown
          size={16}
          className={`text-stone-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-stone-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-3 border-b border-stone-100 mb-2">
            <p className="font-bold text-stone-800 truncate">{user.name}</p>
            <p className="text-xs text-stone-500 truncate">{user.email}</p>
          </div>

          <Link
            href="/profile"
            className="flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-emerald-700 transition-colors"
            onClick={() => setIsOpen(false)}
          >
            <User size={18} /> Profile
          </Link>

          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-emerald-700 transition-colors text-left">
            <Settings size={18} /> Settings
          </button>

          <div className="border-t border-stone-100 my-2 pt-2">
            <button
              onClick={async () => {
                await signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      router.push('/login');
                      router.refresh();
                      setIsOpen(false);
                    },
                  },
                });
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
            >
              <LogOut size={18} /> Log Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
