import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import type { Family } from '@/lib/family';
import type { TodayQuestion } from '@/lib/questions';
import type { HomeActivity, HomeSummary } from '@/lib/home-data';
import { router } from 'expo-router';
import { colors } from '@/theme/colors';
import { BottomNav } from '@/components/BottomNav';
import { NavIcon } from '@/components/NavIcon';
import { ActionIcon } from '@/components/ActionIcon';
import Svg, { Path, Rect } from 'react-native-svg';

const assets = {
  logo: require('../../assets/figma/home/logo.png'),
  child: require('../../assets/figma/characters/sprout-child.png'),
  parent: require('../../assets/figma/home/parent.png'),
  letter: require('../../assets/figma/home/letter-child.png'),
  flame: require('../../assets/figma/home/flame.png'),
  spark: require('../../assets/figma/home/spark.png'),
  clock: require('../../assets/figma/home/clock.png'),
  pen: require('../../assets/figma/home/pen.png'),
  heart: require('../../assets/figma/home/heart.png'),
};


function Character({ role, size = 53 }: { role: 'child' | 'parent'; size?: number }) {
  if (role === 'parent') return <Image source={assets.parent} resizeMode="contain" style={{ width: size, height: size }} />;
  return <View style={{ width: size, height: size, overflow: 'hidden', alignItems: 'center' }}>
    <Image source={assets.child} resizeMode="contain" style={{ width: size * 47 / 53, height: size * 58 / 53 }} />
  </View>;
}

function Icon({ source, size }: { source: number; size: number }) {
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />;
}

export function HomeView({ family, question, summary, unreadCount = 0 }: { family: Family; question: TodayQuestion; summary: HomeSummary; unreadCount?: number }) {
  const myName = family.partner_nickname_for_me || '나';
  const partnerName = family.nickname_for_partner || '가족';
  const date = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date());
  return <View style={styles.page}>
      <HomeHeader role={family.role} unreadCount={unreadCount} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FamilySummaryCard role={family.role} myName={myName} streak={summary.streak} />
        <DailyQuestionCard date={date} partnerName={partnerName} question={question} />
        <HeartShortcut />
        <RecentActivity activities={summary.recentActivities} partnerRole={family.partner_role} />
      </ScrollView>
      <BottomNav active="home" />
  </View>;
}

export function SoloHomeView({ family }: { family: Family }) {
 return <View style={styles.page}><HomeHeader role={family.role} unreadCount={0}/><ScrollView contentContainerStyle={[styles.content,{gap:14}]} showsVerticalScrollIndicator={false}>
 <View style={styles.familyCard}><View style={styles.familyAvatar}><Character role={family.role}/></View><View style={styles.familyInfo}><Text style={styles.familyName}>나의 마음온도</Text><Text style={styles.smallSolo}>연결된 가족 없음</Text></View></View>
 <View style={[styles.questionCard,{minHeight:0}]}><Text style={styles.questionTag}>소중한 추억은 그대로</Text><Text style={styles.soloTitle}>함께 남긴 이야기를{ '\n' }다시 꺼내 보세요</Text><Text style={styles.soloBody}>가족 연결이 쉬어 가는 동안에도 이전 문답과 사진은 추억 보관함에 남아 있어요.</Text><Pressable accessibilityRole="button" onPress={()=>router.push('/memories')} style={styles.answerButton}><NavIcon name="photo" size={20}/><Text style={styles.answerButtonText}>추억 보관함 보기</Text><Text style={styles.answerButtonText}>→</Text></Pressable></View>
 <View style={[styles.questionCard,{minHeight:0}]}><View style={{flexDirection:'row',alignItems:'center',gap:12}}><Image source={assets.letter} style={{width:58,height:64}} resizeMode="contain"/><View style={{flex:1}}><Text style={styles.familyName}>가족과 다시 연결해요</Text><Text style={styles.smallSolo}>역할과 애칭은 그대로 이어져요</Text></View></View><Text style={[styles.soloBody,{marginBottom:0}]}>카카오톡으로 요청을 보내고 가족이 수락하면 새 문답과 가족 능력 고사를 함께할 수 있어요.</Text><Pressable accessibilityRole="button" onPress={()=>router.push('/reconnect')} style={[styles.answerButton,{backgroundColor:'#FA7959'}]}><Text style={[styles.answerButtonText,{color:colors.titleText}]}>가족에게 재연결 요청하기 →</Text></Pressable></View>
 </ScrollView><BottomNav active="home"/></View>;
}

function HomeHeader({ role, unreadCount }: { role: Family['role']; unreadCount: number }) {
  return <View style={styles.header}>
        <Image source={assets.logo} resizeMode="contain" style={styles.logo} accessibilityLabel="마음온도" />
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={unreadCount ? `알림, 읽지 않은 알림 ${unreadCount}개` : '알림'} onPress={() => router.push('/notifications')} style={styles.headerButton}><NavIcon name="bell" size={24} />{unreadCount > 0 && <View style={{ position: 'absolute', top: 5, right: 5, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FA7959', borderWidth: 2, borderColor: colors.background }} />}</Pressable>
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
      ? '두 사람 모두 답해야 서로의 답변이 열려요.'
      : partnerAnswered
        ? '내가 답변하면 상대방의 답변이 열려요.'
        : '오늘의 이야기를 먼저 남겨 보세요.';
  const buttonLabel = myAnswered && partnerAnswered
    ? '서로의 답변 보기'
    : myAnswered ? '내 답변 보기' : '내 답변 작성하기';
  const openQuestion = () => router.push('/question');
  return <View style={styles.questionCard}>
          <View style={styles.questionTop}><Text style={styles.questionTag}>오늘의 질문</Text><Text style={styles.date}>{date}</Text></View>
          <Text style={styles.questionTitle}>{question.prompt}</Text>
          <View style={styles.answerRow}>
            <View style={[styles.answerState, myAnswered && styles.answeredState]}><Text style={[styles.answerPerson, myAnswered && styles.answeredText]}>나</Text><View style={styles.answerStatus}><AnswerStateIcon answered={myAnswered} /><Text style={[styles.answerLabel, myAnswered && styles.answeredText]}>{myAnswered ? '답변 완료' : '미답변'}</Text></View></View>
            <View style={[styles.answerState, partnerAnswered && styles.answeredState]}><Text style={[styles.answerPerson, partnerAnswered && styles.answeredText]} numberOfLines={1}>{partnerName}</Text><View style={styles.answerStatus}><AnswerStateIcon answered={partnerAnswered} /><Text style={[styles.answerLabel, partnerAnswered && styles.answeredText]}>{partnerAnswered ? '답변 완료' : '미답변'}</Text></View></View>
          </View>
          <View style={[styles.questionHint, myAnswered !== partnerAnswered && styles.lockedHint, myAnswered && partnerAnswered && styles.completedHint]}>{myAnswered && partnerAnswered ? <ActionIcon name="unlock" size={17} color={colors.completedText} /> : myAnswered !== partnerAnswered ? <LockIcon /> : <Icon source={assets.pen} size={16} />}<Text style={[styles.questionHintText, myAnswered && partnerAnswered && styles.answeredText]}>{hint}</Text></View>
          <Pressable accessibilityRole="button" onPress={openQuestion} style={styles.answerButton}><Text style={styles.answerButtonText}>{buttonLabel}</Text><Text style={styles.answerButtonText}>→</Text></Pressable>
        </View>;
}

function LockIcon() { return <Svg width={16} height={16} viewBox="0 0 24 24" accessibilityLabel="잠금"><Path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#9B6B36" strokeWidth={1.8} strokeLinecap="round" /><Rect x={5} y={10} width={14} height={11} rx={2} fill="none" stroke="#9B6B36" strokeWidth={1.8} /><Path d="M12 14v3" stroke="#9B6B36" strokeWidth={1.8} strokeLinecap="round" /></Svg>; }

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

const styles = StyleSheet.create({
  soloTitle: {fontSize:24,lineHeight:34,fontWeight:"700",color:colors.titleText,marginVertical:14},
  soloBody: {fontSize:14,lineHeight:23,color:colors.secondaryText,marginBottom:16},
  smallSolo: {fontSize:12,lineHeight:20,color:colors.secondaryText},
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
  completedHint: { backgroundColor: colors.answerBackground }, lockedHint: { backgroundColor: '#FAEBCF' },
  questionHintText: { color: colors.secondaryText, fontSize: 12 }, hintSymbol: { color: '#9B6B36', fontSize: 16 },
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
