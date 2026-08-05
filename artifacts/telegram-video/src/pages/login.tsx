import { useState } from 'react';
import { useLocation } from 'wouter';
import { useSendCode, useVerifyCode, useVerify2fa, useGetAuthStatus } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Video, ArrowRight, Check } from 'lucide-react';

type Step = 'phone' | 'code' | '2fa';

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: authStatus } = useGetAuthStatus();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [phoneCodeHash, setPhoneCodeHash] = useState('');

  const sendCode = useSendCode();
  const verifyCode = useVerifyCode();
  const verify2fa = useVerify2fa();

  // Redirect if already connected
  if (authStatus?.connected) {
    setLocation('/');
    return null;
  }

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    sendCode.mutate(
      { data: { phone } },
      {
        onSuccess: (result) => {
          setPhoneCodeHash(result.phoneCodeHash);
          setStep('code');
          toast({
            title: 'Code sent',
            description: 'Check Telegram for your verification code',
          });
        },
        onError: () => {
          toast({
            title: 'Failed to send code',
            description: 'Please check your phone number and try again',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode.mutate(
      { data: { code, phoneCodeHash } },
      {
        onSuccess: (result) => {
          if (result.needs2fa) {
            setStep('2fa');
          } else if (result.connected) {
            toast({
              title: 'Connected',
              description: 'Successfully connected to Telegram',
            });
            setLocation('/');
          }
        },
        onError: () => {
          toast({
            title: 'Invalid code',
            description: 'Please check your code and try again',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const handleVerify2fa = (e: React.FormEvent) => {
    e.preventDefault();
    verify2fa.mutate(
      { data: { password } },
      {
        onSuccess: () => {
          toast({
            title: 'Connected',
            description: 'Successfully connected to Telegram',
          });
          setLocation('/');
        },
        onError: () => {
          toast({
            title: 'Invalid password',
            description: 'Please check your 2FA password and try again',
            variant: 'destructive',
          });
        },
      }
    );
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-primary mx-auto flex items-center justify-center">
            <Video className="w-9 h-9 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold font-serif text-foreground">
            Connect to Telegram
          </h1>
          <p className="text-muted-foreground">
            Sign in with your Telegram account to access your videos
          </p>
        </div>

        <div className="flex justify-center gap-2 mb-8">
          <div className={`flex items-center gap-2 ${step === 'phone' ? 'text-primary' : step === 'code' || step === '2fa' ? 'text-foreground' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-sm ${step === 'phone' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {step !== 'phone' ? <Check className="w-4 h-4" /> : '1'}
            </div>
            <span className="text-sm font-medium hidden sm:inline">Phone</span>
          </div>
          <ArrowRight className="w-4 h-4 mt-2 text-muted-foreground" />
          <div className={`flex items-center gap-2 ${step === 'code' ? 'text-primary' : step === '2fa' ? 'text-foreground' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-sm ${step === 'code' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {step === '2fa' ? <Check className="w-4 h-4" /> : '2'}
            </div>
            <span className="text-sm font-medium hidden sm:inline">Code</span>
          </div>
          <ArrowRight className="w-4 h-4 mt-2 text-muted-foreground" />
          <div className={`flex items-center gap-2 ${step === '2fa' ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-sm ${step === '2fa' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              3
            </div>
            <span className="text-sm font-medium hidden sm:inline">2FA</span>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6 shadow-lg">
          {step === 'phone' && (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  autoFocus
                  className="font-mono"
                  data-testid="input-phone"
                />
                <p className="text-xs text-muted-foreground">
                  Include country code (e.g., +1 for US)
                </p>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={sendCode.isPending || !phone}
                data-testid="button-send-code"
              >
                {sendCode.isPending ? 'Sending...' : 'Send Code'}
              </Button>
            </form>
          )}

          {step === 'code' && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">Verification Code</Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="12345"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  autoFocus
                  className="font-mono text-center text-xl tracking-widest"
                  data-testid="input-code"
                />
                <p className="text-xs text-muted-foreground">
                  Enter the code sent to your Telegram app
                </p>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={verifyCode.isPending || !code}
                data-testid="button-verify-code"
              >
                {verifyCode.isPending ? 'Verifying...' : 'Verify Code'}
              </Button>
            </form>
          )}

          {step === '2fa' && (
            <form onSubmit={handleVerify2fa} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Two-Factor Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your 2FA password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoFocus
                  data-testid="input-2fa"
                />
                <p className="text-xs text-muted-foreground">
                  Your Telegram account has 2FA enabled
                </p>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={verify2fa.isPending || !password}
                data-testid="button-verify-2fa"
              >
                {verify2fa.isPending ? 'Verifying...' : 'Verify Password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
