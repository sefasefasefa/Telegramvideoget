import { Link, useLocation } from 'wouter';
import { Home, Settings, LogOut, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTelegramLogout, getGetAuthStatusQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export function Navbar() {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const logout = useTelegramLogout();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAuthStatusQueryKey() });
        setLocation('/login');
        toast({
          title: 'Logged out',
          description: 'Successfully disconnected from Telegram',
        });
      },
      onError: () => {
        toast({
          title: 'Logout failed',
          description: 'Could not disconnect from Telegram',
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-[1920px] mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Video className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-serif text-xl font-bold text-foreground group-hover:text-primary transition-colors">
              TeleStream
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              href="/"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                location === '/'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
              data-testid="nav-home"
            >
              <Home className="w-4 h-4 inline-block mr-2" />
              Dashboard
            </Link>
            <Link
              href="/settings"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                location === '/settings'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
              data-testid="nav-settings"
            >
              <Settings className="w-4 h-4 inline-block mr-2" />
              Settings
            </Link>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          disabled={logout.isPending}
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4 mr-2" />
          {logout.isPending ? 'Logging out...' : 'Logout'}
        </Button>
      </div>
    </nav>
  );
}
