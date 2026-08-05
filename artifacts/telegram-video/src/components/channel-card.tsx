import { SavedChannel } from '@workspace/api-client-react/src/generated/api.schemas';
import { Hash, Users } from 'lucide-react';
import { Link } from 'wouter';

interface ChannelCardProps {
  channel: SavedChannel;
}

export function ChannelCard({ channel }: ChannelCardProps) {
  return (
    <Link
      href={`/channels/${channel.id}`}
      className="flex-shrink-0 w-64 group cursor-pointer"
      data-testid={`channel-card-${channel.id}`}
    >
      <div className="relative overflow-hidden rounded-lg bg-card border border-card-border p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:border-primary/50">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            {channel.type === 'channel' ? (
              <Hash className="w-6 h-6 text-primary" />
            ) : (
              <Users className="w-6 h-6 text-primary" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
              {channel.title}
            </h3>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              {channel.username ? `@${channel.username}` : channel.type}
            </p>
            {channel.hasTopics && channel.selectedTopics && channel.selectedTopics.length > 0 && (
              <p className="text-xs text-accent mt-1">
                {channel.selectedTopics.length} topic{channel.selectedTopics.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
