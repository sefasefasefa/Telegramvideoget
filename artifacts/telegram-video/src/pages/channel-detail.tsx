import { useState } from 'react';
import { useParams } from 'wouter';
import { useGetChannelVideos, useGetSavedChannels, getGetChannelVideosQueryKey } from '@workspace/api-client-react';
import { TelegramVideo } from '@workspace/api-client-react/src/generated/api.schemas';
import { Navbar } from '@/components/navbar';
import { VideoCard } from '@/components/video-card';
import { VideoPlayerModal } from '@/components/video-player-modal';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Hash, Users } from 'lucide-react';
import { Link } from 'wouter';

const LIMIT = 24;

export default function ChannelDetail() {
  const params = useParams();
  const channelId = params.channelId || '';
  const [selectedVideo, setSelectedVideo] = useState<TelegramVideo | null>(null);
  const [offset, setOffset] = useState(0);

  const { data: savedChannels } = useGetSavedChannels();
  const channel = savedChannels?.find((c) => c.id === channelId);

  const { data: videosData, isLoading } = useGetChannelVideos(
    channelId,
    { offset, limit: LIMIT },
    {
      query: {
        enabled: !!channelId,
        queryKey: getGetChannelVideosQueryKey(channelId, { offset, limit: LIMIT }),
      },
    }
  );

  const loadMore = () => {
    if (videosData?.nextOffset) {
      setOffset(videosData.nextOffset);
    }
  };

  return (
    <>
      <Navbar />
      
      <main className="min-h-[calc(100vh-4rem)] bg-background">
        <div className="max-w-[1920px] mx-auto px-6 py-8">
          <div className="mb-6">
            <Link href="/">
              <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center">
                {channel?.type === 'channel' ? (
                  <Hash className="w-8 h-8 text-primary" />
                ) : (
                  <Users className="w-8 h-8 text-primary" />
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold font-serif text-foreground">
                  {channel?.title || 'Channel'}
                </h1>
                {channel?.username && (
                  <p className="text-muted-foreground font-mono mt-1">
                    @{channel.username}
                  </p>
                )}
              </div>
            </div>
          </div>

          {isLoading && offset === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-video bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : videosData?.videos && videosData.videos.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                {videosData.videos.map((video) => (
                  <VideoCard
                    key={video.messageId}
                    video={video}
                    onClick={() => setSelectedVideo(video)}
                  />
                ))}
              </div>

              {videosData.hasMore && (
                <div className="flex justify-center mt-8">
                  <Button
                    onClick={loadMore}
                    disabled={isLoading}
                    size="lg"
                    variant="outline"
                    data-testid="button-load-more"
                  >
                    {isLoading ? 'Loading...' : 'Load More'}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground">No videos found in this channel</p>
            </div>
          )}
        </div>
      </main>

      <VideoPlayerModal
        video={selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </>
  );
}
