import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ActionButton, InvitePage, inviteStyles } from '@/components/InviteUi';
import { acceptInvite, familyError, getMyFamily, previewInvite, readPendingCode, savePendingCode, type Role } from '@/lib/family';
import { client } from '@/lib/auth';
import { colors } from '@/theme/colors';

export default function InviteNicknameScreen() {
  const [code, setCode] = useState('');
  const [partnerRole, setPartnerRole] = useState<Role>('child');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [accountConflict, setAccountConflict] = useState(false);
  useEffect(() => { let live = true; (async () => {
    const family = await getMyFamily().catch(() => null);
    if (family?.status === 'connected') {
      await savePendingCode(null);
      if (live) router.replace('/invite/connected');
      return;
    }
    const pending = await readPendingCode();
    if (!pending) return router.replace('/invite/code');
    try {
      const result = await previewInvite(pending);
      if (!live) return;
      if (result.status !== 'valid') return router.replace('/invite/code');
      setCode(pending); setPartnerRole(result.inviter_role || 'child');
    } catch { if (live) setMessage('초대장을 확인하지 못했어요.'); }
  })(); return () => { live = false; }; }, []);

  async function connect() {
    if (!nickname.trim()) return setMessage('애칭을 입력해 주세요.');
    setBusy(true); setMessage('');
    try {
      const account = await client?.auth.getUser();
      if (!account?.data.user || account.error) {
        setMessage('로그인이 만료됐어요. 카카오로 다시 로그인해 주세요.');
        return setAccountConflict(true);
      }
      const family = await getMyFamily();
      if (family) {
        setMessage('이 카카오 계정은 이미 가족 초대장을 만들었어요. 초대받은 분의 다른 카카오 계정으로 로그인해 주세요.');
        return setAccountConflict(true);
      }
      const current = await previewInvite(code);
      if (current.status !== 'valid') {
        setMessage('이 초대 코드는 더 이상 사용할 수 없어요. 새 초대 코드를 받아 주세요.');
        return;
      }
      await acceptInvite(code, nickname); router.replace('/invite/connected');
    }
    catch (error) { setMessage(familyError(error)); }
    finally { setBusy(false); }
  }

  return <InvitePage title="가족 초대 받기" step="02 / 02" bottom={<>
    <ActionButton label={busy ? '연결 중…' : '가족과 연결하기'} disabled={busy || !code} onPress={() => void connect()} />
    {accountConflict ? <ActionButton label="다른 카카오 계정으로 로그인" secondary onPress={() => {
      void client?.auth.signOut({ scope: 'local' }).then(() => router.replace('/invite/preview'));
    }} /> : null}
  </>}>
    <Text style={[inviteStyles.title, styles.title]}>{'상대방을 어떻게\n부르고 싶나요?'}</Text>
    <View style={styles.characterWrap}>
      <View style={styles.circle} />
      <Image source={partnerRole === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={styles.character} />
    </View>
    <View style={[inviteStyles.card, styles.card]}>
      <Text style={inviteStyles.label}>상대방에게 지어줄 애칭</Text>
      <TextInput accessibilityLabel="상대방에게 지어줄 애칭" autoCorrect={false} maxLength={20} placeholder="우리집 보물" placeholderTextColor={colors.secondaryText} onChangeText={setNickname} value={nickname} style={inviteStyles.input} />
      <Text style={inviteStyles.hint}>서로 연결되면 애칭이 공개돼요.</Text>
    </View>
    <Text style={[inviteStyles.note, styles.note]}>애칭은 연결 후에도 언제든 바꿀 수 있어요.</Text>
    {message ? <Text accessibilityLiveRegion="polite" style={inviteStyles.error}>{message}</Text> : null}
  </InvitePage>;
}
const styles = StyleSheet.create({
  title: { marginTop: 22 },
  characterWrap: { alignSelf: 'center', width: 170, height: 190, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  circle: { width: 150, height: 150, backgroundColor: '#FFE3D4', borderRadius: 75, position: 'absolute' },
  character: { width: 156, height: 178 },
  card: { marginTop: 18 }, note: { marginTop: 17 },
});
