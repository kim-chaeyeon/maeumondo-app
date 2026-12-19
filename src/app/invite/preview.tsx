import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { ActionButton, InvitePage, inviteStyles } from '@/components/InviteUi';
import { KakaoLogin } from '@/components/KakaoLogin';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { client } from '@/lib/auth';
import { getMyFamily, previewInvite, readPendingCode, savePendingCode, type InvitePreview } from '@/lib/family';
import { colors } from '@/theme/colors';

export default function InvitePreviewScreen() {
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { let live = true; (async () => {
    try {
      const account = await client?.auth.getUser();
      const authenticated = !!account?.data.user && !account.error;
      if (authenticated) {
        const family = await getMyFamily();
        if (family?.status === 'connected') {
          await savePendingCode(null);
          if (live) router.replace('/home');
          return;
        }
      }
      const code = await readPendingCode();
      if (!code) return router.replace('/invite/code');
      const result = await previewInvite(code);
      if (!live) return;
      if (result.status !== 'valid') { setMessage(result.status === 'expired' ? '초대 코드가 만료됐어요.' : '사용할 수 없는 초대 코드예요.'); return; }
      setPreview(result); setSignedIn(authenticated);
    } catch { if (live) setMessage('초대장을 불러오지 못했어요. 다시 시도해 주세요.'); }
  })(); return () => { live = false; }; }, []);

  const inviter = preview?.inviter_role === 'parent' ? '부모님' : '자녀';
  if (!preview && !message) return <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 54 }}><ContentSkeleton variant="invite" inset /></View>;
  return <InvitePage title="가족 초대 받기" step="01 / 02" bottom={preview ? (
    signedIn ? <ActionButton label="애칭 설정하기" yellow onPress={() => router.push('/invite/nickname')} />
      : <><KakaoLogin afterLogin="/invite/nickname" label="카카오로 초대 수락하기" compact />
        <Text style={styles.loginHint}>카카오 계정으로 간편하게 연결할 수 있어요.</Text></>
  ) : <ActionButton label="코드 다시 입력하기" secondary onPress={() => router.replace('/invite/code')} />}>
    <View style={styles.pill}><Text style={styles.pillText}>마음온도 초대장</Text></View>
    <Text style={styles.title}>{preview ? `${inviter}님이\n초대장을 보냈어요!` : '초대장을 확인하지 못했어요.'}</Text>
    <Text style={styles.subtitle}>우리 가족만의 따뜻한 대화방이 기다리고 있어요.</Text>
    <Image source={preview?.inviter_role === 'parent' ? require('../../../assets/figma/characters/clover-parent-note.png') : require('../../../assets/figma/characters/sprout-child-note.png')} resizeMode="contain" style={styles.image} />
    <Text style={styles.note}>초대를 수락하면 상대를 부를 애칭을 정해요.</Text>
    {message ? <Text accessibilityLiveRegion="polite" style={inviteStyles.error}>{message}</Text> : null}
  </InvitePage>;
}
const styles = StyleSheet.create({
  pill: { alignSelf: 'center', backgroundColor: '#FFE3D4', borderRadius: 18, paddingVertical: 7, paddingHorizontal: 20, marginTop: 34 },
  pillText: { color: colors.inviteText, fontSize: 12, fontWeight: '700' },
  title: { color: colors.introText, fontSize: 27, lineHeight: 37, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  subtitle: { color: colors.stepText, fontSize: 15, lineHeight: 24, textAlign: 'center', marginTop: 14, paddingHorizontal: 18 },
  image: { width: 188, height: 185, alignSelf: 'center', marginTop: 28 },
  note: { color: '#654B3F', fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 20 },
  loginHint: { color: colors.stepText, fontSize: 13, textAlign: 'center', marginTop: 2 },
});
