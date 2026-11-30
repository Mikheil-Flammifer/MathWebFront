import { Link, useParams } from 'react-router-dom'
import { Eye, AlertTriangle, Pencil } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import { ROLES } from '../../utils/constants'
import useVideo from '../../hooks/useVideoPlayer'
import PaywallGate from '../../components/video/PaywallGate'
import ChapterVideoPlayer from '../../components/video/ChapterVideoPlayer'
import CommentSection from '../../components/video/CommentSection'
import EmptyState from '../../components/common/EmptyState'
import { getAssetUrl, getDifficultyInfo, getFullName, formatDate } from '../../utils/helpers'

export default function VideoPlayerPage() {
  const { id } = useParams()
  const { data: video, isLoading, isError } = useVideo(id)
  const user = useAuthStore((s) => s.user)

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="aspect-video skeleton rounded-xl" />
        <div className="h-6 skeleton rounded w-2/3" />
        <div className="h-4 skeleton rounded w-1/3" />
      </div>
    )
  }

  if (isError || !video) {
    return <EmptyState icon={AlertTriangle} title="Video not found" subtitle="It may have been removed or the link is incorrect." />
  }

  // The server decides access: no streamUrl means locked.
  const locked = !video.streamUrl
  const chapters = [...(video.chapters ?? [])].sort((a, b) => a.startSeconds - b.startSeconds)
  const diff = getDifficultyInfo(video.difficultyLevel)
  // The backend allows an admin, or the teacher who uploaded the video.
  const canEdit =
    !!user &&
    (user.role === ROLES.ADMIN ||
      (user.role === ROLES.TEACHER && video.uploadedBy?.id === user.id))


  return (
    <div className="max-w-6xl mx-auto">
      {locked ? (
        <PaywallGate videoTitle={video.title} />
      ) : (
        chapters.length ? (
          <ChapterVideoPlayer key={video.id} video={video} chapters={chapters} />
        ) : (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <video src={getAssetUrl(video.streamUrl)} crossOrigin="use-credentials" controls className="h-full w-full" />
          </div>
        )
      )}

      <div className="mt-5 mb-6">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h1 className="text-2xl font-semibold font-display text-chalk-50">{video.title}</h1>
          {canEdit && (
            <Link
              to={`/admin/videos/${video.id}/edit`}
              className="btn-secondary inline-flex shrink-0 items-center gap-1"
            >
              <Pencil size={15} /> Edit video
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-sm text-chalk-400 mb-3">
          <span className={`badge ${diff.badge}`}>{diff.label}</span>
          {video.free === true && <span className="badge-plasma">Free</span>}
          <span className="flex items-center gap-1"><Eye size={14} /> {video.viewCount ?? 0} views</span>
          <span>·</span>
          <span>{formatDate(video.createdAt)}</span>
        </div>
        <p className="text-sm text-chalk-500">By {getFullName(video.uploadedBy)}</p>
        {video.description && (
          <p className="text-sm text-chalk-300 mt-3 whitespace-pre-wrap">{video.description}</p>
        )}
      </div>

      <div className="divider mb-6" />
      <CommentSection videoId={id} initialCount={video.commentCount} />
    </div>
  )
}
