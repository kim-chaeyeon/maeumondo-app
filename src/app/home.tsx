import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeView } from '@/components/HomeUi';
import { LoadingView } from '@/components/LoadingView';
import { client } from '@/lib/auth';
import { getMyFamily, type Family } from '@/lib/family';
import { colors } from '@/theme/colors';

export default function HomeScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error: authError } = await client?.auth.getUser() ?? { data: null, error: null };
        if (authError || !data?.user) return router.replace('/');
        const result = await getMyFamily();
        if (!active) return;
        if (result?.status !== 'connected') return router.replace(result?.status === 'pending' ? '/invite/waiting' : '/setup');
        setFamily(result);
      } catch { if (active) setError('가족 정보를 불러오지 못했어요. 다시 시도해 주세요.'); }
    })();
    return () => { active = false; };
  }, []);

  return <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
    {family ? <HomeView family={family} /> : error ? <Text style={styles.loading}>{error}</Text> : <LoadingView />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { color: colors.bodyText, textAlign: 'center', marginTop: 120 },
});
