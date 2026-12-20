import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { ActionButton, InvitePage, inviteStyles } from '@/components/InviteUi';
import { getMyFamily, readOwnCode } from '@/lib/family';
import { copyInviteCode, prepareKakaoShare, shareInviteCode } from '@/lib/invite-sharing';
import { colors } from '@/theme/colors';
import { ContentSkeleton } from '@/components/ContentSkeleton';

export default function InviteSend() {
  const [code, setCode] = useState('');
  const [role, setRole] = useState<'parent' | 'child'>('child');
  const [message, setMessage] = useState('');
  const [shareReady, setShareReady] = useState(Platform.OS !== 'web');
  useEffect(() => { let live = true; void prepareKakaoShare().then(() => {
    if (live) setShareReady(true);
  }).catch(() => { if (live) setMessage('카카오톡 공유를 준비하지 못했어요. 초대 코드를 복사해 보내 주세요.'); });
  return () => { live = false; }; }, []);
  useEffect(() => { let live = true; Promise.all([readOwnCode(), getMyFamily()]).then(([saved, family]) => {
    if (!live) return;
    if (family?.status === 'connected') return router.replace('/home');
    if (family?.status !== 'pending') return router.replace('/setup');
    if (!saved) return router.replace('/invite/waiting');
    setCode(saved); setRole(family.role);
  }).catch(() => setMessage('초대장 정보를 불러오지 못했어요.')); return () => { live = false; }; }, []);

  if (!code && !message) return <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 54 }}><ContentSkeleton variant="invite" inset /></View>;
  return <InvitePage title="가족 초대하기" step="02 / 02" bottom={<>
    <ActionButton immediate label="카카오톡 초대장 보내기" yellow disabled={!code || !shareReady} onPress={async () => {
      try { await shareInviteCode(code); router.replace('/invite/waiting'); }
      catch { setMessage('공유하지 못했어요. 코드를 복사해서 보내 주세요.'); }
    }} />
    <ActionButton immediate label="초대 코드 복사하기" secondary disabled={!code} onPress={async () => {
      try { await copyInviteCode(code); setMessage('초대 코드를 복사했어요.'); }
      catch { setMessage('복사하지 못했어요. 다시 시도해 주세요.'); }
    }} />
  </>}>
    <Text style={[inviteStyles.title, styles.title]}>{'가족에게 초대장을\n보내주세요'}</Text>
    <Text style={inviteStyles.subtitle}>초대장을 보내면 가족이 수락한 뒤 연결돼요.</Text>
    <View style={styles.illustrationCard}>
      <Image source={role === 'child' ? require('../../../assets/figma/characters/sprout-child-note.png') : require('../../../assets/figma/characters/clover-parent-note.png')} resizeMode="contain" style={styles.illustration} />
      <Text style={styles.pill}>가족의 응답을 기다려요</Text>
    </View>
    <Text style={styles.note}>카카오톡을 사용하지 않는 가족에게는 초대 코드를 공유하세요.</Text>
    {message ? <Text accessibilityLiveRegion="polite" style={inviteStyles.error}>{message}</Text> : null}
  </InvitePage>;
}

const styles = StyleSheet.create({
  title: { marginTop: 22 },
  illustrationCard: { marginTop: 40, height: 252, borderRadius: 26, backgroundColor: '#FFE3D4', alignItems: 'center', justifyContent: 'center' },
  illustration: { width: 222, height: 218 },
  pill: { position: 'absolute', bottom: 15, paddingVertical: 5, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.selectionCard, color: colors.inviteText, fontSize: 12, fontWeight: '700' },
  note: { color: '#654B3F', fontSize: 13, lineHeight: 22, textAlign: 'center', marginTop: 24 },
});
