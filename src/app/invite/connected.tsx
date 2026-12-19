import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/InviteUi';
import { getMyFamily, saveOwnCode, type Family } from '@/lib/family';
import { colors } from '@/theme/colors';
import { ContentSkeleton } from '@/components/ContentSkeleton';

export default function FamilyConnected() {
  const [family, setFamily] = useState<Family | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { let live = true; getMyFamily().then(async result => {
    if (!live) return;
    if (result?.status === 'pending') return router.replace('/invite/waiting');
    if (result?.status !== 'connected') return router.replace('/setup');
    setFamily(result); await saveOwnCode(null);
  }).catch(() => { if (live) setMessage('가족 정보를 불러오지 못했어요.'); });
    return () => { live = false; }; }, []);

  const childNickname = family?.role === 'child' ? family.nickname_for_partner : family?.partner_nickname_for_me;
  const parentNickname = family?.role === 'parent' ? family.nickname_for_partner : family?.partner_nickname_for_me;

  if (!family && !message) return <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 54 }}><ContentSkeleton variant="invite" inset /></View>;
  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{'우리 가족이\n연결되었어요!'}</Text>
        <Text style={styles.subtitle}>서로 지어준 애칭으로 인사해 보세요.</Text>
        <Image source={require('../../../assets/figma/characters/family-celebration.png')} resizeMode="contain" style={styles.characters} />
        <View style={styles.nicknameCard}>
          <Image source={require('../../../assets/figma/illustrations/letter.png')} resizeMode="stretch" style={styles.letter} />
          <Text style={styles.nickname}>{childNickname || '자녀의 애칭'}</Text>
          <Text style={styles.nickname}>{parentNickname || '부모의 애칭'}</Text>
        </View>
        <View style={styles.bottomPanel}>
          <View style={styles.questionCard}>
            <Text style={styles.questionTag}>01  첫 질문 미리보기</Text>
            <Text style={styles.question}>{'가장 행복했던 순간은\n언제였나요?'}</Text>
          </View>
          <ActionButton label="첫 질문에 답하러 가기  →" onPress={() => router.replace('/question')} />
          {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1 },
  content: { width: '100%', maxWidth: 420, alignSelf: 'center', flexGrow: 1, alignItems: 'center', paddingTop: 54 },
  title: { color: colors.introText, fontSize: 33, lineHeight: 42, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: colors.introText, fontSize: 15, marginTop: 12, textAlign: 'center' },
  characters: { width: 175, height: 110, marginTop: 16 },
  nicknameCard: { width: 266, height: 198, justifyContent: 'space-around', alignItems: 'center', marginTop: 3, paddingVertical: 34 },
  letter: { width: 266, height: 198, position: 'absolute' },
  nickname: { color: colors.introText, fontSize: 20, fontWeight: '700', textAlign: 'center', maxWidth: 220 },
  bottomPanel: { alignSelf: 'stretch', backgroundColor: '#FFF7EB', borderTopLeftRadius: 30, borderTopRightRadius: 30, flexGrow: 1, marginTop: 20, paddingHorizontal: 24, paddingTop: 22, paddingBottom: 28, justifyContent: 'space-between', gap: 24 },
  questionCard: { borderRadius: 20, borderWidth: 1, borderColor: '#EDD0C2', backgroundColor: colors.selectionCard, padding: 16 },
  questionTag: { color: colors.inviteText, fontWeight: '700', fontSize: 13 },
  question: { color: colors.introText, fontSize: 18, lineHeight: 26, fontWeight: '700', marginTop: 12, marginLeft: 48 },
  message: { color: colors.inviteText, textAlign: 'center', fontSize: 14 },
});
