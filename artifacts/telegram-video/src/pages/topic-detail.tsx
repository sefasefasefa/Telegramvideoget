import { useState } from 'react';
import { useParams } from 'wouter';
import { useGetTopicVideos, useGetSavedChannels, useGetChannelTopics, getGetTopicVideosQueryKey } from '@workspace/api-client-react';
import { TelegramVideo } from '@workspace/api-client-react/src/generated/api.schemas';
import { Navbar } from '@/components/navbar';
import { VideoCard } from '@/components/video-card';
import { VideoPlayerModal } from '@/components/video-player-modal';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Hash } from 'lucide-react';
import { Link } from 'wouter';

const LIMIT = 24;

export default function TopicDetail() {
  const params = useParams();
  const channelId = params.channelId || '';
  const topicId = params.topicId ? Number(params.topicId) : 0;
  const [selectedVideo, setSelectedVideo] = useState<TelegramVideo | null>(null);
  const [offset, setOffset] = useState(0);

  const { data: savedChannels } = useGetSavedChannels();
  const channel = savedChannels?.find((c) => c.id === channelId);
  
  const { data: topics } = useGetChannelTopics(channelId, {
    query: {
      enabled: !!channelId,
    },
  });
  const topic = topics?.find((t) => t.id === topicId);

  const { data: videosData, isLoading } = useGetTopicVideos(
    channelId,
    topicId,
    { offset, limit: LIMIT },
    {
      query: {
        enabled: !!channelId && !!topicId,
        queryKey: getGetTopicVideosQueryKey(channelId, topicId, { offset, limit: LIMIT }),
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
            <Link href={`/channels/${channelId}`}>
              <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Channel
              </Button>
            </Link>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-accent/10 flex items-center justify-center">
                <Hash className="w-8 h-8 text-accent" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-serif text-foreground">
                  {topic?.title || 'Topic'}
                </h1>
                <p className="text-muted-foreground mt-1">
                  in {channel?.title || 'Channel'}
                </p>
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
              <p className="text-muted-foreground">No videos found in this topic</p>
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
