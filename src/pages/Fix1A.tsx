import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, RefreshCw, Wrench } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from '@/components/ui/use-toast';
import { fixBlockReason, formatCountdown, formatVnDateTime, type CheckStatus } from '@/lib/fix1a';
import { callFix, getFix1AState, logCheck, markFixFailed, runCheck, startFix } from '@/services/fix1a';

const TEST_PNR = "AAAAAA";
const API_BASE = "https://apilive.hanvietair.com";
const COOLDOWN_SECONDS = 300;

const errMsg = (e: unknown) => e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e);

export default function Fix1A() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const admin = !!user && profile?.role === 'admin';

  const [checkStatus, setCheckStatus] = useState<CheckStatus | null>(null);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [lastCheckAt, setLastCheckAt] = useState<string | null>(null);
  const [lastFixAt, setLastFixAt] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cooldownEnd, setCooldownEnd] = useState(0); // performance.now() based
  const [, setTick] = useState(0);
  const mounted = useRef(true);
  const autoStarted = useRef(false);
  const checkLock = useRef(false);
  const fixLock = useRef(false);

  const cooldown = Math.max(0, Math.ceil((cooldownEnd - performance.now()) / 1000));
  const setCooldown = (seconds: number) => setCooldownEnd(performance.now() + Math.max(0, seconds) * 1000);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [cooldown > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadState = useCallback(async () => {
    try {
      const s = await getFix1AState();
      if (!mounted.current) return;
      setLastCheckAt(prev => prev ?? s.last_check_at);
      setLastFixAt(s.last_fix_at);
      setCooldown(s.cooldown_remaining_seconds);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Không tải được trạng thái Fix', description: errMsg(e) });
    }
  }, []);

  const doCheck = useCallback(async () => {
    if (!user || checkLock.current) return;
    checkLock.current = true; setChecking(true);
    try {
      const result = await runCheck(API_BASE, TEST_PNR);
      if (!mounted.current) return;
      setCheckStatus(result.status); setCheckMessage(result.message);
      try {
        const createdAt = await logCheck(TEST_PNR, result, user.id);
        if (mounted.current) setLastCheckAt(createdAt);
      } catch (e) {
        toast({ variant: 'destructive', title: 'Không lưu được nhật ký kiểm tra', description: errMsg(e) });
      }
      if (result.status === 'error') toast({ variant: 'destructive', title: '1A VNA đang lỗi', description: result.message ?? 'Không rõ lỗi' });
    } finally {
      checkLock.current = false;
      if (mounted.current) setChecking(false);
    }
  }, [user]);

  useEffect(() => {
    if (!admin || autoStarted.current) return;
    autoStarted.current = true;
    void (async () => { await loadState(); await doCheck(); })();
  }, [admin, loadState, doCheck]);

  const blockReason = fixBlockReason({ lastCheck: checkStatus, cooldownSeconds: cooldown, checking, fixing });

  const doFix = async () => {
    setConfirmOpen(false);
    if (fixLock.current || fixBlockReason({ lastCheck: checkStatus, cooldownSeconds: cooldown, checking: checkLock.current, fixing: false })) return;
    fixLock.current = true; setFixing(true);
    try {
      let start;
      try { start = await startFix(); } catch (e) {
        toast({ variant: 'destructive', title: 'Không thể chạy Fix', description: errMsg(e) === 'forbidden' ? 'Bạn không có quyền chạy Fix' : errMsg(e) });
        return;
      }
      if (!start.allowed) {
        setCooldown(start.remainingSeconds);
        toast({ variant: 'destructive', title: `Vừa chạy Fix gần đây, thử lại sau ${formatCountdown(start.remainingSeconds)}` });
        return;
      }
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) {
        await markFixFailed(start.logId, null, 'no user').catch(() => undefined);
        toast({ variant: 'destructive', title: 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại' });
        return;
      }
      const result = await callFix(API_BASE, userId);
      if (result.kind === 'success') {
        toast({ title: 'Đã gửi lệnh Fix', description: 'Đã gửi lệnh Fix. 1A và API sẽ khởi động lại trong khoảng 60–90 giây, hãy bấm Check status sau ít phút' });
        try {
          const s = await getFix1AState();
          if (mounted.current) { setLastFixAt(s.last_fix_at); setCooldown(s.cooldown_remaining_seconds); }
        } catch {
          if (mounted.current) { setLastFixAt(new Date().toISOString()); setCooldown(COOLDOWN_SECONDS); }
        }
        return;
      }
      const title = result.kind === 'running' ? 'Fix đang chạy, vui lòng đợi' : result.kind === 'forbidden' ? 'Bạn không có quyền chạy Fix' : 'Chạy Fix thất bại';
      toast({ variant: 'destructive', title, description: result.kind === 'error' ? result.message : undefined });
      try { await markFixFailed(start.logId, result.httpStatus, result.message); } catch (e) {
        toast({ variant: 'destructive', title: 'Không cập nhật được nhật ký Fix', description: errMsg(e) });
      }
    } finally {
      fixLock.current = false;
      if (mounted.current) setFixing(false);
    }
  };

  if (loading) return null;
  if (!admin) return <Navigate to="/" replace />;

  const badge = checking
    ? <Badge variant="outline" className="gap-1 bg-muted text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Đang kiểm tra...</Badge>
    : checkStatus === 'ok' ? <Badge variant="outline" className="fix1a-ok">Hoạt động bình thường</Badge>
    : checkStatus === 'error' ? <Badge variant="outline" className="fix1a-error">Lỗi</Badge>
    : <Badge variant="outline" className="bg-muted text-muted-foreground">Chưa kiểm tra</Badge>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4 pt-24 md:p-8 md:pt-24">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate('/admin')} aria-label="Quay lại Admin"><ArrowLeft className="h-4 w-4" /></Button>
          <h1 className="text-2xl font-bold">Fix Bug 1A</h1>
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">Trạng thái 1A VNA</CardTitle>
            {badge}
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
              <dt className="text-muted-foreground">Lần gọi API gần nhất</dt>
              <dd className="font-medium">{formatVnDateTime(lastCheckAt) ?? 'Chưa có'}</dd>
              <dt className="text-muted-foreground">Lần chạy Fix gần nhất</dt>
              <dd className="font-medium">{formatVnDateTime(lastFixAt) ?? 'Chưa từng chạy'}</dd>
              <dt className="text-muted-foreground">Có thể chạy Fix sau</dt>
              <dd className="font-medium tabular-nums">{cooldown > 0 ? formatCountdown(cooldown) : 'Có thể chạy ngay'}</dd>
            </dl>
            {checkStatus === 'error' && checkMessage && !checking && <p className="text-sm text-destructive break-all">Chi tiết lỗi: {checkMessage}</p>}
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" disabled={checking} onClick={() => void doCheck()}>
                {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Check status
              </Button>
              <Button variant="destructive" disabled={!!blockReason} onClick={() => setConfirmOpen(true)}>
                {fixing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4" />}Fix
              </Button>
            </div>
            {blockReason && !checking && !fixing && <p className="text-xs text-muted-foreground">{blockReason}</p>}
          </CardContent>
        </Card>
      </div>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Chạy Fix 1A?</AlertDialogTitle>
            <AlertDialogDescription>Thao tác sẽ khởi động lại login1A và uvicorn. API ngừng hoạt động khoảng 1–2 phút. Bạn có chắc chắn không?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => void doFix()}>Đồng ý</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
