import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { client } from '@/lib/auth';
import { createFamily, familyError, getMyFamily } from '@/lib/family';
import { colors } from '@/theme/colors';
import { InviteStepHeader } from '@/components/InviteUi';
import { NicknameField } from '@/components/NicknameField';
import { OnboardingSkeleton } from '@/components/OnboardingSkeleton';

type Role = 'child' | 'parent';

export default function SetupScreen() {
  const [role, setRole] = useState<Role>('child');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [retry, setRetry] = useState(0);

  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let active = true;
    setChecking(true); setMessage('');
    void (async () => {
      try {
        if (!client) { if (active) router.replace('/'); return; }
        const { data, error: authError } = await client.auth.getUser();
        if (!active) return;
        if (authError || !data.user) { router.replace('/'); return; }
        const { error } = await client.from('profiles').upsert({ id: data.user.id }, { onConflict: 'id', ignoreDuplicates: true });
        if (!active) return;
        if (error) throw error;
        const family = await getMyFamily();
        if (!active) return;
        if (family?.status === 'connected' || family?.status === 'closed') return router.replace('/home');
        if (family?.status === 'pending') return router.replace('/invite/waiting');
        setAllowed(true); setChecking(false);
      } catch { if (active) { setMessage('가족 연결 상태를 확인하지 못했어요. 다시 시도해 주세요.'); setChecking(false); } }
    })();
    return () => { active = false; };
  }, [retry]);

  if (checking) return <OnboardingSkeleton variant="setup" />;
  if (!allowed) return <SafeAreaView style={styles.screen}><View style={styles.content}><Text accessibilityRole="alert" style={styles.message}>{message}</Text><Pressable accessibilityRole="button" style={styles.next} onPress={() => setRetry(value => value + 1)}><Text style={styles.nextText}>다시 시도하기</Text></Pressable></View></SafeAreaView>;
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <InviteStepHeader title="가족 초대하기" step="01 / 02" />

            <Text accessibilityRole="header" style={styles.title}>{'가족에서 어떤\n역할인가요?'}</Text>
            <Text style={styles.subtitle}>내 역할을 선택하고, 가족을 부를 애칭을 정해요.</Text>

            <View style={styles.roles}>
              <RoleCard value="child" selected={role === 'child'} onPress={() => setRole('child')} />
              <RoleCard value="parent" selected={role === 'parent'} onPress={() => setRole('parent')} />
            </View>

            <NicknameField variant="setup" style={styles.nicknameCard} value={nickname} onChangeText={setNickname} placeholder="우리집 대장님" />
            <Text style={styles.note}>연결 후에도 언제든 애칭을 바꿀 수 있어요.</Text>
            {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}

            <View style={styles.spacer} />
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={async () => {
                if (!nickname.trim()) return setMessage('애칭을 입력해 주세요.');
                setBusy(true); setMessage('');
                try { await createFamily(role, nickname); router.replace('/invite/send'); }
                catch (error) { setMessage(familyError(error)); }
                finally { setBusy(false); }
              }}
              style={styles.next}>
              <Text style={styles.nextText}>{busy ? '초대장 만드는 중…' : '초대장 만들기'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RoleCard({ value, selected, onPress }: { value: Role; selected: boolean; onPress: () => void }) {
  const child = value === 'child';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.role, selected && styles.roleSelected]}>
      <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
        <Image
          source={child
            ? require('../../assets/figma/characters/sprout-child.png')
            : require('../../assets/figma/characters/clover-parent.png')}
          resizeMode="contain"
          style={child ? styles.childImage : styles.parentImage}
        />
      </View>
      <View style={[styles.check, selected && styles.checkSelected]}>
        {selected ? <Text style={styles.checkText}>✓</Text> : null}
      </View>
      <Text style={styles.roleLabel}>{child ? '자녀예요' : '부모예요'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  content: {
    width: '100%', maxWidth: 420, alignSelf: 'center', flexGrow: 1,
    paddingHorizontal: 24, paddingTop: Platform.OS === 'web' ? 56 : 12,
    paddingBottom: Platform.OS === 'web' ? 39 : 5,
  },
  title: {
    marginTop: 22, color: colors.introText, fontSize: 32,
    lineHeight: 42, fontWeight: '700', letterSpacing: -0.8,
  },
  subtitle: { marginTop: 12, color: colors.stepText, fontSize: 14, lineHeight: 22 },
  roles: { flexDirection: 'row', gap: 8, marginTop: 28 },
  role: {
    flex: 1, height: 110, borderRadius: 16, borderWidth: 1,
    borderColor: '#E8D6C7', backgroundColor: colors.selectionCard,
    paddingHorizontal: 13, paddingTop: 12,
  },
  roleSelected: { borderWidth: 2, borderColor: '#DB4029', backgroundColor: '#FFE3D4', paddingHorizontal: 12, paddingTop: 11 },
  iconCircle: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#F5E8DC',
    alignItems: 'center', justifyContent: 'center',
  },
  iconCircleSelected: { backgroundColor: colors.selectionCard },
  childImage: { width: 41, height: 51 },
  parentImage: { width: 46, height: 46 },
  check: {
    position: 'absolute', right: 14, top: 16, width: 24, height: 24,
    borderRadius: 12, borderWidth: 1, borderColor: '#BFA696',
    alignItems: 'center', justifyContent: 'center',
  },
  checkSelected: { backgroundColor: colors.primary, borderWidth: 0 },
  checkText: { color: colors.titleText, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  roleLabel: { marginTop: 8, color: colors.introText, fontSize: 18, lineHeight: 26, fontWeight: '700' },
  nicknameCard: {
    marginTop: 24, borderRadius: 18, borderWidth: 1, borderColor: '#E7CDBF',
    backgroundColor: colors.selectionCard, paddingHorizontal: 15, paddingTop: 13, paddingBottom: 14,
  },
  note: { marginTop: 16, color: '#654B3F', fontSize: 14, lineHeight: 22 },
  message: { marginTop: 10, color: colors.questionAccent, fontSize: 13 },
  spacer: { flexGrow: 1, minHeight: 24 },
  next: { height: 54, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: colors.introText, fontSize: 16, fontWeight: '700' },
});
