import { useEffect, useRef } from 'react';
import { TelegramVideo } from '@workspace/api-client-react/src/generated/api.schemas';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VideoPlayerModalProps {
  video: TelegramVideo | null;
  onClose: () => void;
}

export function VideoPlayerModal({ video, onClose }: VideoPlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video && videoRef.current) {
      videoRef.current.load();
    }
  }, [video]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    if (video) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [video, onClose]);

  if (!video) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      data-testid="video-player-modal"
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-4 right-4 z-10 text-white hover:bg-white/10"
        onClick={onClose}
        data-testid="button-close-player"
      >
        <X className="w-6 h-6" />
      </Button>

      <div
        className="w-full max-w-6xl"
        onClick={(e) => e.stopPropagation()}
      >
        <video
          ref={videoRef}
          controls
          autoPlay
          preload="none"
          crossOrigin="anonymous"
          className="w-full rounded-lg shadow-2xl"
          src={video.streamUrl}
          data-testid="video-player"
        >
          Your browser does not support the video tag.
        </video>

        {video.caption && (
          <div className="mt-4 px-2">
            <p className="text-white text-sm leading-relaxed">{video.caption}</p>
          </div>
        )}
      </div>
    </div>
  );
}
