import { useCallback, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeView, SoloHomeView } from '@/components/HomeUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { client } from '@/lib/auth';
import { getMyFamily, type Family } from '@/lib/family';
import { getTodayQuestion, type TodayQuestion } from '@/lib/questions';
import { getHomeSummary, type HomeSummary } from '@/lib/home-data';
import { getUnreadNotificationCount } from '@/lib/notifications';
import { colors } from '@/theme/colors';

let lastHomeMode: 'home' | 'solo-home' = 'home';
try { if (Platform.OS==='web' && window.localStorage.getItem('maeumondo-home-layout')==='solo-home') lastHomeMode='solo-home'; } catch { /* Storage can be unavailable. */ }
function rememberHomeMode(mode: 'home' | 'solo-home') {
  lastHomeMode=mode;
  try { if(Platform.OS==='web') window.localStorage.setItem('maeumondo-home-layout',mode); } catch { /* Layout hint only, never required for access. */ }
}

export default function HomeScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [summary, setSummary] = useState<HomeSummary>({ streak: 0, recentActivities: [] });
  const [unreadCount, setUnreadCount] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!family) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading || AppState.currentState === 'background') return;
      loading = true;
      try { const count = await getUnreadNotificationCount(family.family_id); if (active) setUnreadCount(count); } catch { /* Keep the last successful badge on temporary network failure. */ } finally { loading = false; }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 15000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { active = false; clearInterval(timer); subscription.remove(); };
  }, [family?.family_id]));
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    setError('');
    (async () => {
      try {
        const { data, error: authError } = await client?.auth.getUser() ?? { data: null, error: null };
        if (!active) return;
        if (authError?.name === 'AuthSessionMissingError' || authError?.status === 401 || authError?.code === 'session_not_found') return router.replace('/');
        if (authError) throw authError;
        if (!data?.user) return router.replace('/');
        const result = await getMyFamily(true);
        if (!active) return;
        if (result?.status === 'closed') { rememberHomeMode('solo-home'); setFamily(result); setQuestion(null); return; }
        if (result?.status !== 'connected') return router.replace(result?.status === 'pending' ? '/invite/waiting' : '/setup');
        rememberHomeMode('home');
        const [today, homeSummary] = await Promise.all([
          getTodayQuestion(),
          getHomeSummary(result.family_id, result.nickname_for_partner || '가족'),
        ]);
        if (!active) return;
        setFamily(result);
        setQuestion(today);
        setSummary(homeSummary);
      } catch { if (active) setError('가족 정보를 불러오지 못했어요. 다시 시도해 주세요.'); }
    })();
    return () => { active = false; };
  }, [retry]));

  return <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
    {!!error && family && <View accessibilityRole="alert" style={{ padding: 10 }}><Text style={styles.loading}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry(value => value + 1)}><Text style={styles.retry}>다시 시도하기</Text></Pressable></View>}
    {family?.status === 'closed' ? <SoloHomeView family={family} /> : family && question ? <HomeView family={family} question={question} summary={summary} unreadCount={unreadCount} /> : error ? <View style={styles.error}><Text style={styles.loading}>{error}</Text><Pressable onPress={() => setRetry(value => value + 1)}><Text style={styles.retry}>다시 시도하기</Text></Pressable></View> : <ContentSkeleton variant={lastHomeMode} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  loading: { color: colors.bodyText, textAlign: 'center' },
  retry: { color: colors.questionAccent, fontWeight: '700' },
});
