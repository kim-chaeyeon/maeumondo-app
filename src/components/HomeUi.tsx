import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Family } from '@/lib/family';
import type { TodayQuestion } from '@/lib/questions';
import type { HomeActivity, HomeSummary } from '@/lib/home-data';
import { router } from 'expo-router';
import { colors } from '@/theme/colors';

const assets = {
  logo: require('../../assets/figma/home/logo.png'),
  child: require('../../assets/figma/characters/sprout-child.png'),
  parent: require('../../assets/figma/home/parent.png'),
  letter: require('../../assets/figma/home/letter-child.png'),
  bell: require('../../assets/figma/home/bell.png'),
  flame: require('../../assets/figma/home/flame.png'),
  spark: require('../../assets/figma/home/spark.png'),
  clock: require('../../assets/figma/home/clock.png'),
  pen: require('../../assets/figma/home/pen.png'),
  arrow: require('../../assets/figma/home/arrow.png'),
  heart: require('../../assets/figma/home/heart.png'),
  home: require('../../assets/figma/home/home.png'),
  photo: require('../../assets/figma/home/photo.png'),
  sheet: require('../../assets/figma/home/sheet.png'),
  user: require('../../assets/figma/home/user.png'),
};


function soon(name: string) {
  const message = '이 기능은 다음 단계에서 연결할게요.';
  if (Platform.OS === 'web') window.alert(`${name}\n${message}`);
  else Alert.alert(name, message);
}

function Character({ role, size = 53 }: { role: 'child' | 'parent'; size?: number }) {
  if (role === 'parent') return <Image source={assets.parent} resizeMode="contain" style={{ width: size, height: size }} />;
  return <View style={{ width: size, height: size, overflow: 'hidden', alignItems: 'center' }}>
    <Image source={assets.child} resizeMode="contain" style={{ width: size * 47 / 53, height: size * 58 / 53 }} />
  </View>;
}

function Icon({ source, size }: { source: number; size: number }) {
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />;
}

export function HomeView({ family, question, summary }: { family: Family; question: TodayQuestion; summary: HomeSummary }) {
  const insets = useSafeAreaInsets();
  const myName = family.partner_nickname_for_me || '나';
  const partnerName = family.nickname_for_partner || '가족';
  const date = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date());
  return <View style={styles.page}>
      <HomeHeader role={family.role} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FamilySummaryCard role={family.role} myName={myName} streak={summary.streak} />
        <DailyQuestionCard date={date} partnerName={partnerName} question={question} />
        <HeartShortcut />
        <RecentActivity activities={summary.recentActivities} partnerRole={family.partner_role} />
      </ScrollView>
      <HomeTabBar bottomInset={insets.bottom} />
  </View>;
}

function HomeHeader({ role }: { role: Family['role'] }) {
  return <View style={styles.header}>
        <Image source={assets.logo} resizeMode="contain" style={styles.logo} accessibilityLabel="마음온도" />
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="알림" onPress={() => router.push('/notifications')} style={styles.headerButton}><Icon source={assets.bell} size={22} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="내 프로필" onPress={() => router.push('/my')} style={styles.headerButton}>
            <View style={styles.profile}><Character role={role} size={34} /></View>
          </Pressable>
        </View>
      </View>;
}

function FamilySummaryCard({ role, myName, streak }: { role: Family['role']; myName: string; streak: number }) {
  return <View style={styles.familyCard}>
          <View style={styles.familyAvatar}><Character role={role} size={53} /></View>
          <View style={styles.familyInfo}>
            <Text style={styles.familyName} numberOfLines={1}>{myName}</Text>
            <View style={styles.streak}><Icon source={assets.flame} size={15} /><Text style={styles.streakText}>{streak > 0 ? `${streak}일 연속 문답 중!` : '함께 첫 문답을 시작해요'}</Text></View>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/poke')} style={styles.poke}><Icon source={assets.spark} size={14} /><Text style={styles.pokeText}>콕 찌르기</Text></Pressable>
        </View>;
}

function DailyQuestionCard({ date, partnerName, question }: { date: string; partnerName: string; question: TodayQuestion }) {
  const { my_answered: myAnswered, partner_answered: partnerAnswered } = question;
  const hint = myAnswered && partnerAnswered
    ? '두 사람의 답변을 함께 볼 수 있어요.'
    : myAnswered
      ? `${partnerName}의 답변을 기다리고 있어요.`
      : partnerAnswered
        ? '내가 답변하면 상대방의 답변이 열려요.'
        : '오늘의 이야기를 먼저 남겨 보세요.';
  const buttonLabel = myAnswered && partnerAnswered
    ? '서로의 답변 보기'
    : myAnswered ? '내 답변 보기' : '내 답변 작성하기';
  const openQuestion = () => router.push(myAnswered && partnerAnswered ? '/answers' : '/question');
  return <View style={styles.questionCard}>
          <View style={styles.questionTop}><Text style={styles.questionTag}>오늘의 질문</Text><Text style={styles.date}>{date}</Text></View>
          <Text style={styles.questionTitle}>{question.prompt}</Text>
          <View style={styles.answerRow}>
            <View style={[styles.answerState, myAnswered && styles.answeredState]}><Text style={[styles.answerPerson, myAnswered && styles.answeredText]}>나</Text><View style={styles.answerStatus}><AnswerStateIcon answered={myAnswered} /><Text style={[styles.answerLabel, myAnswered && styles.answeredText]}>{myAnswered ? '답변 완료' : '미답변'}</Text></View></View>
            <View style={[styles.answerState, partnerAnswered && styles.answeredState]}><Text style={[styles.answerPerson, partnerAnswered && styles.answeredText]} numberOfLines={1}>{partnerName}</Text><View style={styles.answerStatus}><AnswerStateIcon answered={partnerAnswered} /><Text style={[styles.answerLabel, partnerAnswered && styles.answeredText]}>{partnerAnswered ? '답변 완료' : '미답변'}</Text></View></View>
          </View>
          <View style={[styles.questionHint, myAnswered && partnerAnswered && styles.completedHint]}><Icon source={assets.pen} size={16} /><Text style={[styles.questionHintText, myAnswered && partnerAnswered && styles.answeredText]}>{hint}</Text></View>
          <Pressable accessibilityRole="button" onPress={openQuestion} style={styles.answerButton}><Text style={styles.answerButtonText}>{buttonLabel}</Text><Icon source={assets.arrow} size={17} /></Pressable>
        </View>;
}

function AnswerStateIcon({ answered }: { answered: boolean }) {
  if (!answered) return <Icon source={assets.clock} size={15} />;
  return <View style={styles.completedIcon}><Text style={styles.completedCheck}>✓</Text></View>;
}

function HeartShortcut() {
  return <Pressable accessibilityRole="button" onPress={() => router.push('/apology')} style={styles.heartCard}>
          <View style={styles.heartIcon}><Image source={assets.letter} resizeMode="contain" style={styles.letter} /></View>
          <View style={styles.heartText}><Text style={styles.heartTitle}>마음 전하기</Text><Text style={styles.heartSubtitle}>카카오톡으로 사과 전하기</Text></View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>;
}

function RecentActivity({ activities, partnerRole }: { activities: HomeActivity[]; partnerRole: Family['partner_role'] }) {
  return <View style={styles.activitySection}>
          <Text style={styles.activityTitle}>가족의 최근 활동</Text>
          <View style={[styles.activityCard, !activities.length && styles.emptyActivityCard]}>{activities.length ? <ScrollView nestedScrollEnabled style={styles.activityList} showsVerticalScrollIndicator={activities.length > 3}>
            {activities.map((activity, index) => <View key={activity.id}>
            {index > 0 && <View style={styles.activityDivider} />}
            <View style={styles.activityRow}><View style={styles.activityAvatar}><Character role={partnerRole || 'parent'} size={30} /></View><Text style={styles.activityText}>{activity.text}</Text><Icon source={activity.kind === 'reaction' ? assets.heart : assets.spark} size={16} /></View>
          </View>)}</ScrollView> : <Text style={styles.emptyActivity}>아직 가족의 활동이 없어요. 첫 이야기를 남겨 보세요.</Text>}</View>
        </View>;
}

function HomeTabBar({ bottomInset }: { bottomInset: number }) {
  return <View style={[styles.tabBar, { paddingBottom: Math.max(bottomInset, Platform.OS === 'web' ? 24 : 0) }]}>
        <Tab icon={assets.home} label="홈" active onPress={() => {}} />
        <Tab icon={assets.photo} label="추억" onPress={() => router.push('/memories')} />
        <Tab icon={assets.sheet} label="시험" onPress={() => soon('시험')} />
        <Tab icon={assets.user} label="마이" onPress={() => router.push('/my')} />
      </View>;
}

function Tab({ icon, label, active = false, onPress }: { icon: number; label: string; active?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={styles.tab}>
    <View style={[styles.tabIcon, active && styles.tabActive]}><Icon source={icon} size={21} /></View>
    <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center' },
  header: { height: 54, paddingLeft: 16, paddingRight: 20, paddingTop: 0, marginTop: Platform.OS === 'web' ? 44 : 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 102, height: 44 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  profile: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.nudgeBackground, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8 },
  familyCard: { height: 80, backgroundColor: colors.card, borderColor: colors.divider, borderWidth: 1, borderRadius: 20, paddingLeft: 12, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 10 },
  familyAvatar: { width: 53, height: 53, borderRadius: 27, backgroundColor: colors.nudgeBackground, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  familyInfo: { flex: 1, minWidth: 0, gap: 3 },
  familyName: { fontSize: 15, fontWeight: '700', lineHeight: 21, color: colors.bodyText },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  streakText: { color: colors.questionAccent, fontSize: 11, fontWeight: '700', lineHeight: 18, flexShrink: 1 },
  poke: { width: 82, height: 44, borderRadius: 13, backgroundColor: colors.nudgeBackground, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  pokeText: { color: colors.inviteText, fontSize: 12, fontWeight: '700' },
  questionCard: { minHeight: 304, backgroundColor: colors.card, borderColor: '#D2BDA7', borderWidth: 1, borderRadius: 22, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 16, gap: 12 },
  questionTop: { height: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  questionTag: { color: colors.questionAccent, fontSize: 12, fontWeight: '700', letterSpacing: 1.04 },
  date: { color: colors.secondaryText, fontSize: 12 },
  questionTitle: { color: colors.bodyText, fontSize: 23, fontWeight: '700', lineHeight: 31 },
  answerRow: { flexDirection: 'row', gap: 8 },
  answerState: { flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: colors.unansweredBackground, paddingHorizontal: 11, paddingVertical: 7, gap: 2 },
  answeredState: { backgroundColor: colors.answerBackground },
  answeredText: { color: '#375841' },
  completedIcon: { width: 12, height: 12, borderWidth: 1, borderColor: '#375841', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  completedCheck: { color: '#375841', fontSize: 9, lineHeight: 11, fontWeight: '700' },
  answerPerson: { color: colors.secondaryText, fontSize: 11, lineHeight: 16 },
  answerStatus: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  answerLabel: { color: colors.bodyText, fontSize: 12, fontWeight: '700', lineHeight: 19 },
  questionHint: { height: 39, borderRadius: 10, backgroundColor: colors.unansweredBackground, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  completedHint: { backgroundColor: colors.answerBackground },
  questionHintText: { color: colors.secondaryText, fontSize: 12 },
  answerButton: { height: 48, borderRadius: 15, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  answerButtonText: { color: colors.titleText, fontSize: 15, fontWeight: '700' },
  heartCard: { height: 50, borderColor: colors.inputBorder, borderWidth: 1, backgroundColor: colors.selectionCard, borderRadius: 16, paddingLeft: 10, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
  heartIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.waitingBackground, alignItems: 'center', justifyContent: 'center' },
  letter: { width: 33, height: 33 },
  heartText: { flex: 1 },
  heartTitle: { color: colors.titleText, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  heartSubtitle: { color: '#654B3F', fontSize: 11, lineHeight: 16 },
  chevron: { color: colors.titleText, fontSize: 22 },
  activitySection: { gap: 9 },
  activityTitle: { color: colors.bodyText, fontSize: 17, fontWeight: '700', lineHeight: 25 },
  activityCard: { backgroundColor: '#FFFEFB', borderColor: '#EEE4D9', borderWidth: 1, borderRadius: 16, justifyContent: 'center', overflow: 'hidden' },
  emptyActivityCard: { minHeight: 97 },
  activityList: { maxHeight: 168 },
  activityRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 10, paddingRight: 11, paddingVertical: 8 },
  activityAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.unansweredBackground, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  activityText: { flex: 1, minWidth: 0, color: colors.bodyText, fontSize: 12, lineHeight: 18 },
  activityDivider: { height: 1, marginHorizontal: 12, backgroundColor: '#EEE4D9' },
  emptyActivity: { color: colors.secondaryText, fontSize: 12, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
  tabBar: { height: 84, borderTopColor: colors.divider, borderTopWidth: 1, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, paddingTop: 4 },
  tab: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabIcon: { width: 50, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.nudgeBackground },
  tabLabel: { color: colors.secondaryText, fontSize: 12, lineHeight: 16 },
  tabLabelActive: { color: colors.questionAccent, fontWeight: '700' },
});
