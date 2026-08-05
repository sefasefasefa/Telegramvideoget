import { TelegramVideo } from '@workspace/api-client-react/src/generated/api.schemas';
import { PlayCircle, Clock } from 'lucide-react';

interface VideoCardProps {
  video: TelegramVideo;
  onClick: () => void;
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb < 1000) return `${mb.toFixed(0)}MB`;
  return `${(mb / 1024).toFixed(1)}GB`;
}

export function VideoCard({ video, onClick }: VideoCardProps) {
  return (
    <div
      className="video-card group cursor-pointer relative overflow-hidden rounded-lg bg-card border border-card-border transition-all duration-300 hover:scale-[1.02] hover:shadow-lg"
      onClick={onClick}
      data-testid={`video-card-${video.messageId}`}
    >
      <div className="relative aspect-video bg-muted overflow-hidden">
        {video.thumbUrl ? (
          <img
            src={video.thumbUrl}
            alt={video.caption || 'Video thumbnail'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <PlayCircle className="w-12 h-12 text-muted-foreground opacity-40" />
          </div>
        )}
        
        <div className="video-thumbnail-overlay" />
        
        {video.duration && (
          <div className="absolute bottom-2 right-2 bg-black/90 text-white text-xs font-mono px-1.5 py-0.5 rounded flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDuration(video.duration)}
          </div>
        )}
        
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center">
            <PlayCircle className="w-10 h-10 text-primary-foreground" />
          </div>
        </div>
      </div>
      
      {(video.caption || video.fileName) && (
        <div className="p-3 space-y-1">
          {video.caption && (
            <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
              {video.caption}
            </p>
          )}
          <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
            {video.fileName && (
              <span className="truncate">{video.fileName}</span>
            )}
            {video.fileSize && (
              <span className="ml-2 shrink-0">{formatFileSize(video.fileSize)}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
