import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { completeWebLogin } from '@/lib/auth';
import { readPendingCode } from '@/lib/family';

export default function AuthCallback() {
  const [message, setMessage] = useState('로그인 확인 중…');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    completeWebLogin().then(async () => router.replace(await readPendingCode() ? '/invite/nickname' : '/setup')).catch(() => {
      setMessage('로그인을 완료하지 못했어요. 처음 화면에서 다시 시도해 주세요.');
    });
  }, []);
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>{message}</Text></View>;
}
