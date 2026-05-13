'use client'

import React from 'react'
import { X } from 'lucide-react'
import { ToastType } from './ToastProvider'

interface ToastProps {
  id: string
  title: string
  description?: string
  type: ToastType
  onClose: () => void
}

export function Toast({ title, description, type, onClose }: ToastProps) {
  const typeStyles = {
    success: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-800',
      iconBg: 'bg-emerald-600',
      accent: 'text-emerald-600'
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      iconBg: 'bg-red-600',
      accent: 'text-red-600'
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      iconBg: 'bg-blue-600',
      accent: 'text-blue-600'
    }
  }

  const styles = typeStyles[type]

  return (
    <div 
      className={`
        organic-card 
        ${styles.bg} ${styles.border} border p-4 rounded-2xl shadow-sm 
        animate-in fade-in slide-in-from-right-full duration-300
        flex items-start gap-3 w-full max-w-sm
      `}
    >
      <div className={`w-6 h-6 ${styles.iconBg} rounded-full flex-shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className={`font-bold text-sm ${styles.text}`}>{title}</p>
        {description && (
          <p className={`text-xs ${styles.text} opacity-80 line-clamp-2`}>
            {description}
          </p>
        )}
      </div>
      <button 
        onClick={onClose}
        className={`p-1 rounded-lg hover:bg-stone-200 transition-colors ${styles.accent}`}
      >
        <X size={14} />
      </button>
    </div>
  )
}
