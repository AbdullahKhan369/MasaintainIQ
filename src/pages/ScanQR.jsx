import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import jsQR from 'jsqr'

// Public page: /scan
// Uses the device's camera (via getUserMedia) to live-scan a physical QR
// label stuck on an asset, then redirects straight to /asset/:asset_code.
// This is separate from just opening the QR with a phone's native camera app
// (that already worked once Phase 5 shipped) — this is an IN-APP scanner for
// people who land on the site directly instead of scanning with their phone
// camera first, or whose phone doesn't auto-detect QR codes.

export default function ScanQR() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const navigate = useNavigate()

  // 'starting' | 'scanning' | 'error'
  const [status, setStatus] = useState('starting')
  const [errorMsg, setErrorMsg] = useState('')
  const [manualCode, setManualCode] = useState('')

  useEffect(() => {
    startCamera()
    return stopCamera
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function startCamera() {
    setStatus('starting')
    setErrorMsg('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setErrorMsg('This browser does not support camera access. Enter the asset code manually below.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      setStatus('scanning')
      rafRef.current = requestAnimationFrame(scanLoop)
    } catch (err) {
      setStatus('error')
      if (err.name === 'NotAllowedError') {
        setErrorMsg(
          'Camera access was denied. Please allow camera permission and try again, or enter the asset code manually below.'
        )
      } else {
        setErrorMsg('Could not access the camera. You can enter the asset code manually below.')
      }
    }
  }

  function stopCamera() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  function scanLoop() {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) {
      rafRef.current = requestAnimationFrame(scanLoop)
      return
    }

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const code = jsQR(imageData.data, imageData.width, imageData.height)

      if (code && code.data) {
        handleDecoded(code.data)
        return // stop the loop — we're navigating away
      }
    }

    rafRef.current = requestAnimationFrame(scanLoop)
  }

  function extractAssetPath(text) {
    const trimmed = (text || '').trim()

    // QR normally encodes a full URL like https://yourapp.com/asset/ELE-2026-483
    try {
      const url = new URL(trimmed)
      if (url.pathname.startsWith('/asset/')) return url.pathname
      return null
    } catch {
      // Not a full URL — maybe someone scanned/typed just the raw asset code.
      if (/^[A-Za-z0-9-]+$/.test(trimmed)) return `/asset/${trimmed}`
      return null
    }
  }

  function handleDecoded(text) {
    stopCamera()
    const path = extractAssetPath(text)

    if (path) {
      navigate(path)
    } else {
      setStatus('error')
      setErrorMsg("That QR code doesn't look like a MaintainIQ asset code. Try again or enter it manually below.")
    }
  }

  function handleManualSubmit(e) {
    e.preventDefault()
    if (!manualCode.trim()) return
    navigate(`/asset/${manualCode.trim()}`)
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <Link to="/" className="text-slate-400 text-sm hover:text-white mb-4 inline-block">
          ← Back
        </Link>

        <h1 className="text-white text-xl font-bold mb-4 text-center">Scan Asset QR Code</h1>

        <div className="relative bg-black rounded-xl overflow-hidden aspect-square">
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          <canvas ref={canvasRef} className="hidden" />

          {status === 'scanning' && (
            <div className="absolute inset-0 border-[3px] border-white/40 m-8 rounded-xl pointer-events-none" />
          )}

          {status === 'starting' && (
            <div className="absolute inset-0 flex items-center justify-center text-white text-sm">
              Starting camera...
            </div>
          )}
        </div>

        {status === 'scanning' && (
          <p className="text-slate-400 text-sm text-center mt-4">
            Point your camera at the QR code on the asset label.
          </p>
        )}

        {status === 'error' && (
          <div className="bg-red-950 border border-red-800 text-red-200 text-sm p-3 rounded-lg mt-4">
            {errorMsg}
            <button onClick={startCamera} className="block mt-2 text-red-100 underline">
              Try camera again
            </button>
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="mt-6 space-y-2">
          <label className="text-slate-400 text-xs">Or enter the asset code manually</label>
          <div className="flex gap-2">
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="e.g. ELE-2026-483"
              className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              Go
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
