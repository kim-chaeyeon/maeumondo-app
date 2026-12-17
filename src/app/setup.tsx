import { useEffect, useState } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { client } from '@/lib/auth';
import { createFamily, familyError, getMyFamily, saveOwnCode, savePendingCode } from '@/lib/family';
import { colors } from '@/theme/colors';

type Role = 'child' | 'parent';

export default function SetupScreen() {
  const [role, setRole] = useState<Role>('child');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client) { router.replace('/'); return; }
    let active = true;
    client.auth.getSession().then(({ data }) => {
      const id = data.session?.user.id;
      if (!active) return;
      if (!id) { router.replace('/'); return; }
      client!.from('profiles').upsert({ id }, { onConflict: 'id', ignoreDuplicates: true })
        .then(async ({ error }) => {
          if (error) { if (active) setMessage('프로필을 저장하지 못했어요. 다시 시도해 주세요.'); return; }
          try {
            const family = await getMyFamily();
            if (active && family?.status === 'connected') router.replace('/invite/connected');
            else if (active && family?.status === 'pending') router.replace('/invite/waiting');
          } catch { if (active) setMessage('가족 연결 상태를 확인하지 못했어요. 다시 시도해 주세요.'); }
        });
    });
    return () => { active = false; };
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>가족 초대하기</Text>
              <Text style={styles.step}>01 / 02</Text>
            </View>
            <View style={styles.progress}>
              <View style={styles.progressActive} />
              <View style={styles.progressInactive} />
            </View>

            <Text accessibilityRole="header" style={styles.title}>{'가족에서 어떤\n역할인가요?'}</Text>
            <Text style={styles.subtitle}>내 역할을 선택하고, 가족을 부를 애칭을 정해요.</Text>

            <View style={styles.roles}>
              <RoleCard value="child" selected={role === 'child'} onPress={() => setRole('child')} />
              <RoleCard value="parent" selected={role === 'parent'} onPress={() => setRole('parent')} />
            </View>

            <View style={styles.nicknameCard}>
              <Text style={styles.fieldLabel}>상대방에게 지어줄 애칭</Text>
              <TextInput
                accessibilityLabel="상대방에게 지어줄 애칭"
                autoCorrect={false}
                maxLength={20}
                onChangeText={setNickname}
                placeholder="우리집 대장님"
                placeholderTextColor={colors.secondaryText}
                returnKeyType="done"
                style={styles.input}
                value={nickname}
              />
              <Text style={styles.fieldHint}>서로 연결되면 애칭이 공개돼요.</Text>
            </View>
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
            <Pressable accessibilityRole="button" onPress={() => router.push('/invite/code')} style={styles.codeLink}>
              <Text style={styles.codeLinkText}>초대 코드를 받았나요? 코드 입력하기</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={async () => {
              if (!client) return;
              const { error } = await client.auth.signOut();
              if (error) return setMessage('로그아웃하지 못했어요. 다시 시도해 주세요.');
              await Promise.allSettled([saveOwnCode(null), savePendingCode(null)]);
              router.replace('/');
            }} style={styles.codeLink}>
              <Text style={styles.codeLinkText}>로그아웃하고 첫 화면으로</Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: colors.inviteText, fontSize: 13, fontWeight: '700', lineHeight: 20 },
  step: { color: colors.stepText, fontSize: 12, fontWeight: '700', lineHeight: 20 },
  progress: { flexDirection: 'row', gap: 8, marginTop: 10 },
  progressActive: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#DE4A38' },
  progressInactive: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E5D6C7' },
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
  fieldLabel: { color: colors.introText, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  input: {
    marginTop: 11, height: 48, borderRadius: 18, borderWidth: 1, borderColor: colors.primary,
    backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: colors.bodyText, fontSize: 15,
  },
  fieldHint: { marginTop: 13, color: colors.stepText, fontSize: 13, lineHeight: 20 },
  note: { marginTop: 16, color: '#654B3F', fontSize: 14, lineHeight: 22 },
  message: { marginTop: 10, color: colors.questionAccent, fontSize: 13 },
  spacer: { flexGrow: 1, minHeight: 24 },
  next: { height: 54, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: colors.introText, fontSize: 16, fontWeight: '700' },
  codeLink: { alignItems: 'center', paddingVertical: 12 },
  codeLinkText: { color: colors.inviteText, fontSize: 14, textDecorationLine: 'underline' },
});
