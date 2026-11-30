import { useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { getAssetUrl } from '../../utils/helpers'

function formatTime(value) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

export default function ChapterVideoPlayer({ video, chapters }) {
  const player = useRef(null)
  const container = useRef(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const active = chapters.reduce((result, chapter, index) => currentTime >= chapter.startSeconds ? index : result, -1)
  const seek = (time) => {
    if (!player.current) return
    player.current.currentTime = time
    setCurrentTime(time)
  }
  const togglePlay = () => {
    if (player.current.paused) player.current.play().catch(() => {})
    else player.current.pause()
  }
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (container.current?.requestFullscreen) await container.current.requestFullscreen()
      else if (player.current?.webkitEnterFullscreen) player.current.webkitEnterFullscreen()
    } catch { /* Fullscreen may be unavailable on this device. */ }
  }

  return (
    <div ref={container} onFullscreenChange={() => setFullscreen(!!document.fullscreenElement)} className="relative overflow-hidden rounded-xl bg-black fullscreen:rounded-none">
      <div className="aspect-video fullscreen:aspect-auto fullscreen:h-screen">
        <video ref={player} src={getAssetUrl(video.streamUrl)} crossOrigin="use-credentials" className="h-full w-full" onClick={togglePlay}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)} />
      </div>
      <div className="absolute right-2 top-2 z-10 w-[min(18rem,80%)] sm:right-4 sm:top-4">
        <button type="button" aria-expanded={expanded} aria-controls="video-sections" onClick={() => setExpanded(!expanded)} className="ml-auto flex items-center gap-2 rounded-lg bg-black/85 px-3 py-2 text-sm font-medium text-white hover:bg-black">
          Video sections {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {expanded && <nav id="video-sections" aria-label="Video sections" className="mt-1 max-h-[min(45vh,20rem)] overflow-y-auto rounded-lg border border-white/15 bg-black/90 p-2">
          <ol className="space-y-1">{chapters.map((chapter, index) => <li key={chapter.startSeconds}>
            <button type="button" aria-current={active === index ? 'true' : undefined} onClick={() => seek(chapter.startSeconds)} className={`flex w-full items-start justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-white/10 ${active === index ? 'bg-violet-500/30 text-white' : 'text-white/80'}`}>
              <span>{chapter.title}</span><span className="shrink-0 tabular-nums text-white/60">{formatTime(chapter.startSeconds)}</span>
            </button>
          </li>)}</ol>
        </nav>}
      </div>
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/85 to-transparent px-3 pb-2 pt-5 text-white sm:px-4">
        <div className="relative flex h-5 items-center">
          <input aria-label="Video progress" type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} disabled={!duration} onChange={(event) => seek(Number(event.target.value))} className="relative z-10 w-full cursor-pointer accent-violet-400" />
          {duration > 0 && <div aria-hidden="true" className="pointer-events-none absolute left-[8px] right-[8px] z-20 h-2">{chapters.filter((chapter) => chapter.startSeconds < duration).map((chapter) => <span key={chapter.startSeconds} className="absolute top-0 h-2 w-1 -translate-x-1/2 rounded-full bg-white shadow" style={{ left: `${chapter.startSeconds / duration * 100}%` }} />)}</div>}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay} className="rounded p-1 hover:bg-white/15">{playing ? <Pause size={19} /> : <Play size={19} />}</button>
          <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => { player.current.muted = !player.current.muted; setMuted(player.current.muted) }} className="rounded p-1 hover:bg-white/15">{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
          <span className="tabular-nums text-xs sm:text-sm">{formatTime(currentTime)} / {formatTime(duration)}</span>
          <button type="button" aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFullscreen} className="ml-auto rounded p-1 hover:bg-white/15">{fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}</button>
        </div>
      </div>
    </div>
  )
}
