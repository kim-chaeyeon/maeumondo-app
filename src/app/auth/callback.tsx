import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { LoadingView } from '@/components/LoadingView';
import { completeWebLogin } from '@/lib/auth';
import { getMyFamily, readPendingCode, savePendingCode } from '@/lib/family';

export default function AuthCallback() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    completeWebLogin().then(async () => {
      const family = await getMyFamily();
      if (family?.status === 'connected') {
        await savePendingCode(null);
        return router.replace('/home');
      }
      router.replace(await readPendingCode() ? '/invite/nickname' : family?.status === 'pending' ? '/invite/waiting' : '/setup');
    }).catch(() => {
      setMessage('로그인을 완료하지 못했어요. 처음 화면에서 다시 시도해 주세요.');
    });
  }, []);
  return message ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>{message}</Text><Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={{ minHeight: 44, padding: 12 }}><Text>처음 화면으로 돌아가기</Text></Pressable></View> : <LoadingView fullScreen />;
}
