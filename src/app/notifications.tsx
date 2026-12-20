import { useCallback, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, type Family } from '@/lib/family';
import { getNotifications, readNotification, readNotifications, type FamilyNotification } from '@/lib/notifications';
import { closeOverlay } from '@/lib/navigation';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

const characters = {
  parent: require('../../assets/figma/home/parent.png'),
  child: require('../../assets/figma/characters/sprout-child.png'),
};

function notificationCopy(kind: FamilyNotification['kind'], partnerName: string) {
  const subject = partnerName.endsWith('님') ? partnerName : `${partnerName}님`;
  if (kind === 'answer') return ['새 답변', `${subject}이 답했어요`, '내 답변을 남기면 서로의 답변이 열려요.', '질문 보기  ›'];
  if (kind === 'poke') return ['콕 찌르기', `${subject}이 응원을 보냈어요`, '오늘의 이야기를 나눠 보세요.', ''];
  if (kind === 'challenge') return ['도전장', '가족 능력 고사 도전장이 왔어요', '도전 내용을 확인하고 응답해 보세요.', '도전장 보기  ›'];
  return ['새 소식', '가족이 내 답변에 마음을 남겼어요', '서로의 답변을 확인해 보세요.', '답변 보기  ›'];
}

function timeLabel(iso: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / 1440)}일 전`;
}

export default function NotificationsScreen() {
  const { height } = useWindowDimensions();
  const close = closeOverlay;
  const [items, setItems] = useState<FamilyNotification[] | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');
  const opening = useRef(false);
  const focused = useRef(false);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; }; }, []));
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    try {
      setError('');
      const [nextItems, nextFamily] = await Promise.all([getNotifications(), getMyFamily(true)]);
      if (!isCurrent()) return;
      setItems(nextItems);
      setFamily(nextFamily);
      await readNotifications(nextItems.filter(item => !item.read_at).map(item => item.id));
    }
    catch { if (isCurrent()) setError('알림을 불러오거나 읽음 상태를 저장하지 못했어요. 다시 시도해 주세요.'); }
  }, []);
  const load = useFocusedTask(loadTask);
  const open = async (item: FamilyNotification) => {
    if (opening.current) return;
    opening.current = true;
    try { if (!item.read_at) await readNotification(item.id); }
    catch { if (focused.current) setError('읽음 상태를 저장하지 못했어요. 다시 시도해 주세요.'); return; }
    finally { opening.current = false; }
    if (!focused.current) return;
    router.replace(item.kind === 'challenge' ? '/exam' : item.kind === 'reaction' || item.kind === 'comment' ? '/answers' : '/question');
  };
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}>
    {items ? <View style={[styles.sheet, { height: Math.min(168 + Math.max(items.length, 1) * 105, height * 0.8) }]}>
      <ScrollView nestedScrollEnabled style={styles.list} contentContainerStyle={styles.content} showsVerticalScrollIndicator={items.length > 3}>
        <Text style={styles.title}>알림함</Text>
        <Text style={styles.subtitle}>가족의 새 소식을 확인해 보세요.</Text>
        <Text style={styles.section}>알림</Text>
        {items.length ? items.map(item => {
          const [kind, title, description, action] = notificationCopy(item.kind, family?.nickname_for_partner || '가족');
          return <View key={item.id} style={[styles.card, !item.read_at && styles.unread]}>
            <Image source={characters[family?.partner_role || 'parent']} resizeMode="contain" style={styles.character} />
            <View style={styles.cardBody}>
              <View style={styles.cardTop}><Text style={styles.kind}>{kind}</Text><Text style={styles.time}>{timeLabel(item.created_at)}</Text></View>
              <Text style={styles.cardTitle}>{title}</Text>
              <Text style={styles.description}>{item.kind === 'poke' && item.message ? item.message : description}</Text>
              {!!action && <Pressable accessibilityRole="button" onPress={() => void open(item)} style={styles.action}><Text style={styles.actionText}>{action}</Text></Pressable>}
            </View>
          </View>;
        }) : <View style={styles.empty}><Text style={styles.description}>아직 받은 알림이 없어요.</Text></View>}
        {error ? <Pressable onPress={() => void load()}><Text style={styles.error}>{error} 다시 시도하기</Text></Pressable> : null}
      </ScrollView>
      <Pressable accessibilityRole="button" onPress={close} style={styles.close}><Text style={styles.closeText}>닫기</Text></Pressable>
    </View> : error ? <View style={styles.sheet}><Pressable style={styles.empty} onPress={() => void load()}><Text style={styles.error}>{error}</Text><Text>다시 시도하기</Text></Pressable><Pressable accessibilityRole="button" onPress={close} style={styles.close}><Text style={styles.closeText}>닫기</Text></Pressable></View> : <View style={[styles.sheet, { height: Math.min(483, height * 0.8) }]}><Text style={styles.title}>알림함</Text><Text style={styles.subtitle}>가족의 새 소식을 확인해 보세요.</Text><ContentSkeleton variant="notifications" /><Pressable accessibilityRole="button" onPress={close} style={styles.close}><Text style={styles.closeText}>닫기</Text></Pressable></View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'rgba(52, 36, 30, 0.42)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 14 },
  list: { flex: 1 },
  content: { gap: 5, paddingBottom: 8 },
  title: { color: colors.bodyText, fontSize: 20, fontWeight: '700', lineHeight: 28 },
  subtitle: { color: colors.secondaryText, fontSize: 11, lineHeight: 17, marginBottom: 5 },
  section: { color: colors.secondaryText, fontSize: 11, fontWeight: '700', lineHeight: 17 },
  card: { borderRadius: 13, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', padding: 9, flexDirection: 'row', gap: 8, marginBottom: 2 },
  unread: { backgroundColor: '#FBE6D9' },
  character: { width: 29, height: 36 },
  cardBody: { flex: 1, gap: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  kind: { color: '#753E2E', fontSize: 11, fontWeight: '700' },
  time: { color: colors.secondaryText, fontSize: 10 },
  cardTitle: { color: colors.bodyText, fontSize: 12, fontWeight: '700', lineHeight: 17 },
  description: { color: colors.secondaryText, fontSize: 10, lineHeight: 15 },
  action: { alignSelf: 'flex-start', minHeight: 28, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', marginTop: 3 },
  actionText: { color: '#753E2E', fontSize: 11, fontWeight: '700' },
  empty: { minHeight: 100, alignItems: 'center', justifyContent: 'center' },
  close: { minHeight: 43, borderRadius: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  closeText: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  error: { color: colors.questionAccent, textAlign: 'center' },
});
