import { useCallback, useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { ActionButton, InvitePage, inviteStyles } from '@/components/InviteUi';
import { familyError, getMyFamily, readOwnCode, reissueInvite, type Family } from '@/lib/family';
import { copyInviteCode, prepareKakaoShare, shareInviteCode } from '@/lib/invite-sharing';
import { colors } from '@/theme/colors';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadingView } from '@/components/LoadingView';

export default function InviteWaiting() {
  const [family, setFamily] = useState<Family | null>(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [shareReady, setShareReady] = useState(Platform.OS !== 'web');
  useEffect(() => { let live = true; void prepareKakaoShare().then(() => {
    if (live) setShareReady(true);
  }).catch(() => { if (live) setMessage('카카오톡 공유를 준비하지 못했어요. 초대 코드를 복사해 보내 주세요.'); });
  return () => { live = false; }; }, []);
  useFocusEffect(useCallback(() => {
    let live = true;
    let checking = false;
    const check = async () => {
      if (checking) return;
      checking = true;
      try {
        const current = await getMyFamily();
        if (!live) return;
        if (current?.status === 'connected') return router.replace('/invite/connected');
        if (!current) return router.replace('/setup');
        setFamily(current);
        const nextCode = await readOwnCode();
        if (live) setCode(nextCode || '');
      } catch { if (live) setMessage('연결 상태를 확인하지 못했어요.'); }
      finally { checking = false; }
    };
    void check();
    const timer = setInterval(check, 5000);
    return () => { live = false; clearInterval(timer); };
  }, []));

  async function renew() {
    setBusy(true); setMessage('');
    try { const invite = await reissueInvite(); setCode(invite.code); setMessage('새 초대 코드를 만들었어요. 이전 코드는 사용할 수 없어요.'); }
    catch (error) { setMessage(familyError(error)); }
    finally { setBusy(false); }
  }

  if (busy) return <LoadingView fullScreen />;
  if (!family && !message) return <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 54 }}><ContentSkeleton variant="invite" inset /></View>;
  return <InvitePage title="가족 초대" bottom={<>
    <ActionButton immediate label={code ? '초대장 다시 공유하기' : '새 초대 코드 만들기'} disabled={busy || !family || (!!code && !shareReady)} onPress={() => code
      ? void shareInviteCode(code).catch(() => setMessage('공유하지 못했어요. 다시 시도해 주세요.'))
      : void renew()} />
    {code ? <ActionButton immediate label="초대 코드 복사하기" secondary onPress={() => void copyInviteCode(code).then(() => setMessage('초대 코드를 복사했어요.')).catch(() => setMessage('복사하지 못했어요.'))} /> : null}
  </>}>
    <View style={styles.hero}>
      <Text style={styles.pill}>연결 대기</Text>
      <Text style={styles.title}>{'가족의 응답을\n기다리고 있어요'}</Text>
      <Text style={inviteStyles.note}>가족이 초대를 수락하면 연결돼요. 응답 전까지 초대장을 다시 공유할 수 있어요.</Text>
      <Image source={family?.role === 'parent' ? require('../../../assets/figma/characters/clover-parent-note.png') : require('../../../assets/figma/characters/sprout-child-note.png')} resizeMode="contain" style={styles.image} />
    </View>
    <View style={[inviteStyles.card, styles.status]}>
      <View style={styles.statusRow}>
        <Image source={family?.role === 'parent' ? require('../../../assets/figma/characters/sprout-child.png') : require('../../../assets/figma/characters/clover-parent.png')} resizeMode="contain" style={styles.statusIcon} />
        <Text style={styles.statusLabel}>{family?.role === 'parent' ? '자녀와 연결' : '부모님과 연결'}</Text>
        <Text style={styles.statusBadge}>수락 대기</Text>
      </View>
      <Text style={inviteStyles.hint}>초대장을 이미 보냈다면 답변을 기다려 주세요.</Text>
    </View>
    {message ? <Text accessibilityLiveRegion="polite" style={inviteStyles.error}>{message}</Text> : null}
  </InvitePage>;
}
const styles = StyleSheet.create({
  hero: { marginTop: 10, backgroundColor: colors.waitingBackground, borderRadius: 22, padding: 18 },
  pill: { alignSelf: 'flex-start', backgroundColor: colors.selectionCard, color: colors.inviteText, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, fontWeight: '700' },
  title: { color: colors.introText, fontSize: 26, lineHeight: 35, fontWeight: '700', marginVertical: 12 },
  image: { width: 165, height: 165, alignSelf: 'center', marginTop: 6 },
  status: { marginTop: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusIcon: { width: 32, height: 32 },
  statusLabel: { flex: 1, color: colors.introText, fontSize: 15, fontWeight: '700' },
  statusBadge: { color: colors.inviteText, backgroundColor: '#FCE5DA', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, fontWeight: '700' },
});
