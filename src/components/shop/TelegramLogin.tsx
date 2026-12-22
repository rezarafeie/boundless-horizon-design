import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { BOT_URL } from '@/lib/links';
import { shopApi, shopSession } from '@/services/shopApi';
import { useShopText } from './shopText';

/** Turns Persian and Arabic digits into the ones the server expects. */
const latinDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

export const TelegramLogin = ({ onLogin }: { onLogin: (session: string) => void }) => {
  const { t, error } = useShopText();
  const [telegram, setTelegram] = useState('');
  const [code, setCode] = useState('');

  const request = useMutation({ mutationFn: () => shopApi.requestLogin(latinDigits(telegram.trim())) });
  const verify = useMutation({
    mutationFn: () => shopApi.verifyLogin(request.data!.challenge, latinDigits(code.trim())),
    onSuccess: ({ session }) => {
      shopSession.set(session);
      onLogin(session);
    },
  });
  const failure = verify.error ?? request.error;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (request.data) verify.mutate();
    else request.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {!request.data ? (
        <div className="space-y-2">
          <Label htmlFor="shop-telegram">{t('آیدی تلگرام', 'Telegram username')}</Label>
          <Input
            id="shop-telegram"
            dir="ltr"
            placeholder="@username"
            autoComplete="off"
            required
            value={telegram}
            onChange={(event) => setTelegram(event.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            {t('ربات یک کد ورود برایتان می‌فرستد. اگر هنوز از ربات استفاده نکرده‌اید، اول ', 'The bot will send you a login code. If you have not used it yet, first ')}
            <a href={BOT_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand underline underline-offset-4">
              {t('ربات را باز کنید و استارت بزنید', 'open the bot and press Start')}
            </a>
            {t('. آیدی عددی تلگرام هم قابل قبول است.', '. Your numeric Telegram ID works too.')}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="shop-code">{t('کد ورود', 'Login code')}</Label>
          <div dir="ltr">
            <InputOTP
              id="shop-code"
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              value={code}
              onChange={setCode}
            >
              <InputOTPGroup className="gap-2">
                {[0, 1, 2, 3, 4, 5].map((index) => <InputOTPSlot key={index} index={index} />)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              'اگر این حساب در ربات باشد، کد ۶ رقمی همین حالا در تلگرام برایتان رسیده است.',
              'If this account uses the bot, a 6-digit code has just arrived in your Telegram.',
            )}
          </p>
        </div>
      )}
      {failure && <p role="alert" className="text-sm text-destructive">{error(failure)}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="lg" className="flex-1" disabled={request.isPending || verify.isPending}>
          {request.data ? t('ورود', 'Log in') : t('ارسال کد', 'Send code')}
        </Button>
        {request.data && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => {
              request.reset();
              verify.reset();
              setCode('');
            }}
          >
            {t('تغییر آیدی', 'Change username')}
          </Button>
        )}
      </div>
    </form>
  );
};
