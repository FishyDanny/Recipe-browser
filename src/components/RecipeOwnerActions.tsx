'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MoreVertical, Edit, Trash2, Share2, AlertTriangle, Loader2, Link as LinkIcon, Mail, X as XIcon, Facebook, Hash, QrCode as QrIcon, RefreshCw, Download, Image as ImageIcon } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'

interface RecipeOwnerActionsProps {
  recipeId: string
  isOwner: boolean
  initialImportCode: string
}

export function RecipeOwnerActions({ recipeId, isOwner, initialImportCode }: RecipeOwnerActionsProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showCodeModal, setShowCodeModal] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const [importCode, setImportCode] = useState(initialImportCode)
  const [regenerating, setRegenerating] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const qrRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/recipes/${recipeId}`, { method: 'DELETE' })
      if (res.ok) {
        router.push('/recipes')
        router.refresh()
      } else {
        throw new Error('Failed to delete')
      }
    } catch (error) {
      alert('Error deleting recipe')
      setDeleting(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href)
        setCopySuccess(true)
      } else {
        // Fallback for non-secure contexts (HTTP/IP)
        const textArea = document.createElement("textarea")
        textArea.value = window.location.href
        
        // Ensure it's not visible but part of the DOM
        textArea.style.position = "fixed"
        textArea.style.left = "-9999px"
        textArea.style.top = "0"
        document.body.appendChild(textArea)
        
        textArea.focus()
        textArea.select()
        
        const successful = document.execCommand('copy')
        document.body.removeChild(textArea)
        
        if (successful) {
          setCopySuccess(true)
        } else {
          throw new Error("Fallback copy failed")
        }
      }
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
      alert('Failed to copy link. Please manually copy the URL from the address bar.')
    }
  }

  const handleRegenerateCode = async () => {
    setRegenerating(true)
    try {
      const res = await fetch(`/api/recipes/${recipeId}/regenerate-code`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        setImportCode(data.importCode)
      }
    } finally {
      setRegenerating(false)
    }
  }

  const downloadQR = (includeCode: boolean) => {
    const canvas = qrRef.current
    if (!canvas) return

    if (!includeCode) {
      const url = canvas.toDataURL("image/png")
      const link = document.createElement('a')
      link.download = `recipe-${importCode}.png`
      link.href = url
      link.click()
      return
    }

    const size = canvas.width
    const textHeight = 80

    const newCanvas = document.createElement('canvas')
    newCanvas.width = size
    newCanvas.height = size + textHeight
    const newCtx = newCanvas.getContext('2d')
    if (!newCtx) return

    // Background
    newCtx.fillStyle = '#FFFFFF'
    newCtx.fillRect(0, 0, newCanvas.width, newCanvas.height)

    // Draw QR
    newCtx.drawImage(canvas, 0, 0)

    // Draw Text
    newCtx.fillStyle = '#1c1917' // stone-900
    newCtx.font = 'bold 24px monospace'
    newCtx.textAlign = 'center'
    newCtx.fillText(importCode, size / 2, size + 35)
    
    newCtx.font = '14px sans-serif'
    newCtx.fillStyle = '#78716c' // stone-500
    newCtx.fillText('Scan in RecipeBrowser', size / 2, size + 60)

    const url = newCanvas.toDataURL("image/png")
    const link = document.createElement('a')
    link.download = `recipe-${importCode}-full.png`
    link.href = url
    link.click()
  }

  const getShareUrl = () => typeof window !== 'undefined' ? window.location.href : ''
  const getShareText = () => `Check out this recipe on RecipeBrowser!`

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-full hover:bg-stone-100 text-stone-500 transition-colors"
        >
          <MoreVertical size={20} />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-stone-100 py-1 z-50 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => { setIsOpen(false); setShowShareModal(true); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
            >
              <Share2 size={16} /> Share Link
            </button>
            <button
              onClick={() => { setIsOpen(false); setShowCodeModal(true); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
            >
              <Hash size={16} /> Share Code
            </button>
            <button
              onClick={() => { setIsOpen(false); setShowQRModal(true); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
            >
              <QrIcon size={16} /> Share QR Code
            </button>

            {isOwner && (
              <>
                <div className="border-t border-stone-100 my-1" />
                <button
                  onClick={() => router.push(`/recipes/${recipeId}/edit`)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50 transition-colors text-left"
                >
                  <Edit size={16} /> Edit Recipe
                </button>
                <button
                  onClick={() => { setIsOpen(false); setShowDeleteConfirm(true); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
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
            <button onClick={() => setShowShareModal(false)} className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"><XIcon size={20} /></button>
            <h3 className="text-xl font-bold text-stone-800 mb-6 text-center">Share Link</h3>
            
            <div className="grid grid-cols-4 gap-4 mb-6">
              <a href={`mailto:?subject=${encodeURIComponent(getShareText())}&body=${encodeURIComponent(getShareUrl())}`} className="flex flex-col items-center gap-2 text-stone-600 hover:text-emerald-600 transition-colors group">
                <div className="p-3 bg-stone-100 rounded-full group-hover:bg-emerald-100 transition-colors"><Mail size={24} /></div>
                <span className="t
