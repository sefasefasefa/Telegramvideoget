import { useState } from 'react';
import { useGetSavedChannels, useGetChannelVideos, getGetSavedChannelsQueryKey } from '@workspace/api-client-react';
import { TelegramVideo } from '@workspace/api-client-react/src/generated/api.schemas';
import { Navbar } from '@/components/navbar';
import { ChannelCard } from '@/components/channel-card';
import { VideoCard } from '@/components/video-card';
import { VideoPlayerModal } from '@/components/video-player-modal';
import { Video, Inbox } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const [selectedVideo, setSelectedVideo] = useState<TelegramVideo | null>(null);
  const { data: savedChannels, isLoading: loadingChannels } = useGetSavedChannels();

  // Fetch recent videos from all saved channels
  const firstChannel = savedChannels?.[0];
  const { data: recentVideos, isLoading: loadingVideos } = useGetChannelVideos(
    firstChannel?.id || '',
    { limit: 24 },
    {
      query: {
        enabled: !!firstChannel,
        queryKey: firstChannel ? undefined : ['skip'],
      },
    }
  );

  if (loadingChannels) {
    return (
      <>
        <Navbar />
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading channels...</p>
          </div>
        </div>
      </>
    );
  }

  const hasChannels = savedChannels && savedChannels.length > 0;

  return (
    <>
      <Navbar />
      
      <main className="min-h-[calc(100vh-4rem)] bg-background">
        {hasChannels ? (
          <>
            {/* Saved Channels Horizontal Rail */}
            <section className="border-b border-border bg-card/30 backdrop-blur-sm">
              <div className="max-w-[1920px] mx-auto px-6 py-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold font-serif text-foreground">
                    Your Channels
                  </h2>
                  <Link href="/settings">
                    <Button variant="outline" size="sm" data-testid="button-manage-channels">
                      Manage
                    </Button>
                  </Link>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin">
                  {savedChannels.map((channel) => (
                    <ChannelCard key={channel.id} channel={channel} />
                  ))}
                </div>
              </div>
            </section>

            {/* Recent Videos Grid */}
            <section className="max-w-[1920px] mx-auto px-6 py-8">
              <h2 className="text-2xl font-bold font-serif text-foreground mb-6">
                Recent Videos
              </h2>

              {loadingVideos ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="aspect-video bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : recentVideos?.videos && recentVideos.videos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                  {recentVideos.videos.map((video) => (
                    <VideoCard
                      key={video.messageId}
                      video={video}
                      onClick={() => setSelectedVideo(video)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <Inbox className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">
                    No videos found in your channels
                  </p>
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="flex items-center justify-center min-h-[calc(100vh-8rem)] px-4">
            <div className="text-center space-y-4 max-w-md">
              <div className="w-20 h-20 rounded-2xl bg-muted mx-auto flex items-center justify-center">
                <Video className="w-10 h-10 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-bold font-serif text-foreground">
                No channels saved yet
              </h2>
              <p className="text-muted-foreground">
                Add channels from your Telegram account to start watching videos
              </p>
              <Link href="/settings">
                <Button className="mt-4" data-testid="button-add-channels">
                  Add Channels
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>

      <VideoPlayerModal
        video={selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </>
  );
}
