'use client'

import React, { createContext, useContext, useState, useCallback, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Toast } from './Toast'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastOption {
  title: string
  description?: string
  type?: ToastType
  duration?: number
}

interface ToastInstance extends ToastOption {
  id: string
}

interface ToastContextType {
  toast: (options: ToastOption) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastInstance[]>([])
  const mounted = useIsClient()

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(({ title, description, type = 'info', duration = 3000 }: ToastOption) => {
    const id = Math.random().toString(36).substring(2, 9)
    
    setToasts((prev) => {
      const next = [...prev, { id, title, description, type, duration }]
      if (next.length > 3) {
        return next.slice(-3)
      }
      return next
    })

    setTimeout(() => {
      dismiss(id)
    }, duration)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {mounted && createPortal(
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-full max-w-sm">
          {toasts.map((t) => (
            <Toast 
              key={t.id} 
              {...t} 
              type={t.type ?? 'info'}
              onClose={() => dismiss(t.id)} 
            />
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
