'use client'

import { signOut } from '@/lib/auth-client'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

export function SignOutButton() {
  const router = useRouter()
  return (
    <button
      onClick={async () => {
        await signOut({
          fetchOptions: {
            onSuccess: () => {
              router.push('/login')
              router.refresh()
            }
          }
        })
      }}
      className="flex items-center gap-2 px-6 py-2 bg-stone-100 text-stone-700 font-bold rounded-full hover:bg-stone-200 transition-colors btn-bounce"
    >
      <LogOut size={18} /> Sign Out
    </button>
  )
}
