import { useState } from 'react';
import {
  useListDialogs,
  useGetSavedChannels,
  useAddSavedChannel,
  useRemoveSavedChannel,
  useGetChannelTopics,
  useUpdateSavedTopics,
  getGetSavedChannelsQueryKey,
  getGetChannelTopicsQueryKey,
} from '@workspace/api-client-react';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Hash, Users, ChevronDown, ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expandedChannels, setExpandedChannels] = useState<Set<string>>(new Set());

  const { data: dialogs, isLoading: loadingDialogs } = useListDialogs();
  const { data: savedChannels } = useGetSavedChannels();
  const addChannel = useAddSavedChannel();
  const removeChannel = useRemoveSavedChannel();
  const updateTopics = useUpdateSavedTopics();

  const savedChannelIds = new Set(savedChannels?.map((c) => c.id) || []);

  const toggleChannel = (channelId: string) => {
    setExpandedChannels((prev) => {
      const next = new Set(prev);
      if (next.has(channelId)) {
        next.delete(channelId);
      } else {
        next.add(channelId);
      }
      return next;
    });
  };

  const handleToggleChannel = (dialog: any, isCurrentlySaved: boolean) => {
    if (isCurrentlySaved) {
      removeChannel.mutate(
        { channelId: dialog.id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetSavedChannelsQueryKey() });
            toast({
              title: 'Channel removed',
              description: `${dialog.title} has been removed`,
            });
          },
        }
      );
    } else {
      addChannel.mutate(
        {
          data: {
            channelId: dialog.id,
            title: dialog.title,
            type: dialog.type,
            username: dialog.username,
            hasTopics: dialog.hasTopics,
          },
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetSavedChannelsQueryKey() });
            toast({
              title: 'Channel added',
              description: `${dialog.title} has been added`,
            });
          },
        }
      );
    }
  };

  return (
    <>
      <Navbar />
      
      <main className="min-h-[calc(100vh-4rem)] bg-background">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold font-serif text-foreground mb-2">
              Channel Settings
            </h1>
            <p className="text-muted-foreground">
              Select which channels and topics to include in your video library
            </p>
          </div>

          {loadingDialogs ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : dialogs && dialogs.length > 0 ? (
            <div className="space-y-2">
              {dialogs.map((dialog) => {
                const isSaved = savedChannelIds.has(dialog.id);
                const savedChannel = savedChannels?.find((c) => c.id === dialog.id);
                const isExpanded = expandedChannels.has(dialog.id);

                return (
                  <div key={dialog.id} className="border border-card-border rounded-lg bg-card">
                    <div className="flex items-center gap-4 p-4">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                        {dialog.type === 'channel' ? (
                          <Hash className="w-5 h-5 text-muted-foreground" />
                        ) : (
                          <Users className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">
                          {dialog.title}
                        </h3>
                        <p className="text-sm text-muted-foreground font-mono">
                          {dialog.username ? `@${dialog.username}` : dialog.type}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {dialog.hasTopics && isSaved && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleChannel(dialog.id)}
                            data-testid={`button-toggle-topics-${dialog.id}`}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </Button>
                        )}

                        <Switch
                          checked={isSaved}
                          onCheckedChange={() => handleToggleChannel(dialog, isSaved)}
                          disabled={addChannel.isPending || removeChannel.isPending}
                          data-testid={`switch-channel-${dialog.id}`}
                        />
                      </div>
                    </div>

                    {dialog.hasTopics && isSaved && isExpanded && (
                      <TopicsSection
                        channelId={dialog.id}
                        selectedTopics={savedChannel?.selectedTopics || []}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground">No channels found in your Telegram account</p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function TopicsSection({ channelId, selectedTopics }: { channelId: string; selectedTopics: number[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: topics, isLoading } = useGetChannelTopics(channelId);
  const updateTopics = useUpdateSavedTopics();
  const [localSelection, setLocalSelection] = useState<Set<number>>(new Set(selectedTopics));

  const handleToggleTopic = (topicId: number, checked: boolean) => {
    const newSelection = new Set(localSelection);
    if (checked) {
      newSelection.add(topicId);
    } else {
      newSelection.delete(topicId);
    }
    setLocalSelection(newSelection);

    updateTopics.mutate(
      {
        channelId,
        data: { topicIds: Array.from(newSelection) },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetChannelTopicsQueryKey(channelId) });
        },
        onError: () => {
          setLocalSelection(new Set(selectedTopics));
          toast({
            title: 'Update failed',
            description: 'Could not update topic selection',
            variant: 'destructive',
          });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="border-t border-card-border px-4 py-3 bg-muted/30">
        <p className="text-sm text-muted-foreground">Loading topics...</p>
      </div>
    );
  }

  if (!topics || topics.length === 0) {
    return (
      <div className="border-t border-card-border px-4 py-3 bg-muted/30">
        <p className="text-sm text-muted-foreground">No topics available</p>
      </div>
    );
  }

  return (
    <div className="border-t border-card-border px-4 py-3 bg-muted/30">
      <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
        Select Topics
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {topics.map((topic) => (
          <label
            key={topic.id}
            className="flex items-center gap-2 p-2 rounded hover:bg-muted/50 cursor-pointer"
            data-testid={`topic-${channelId}-${topic.id}`}
          >
            <Checkbox
              checked={localSelection.has(topic.id)}
              onCheckedChange={(checked) => handleToggleTopic(topic.id, checked === true)}
            />
            <span className="text-sm text-foreground">{topic.title}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
