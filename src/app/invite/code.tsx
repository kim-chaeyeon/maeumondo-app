import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { router } from 'expo-router';
import { ActionButton, InvitePage, inviteStyles } from '@/components/InviteUi';
import { LoadingView } from '@/components/LoadingView';
import { normalizeCode, previewInvite, savePendingCode } from '@/lib/family';
import { colors } from '@/theme/colors';

export default function InviteCodeScreen() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { void savePendingCode(null); }, []);

  async function check() {
    if (code.length !== 12) return setError('초대 코드는 12자리예요. 다시 확인해 주세요.');
    setBusy(true); setError('');
    try {
      const preview = await previewInvite(code);
      if (preview.status === 'expired') setError('코드가 만료됐어요. 가족에게 새 코드를 요청해 주세요.');
      else if (preview.status === 'used') setError('이미 사용한 코드예요.');
      else if (preview.status !== 'valid') setError('코드가 올바른지 확인해 주세요.');
      else { await savePendingCode(code); router.push('/invite/preview'); }
    } catch { setError('초대장을 확인하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }

  if (busy) return <LoadingView fullScreen />;
  return <InvitePage title="가족 초대 받기" bottom={<ActionButton label={error ? '코드 다시 확인하기' : '초대장 확인하기'} disabled={code.length !== 12} onPress={() => void check()} />}>
    <Text style={[inviteStyles.title, styles.title]}>{'가족의 초대 코드를\n입력해 주세요'}</Text>
    <Text style={inviteStyles.subtitle}>초대 코드를 붙여넣어 빠르게 참여할 수 있어요.</Text>
    <View style={[inviteStyles.card, styles.card]}>
      <Text style={styles.label}>초대 코드</Text>
      <TextInput accessibilityLabel="초대 코드" autoCapitalize="characters" autoCorrect={false} maxLength={12}
        onChangeText={value => { setCode(normalizeCode(value)); setError(''); }}
        placeholder="예: 59FE6A169430" placeholderTextColor={colors.secondaryText}
        style={[inviteStyles.input, styles.input, error ? styles.inputError : null]} value={code} />
      {error ? <Text accessibilityLiveRegion="polite" style={inviteStyles.error}>{error}</Text> : null}
    </View>
  </InvitePage>;
}
const styles = StyleSheet.create({
  title: { marginTop: 32 }, card: { marginTop: 54, paddingBottom: 28 },
  label: { color: colors.titleText, fontSize: 14, fontWeight: '700' },
  input: { backgroundColor: colors.background, borderColor: '#E8D1C3', height: 53, borderRadius: 13 },
  inputError: { borderColor: colors.primary },
});
