'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import NextImage from 'next/image'
import { MAX_SOURCE_FILE_BYTES } from '@/lib/image-limits'

const AVATAR_SIZE = 256
import { X, Loader2, Save, Upload } from 'lucide-react'
import Cropper from 'react-easy-crop'

type Point = { x: number; y: number }
type Area = { width: number; height: number; x: number; y: number }

interface EditProfileModalProps {
  initialBio?: string
  initialIsPublicSaved: boolean
  initialImage?: string
  onClose: () => void
}

export function EditProfileModal({ initialBio, initialIsPublicSaved, initialImage, onClose }: EditProfileModalProps) {
  const router = useRouter()
  const [bio, setBio] = useState(initialBio || '')
  const [isPublicSaved, setIsPublicSaved] = useState(initialIsPublicSaved)
  const [imageSrc, setImageSrc] = useState(initialImage || '')
  const [loading, setLoading] = useState(false)
  
  // Crop State
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [isCropping, setIsCropping] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (e.target.files[0].size > MAX_SOURCE_FILE_BYTES) {
        setSaveError('That photo is too large. Try a smaller one.')
        return
      }
      const reader = new FileReader()
      reader.addEventListener('load', () => {
        setImageSrc(reader.result as string)
        setIsCropping(true)
      })
      reader.readAsDataURL(e.target.files[0])
    }
  }

  const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image()
      image.addEventListener('load', () => resolve(image))
      image.addEventListener('error', (error) => reject(error))
      image.setAttribute('crossOrigin', 'anonymous')
      image.src = url
    })

  const getCroppedImg = async (imageSrc: string, pixelCrop: Area): Promise<string> => {
    const image = await createImage(imageSrc)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) return ''

    // Avatars show at 24 to 128 px, so a 256 px square is plenty and keeps
    // the data URL small enough to sit in every page that shows the cook.
    canvas.width = AVATAR_SIZE
    canvas.height = AVATAR_SIZE

    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE
    )

    return canvas.toDataURL('image/jpeg', 0.85)
  }

  const handleSaveCrop = async () => {
    if (croppedAreaPixels && imageSrc) {
      try {
        const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels)
        setImageSrc(croppedImage)
        setIsCropping(false)
      } catch (e) {
        console.error(e)
        setIsCropping(false)
      }
    } else {
        setIsCropping(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio, isPublicSaved, image: imageSrc }),
      })
      if (res.ok) {
        router.refresh()
        onClose()
      } else {
        const body: { error?: string } = await res.json().catch(() => ({}))
        setSaveError(body.error ?? "Couldn't save your profile. Try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-stone-900">Edit profile</h2>
          <button onClick={onClose} aria-label="Close" className="text-stone-600 hover:text-stone-900 p-2 hover:bg-stone-100 rounded-full transition-colors">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {saveError && (
            <p role="alert" className="text-sm text-red-700">
              {saveError}
            </p>
          )}
          {/* Profile Picture Section */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-stone-600">Profile Picture</label>
            
            {isCropping ? (
              <div className="relative h-64 w-full bg-stone-100 rounded-xl overflow-hidden">
                <Cropper
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    <button type="button" onClick={() => setIsCropping(false)} className="px-4 py-2 bg-white text-stone-600 rounded-full shadow-md text-sm font-bold">Cancel</button>
                    <button type="button" onClick={handleSaveCrop} className="px-4 py-2 bg-emerald-600 text-white rounded-full shadow-md text-sm font-bold">Done</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-stone-100 overflow-hidden border-2 border-stone-200 shrink-0">
                  {imageSrc && (imageSrc.startsWith('data:') || imageSrc.startsWith('/') || (() => { try { new URL(imageSrc); return true; } catch { return false; } })()) ? (
                    <NextImage src={imageSrc} alt="Profile" fill unoptimized className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <Upload size={24} />
                    </div>
                  )}
                </div>
                <div className="space-y-2 flex-1">
                    <label className="flex items-center gap-2 px-4 py-2 border border-stone-200 rounded-lg cursor-pointer hover:bg-stone-50 transition-colors text-sm font-medium text-stone-600">
                        <Upload size={16} /> Upload Photo
                        <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                    </label>
                    <div className="flex gap-2">
                        <input 
                            placeholder="Or paste URL..." 
                            className="flex-1 px-3 py-2 border border-stone-200 rounded-lg text-sm"
                            onChange={(e) => setImageSrc(e.target.value)}
                        />
                        {imageSrc && !imageSrc.startsWith('data:') && (
                            <button type="button" onClick={() => setIsCropping(true)} className="p-2 bg-stone-100 rounded-lg hover:bg-stone-200">
                                <SettingsIcon size={16} />
                            </button>
                        )}
                    </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-2">Bio</label>
            <textarea
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-stone-50 min-h-[100px] resize-none transition-all"
              placeholder="Tell us about your cooking journey..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-100">
            <div>
              <p className="font-semibold text-stone-700">Public Saved Recipes</p>
              <p className="text-xs text-stone-500">Allow others to see your collection</p>
            </div>
            
            {/* Fixed Toggle Switch */}
            <button
              type="button"
              onClick={() => setIsPublicSaved(!isPublicSaved)}
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                isPublicSaved ? 'bg-emerald-500' : 'bg-stone-300'
              }`}
            >
              <span className="sr-only">Use setting</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isPublicSaved ? 'translate-x-6' : 'translate-x-0'
                } -mt-[2px] -ml-[2px]`} 
              />
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 btn-bounce shadow-lg shadow-emerald-200"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
            Save Changes
          </button>
        </form>
      </div>
    </div>
  )
}

function SettingsIcon({ size }: { size: number }) {
    return <Upload size={size} /> // Placeholder if needed or verify icon usage
}