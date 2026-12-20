import { useCallback, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, type Family } from '@/lib/family';
import { changeChallenge, createChallenge, examError, getExamState, submitRound, type ExamFeedback, type ExamState } from '@/lib/exam';
import { colors } from '@/theme/colors';
import { BottomNav } from '@/components/BottomNav';
import { AiResultCard } from '@/components/AiResultCard';

const ticketArt = require('../../assets/figma/exam/ticket.png');
const celebrationArt = require('../../assets/figma/characters/family-celebration.png');
const previews = ['locked','ready','sent','received','round1','round2','round3','correct','wrong','completed','timeout','cancelled','expired'] as const;
const previewLabels = ['문답 부족','도전 대기','도전장 발송','도전 수락','1라운드','2라운드','3라운드','정답 공개','오답 공개','결과','시간 초과','도전 취소','도전 만료'];
export default function ExamScreen() {
  const params = useLocalSearchParams<{ preview?: string; start?: string }>();
  const preview = __DEV__ && previews.includes(params.preview as typeof previews[number]) ? params.preview : undefined;
  const [family, setFamily] = useState<Family | null>(null);
  const [state, setState] = useState<ExamState | null>(null);
  const [feedback, setFeedback] = useState<ExamFeedback | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitLock = useRef(false);
  const focused = useRef(false);
  const generation = useRef(0);
  const feedbackRef = useRef(feedback); feedbackRef.current = feedback;
  const stateRef = useRef(state); stateRef.current = state;
  const timeoutAttempt = useRef('');
  const loading = useRef(false);
  const load = useCallback(async () => {
    if (!focused.current || loading.current) return;
    loading.current = true;
    const token = generation.current;
    const current = () => focused.current && generation.current === token;
    if (preview) {
      const round = preview === 'round2' ? 2 : preview === 'round3' ? 3 : 1;
      const options = ['바다 앞에서 함께 웃었을 때','같이 칼국수를 먹었던 날','눈이 내리던 크리스마스','집에서 영화를 봤던 날'];
      const prompt = '우리집 대장님이 가장 행복했던 순간은?';
      setFamily({family_id:'preview',status:'connected',role:'child',partner_role:'parent',nickname_for_partner:'우리집 대장님',partner_nickname_for_me:'우리집 보물'});
      setState({status: preview === 'sent' || preview === 'received' ? 'pending' : ['round1','round2','round3','correct','wrong','timeout'].includes(preview) ? 'playing' : preview === 'completed' ? 'completed' : preview === 'cancelled' ? 'cancelled' : preview === 'expired' ? 'expired' : 'idle', tickets: preview === 'locked' ? 0 : 1, completed_questions: preview === 'locked' ? 2 : 5, mine: preview === 'sent', round, prompt, options, my_score:3,partner_score:3,title:'추억 척척박사'});
      setFeedback(['correct','wrong','timeout'].includes(preview) ? {correct:preview==='correct',timed_out:preview==='timeout',selected_index:preview==='timeout'?null:preview==='correct'?0:1,correct_index:0,correct_option:options[0],actual_answer:'바다 앞에서 같이 웃던 순간이 가장 행복했어.',prompt,round:1}:null);
      setSelected(null); setSeconds(20); loading.current = false; return;
    }
    try {
      const [f, next] = await Promise.all([getMyFamily(), getExamState()]);
      if (!current()) return;
      if (!f || f.status !== 'connected') return router.replace('/home');
      setFamily(f); setState(next); setError('');
      if (next.id !== stateRef.current?.id || next.round !== stateRef.current?.round || next.status !== stateRef.current?.status) { setSelected(null); setFeedback(null); }
    } catch (e) { if (current()) setError(examError(e)); }
    finally { if (current()) loading.current = false; }
  }, [preview]);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    if (preview || !feedbackRef.current) void load();
    return () => { focused.current = false; generation.current += 1; loading.current = false; };
  }, [load, preview]));
  useFocusEffect(useCallback(() => {
    if (preview || !state || !['pending','waiting_result'].includes(state.status)) return;
    const timer = setInterval(() => { void load(); }, 5000);
    return () => clearInterval(timer);
  }, [state?.status, state?.id, load, preview]));
  const submit = useCallback(async (index: number | null) => {
    if (preview || !state?.id || !state.round || submitLock.current) return;
    submitLock.current = true; setBusy(true); setError('');
    try { setFeedback(await submitRound(state.id, state.round, index)); }
    catch (e) { setError(examError(e)); }
    finally { setBusy(false); submitLock.current = false; }
  }, [state]);
  useFocusEffect(useCallback(() => {
    if (state?.status !== 'playing' || !state.deadline || feedback) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((new Date(state.deadline!).getTime() - Date.now()) / 1000));
      setSeconds(left);
      const key = `${state.id}:${state.round}`;
      if (left === 0 && timeoutAttempt.current !== key) { timeoutAttempt.current = key; void submit(null); }
    };
    tick(); const timer = setInterval(tick, 250); return () => clearInterval(timer);
  }, [state?.status, state?.deadline, state?.id, feedback, submit]));
  const act = async (action: 'create' | 'accept' | 'cancel' | 'decline') => {
    if (preview) { setError('화면 미리보기에서는 실제 도전장을 보내지 않아요.'); return; }
    if (busy) return; setBusy(true); setError('');
    try { if (action === 'create') await createChallenge(); else if (state?.id) await changeChallenge(state.id, action); await load(); }
    catch (e) { setError(examError(e)); }
    finally { setBusy(false); }
  };
  const nextRound = async () => { if (busy) return; setBusy(true); try { await load(); } finally { setBusy(false); } };
  const partner = family?.nickname_for_partner || '가족';
  const mine = family?.partner_nickname_for_me || '나';
  return <SafeAreaView style={styles.safe} edges={['top','left','right']}><View style={styles.page}>
    {preview && <View style={{padding:8,backgroundColor:'#FBE6D9'}}><Text style={{fontSize:12}}>화면 미리보기 · 예시 데이터</Text><ScrollView horizontal>{previews.map((value,index) => <Pressable key={value} onPress={() => router.replace(`/exam?preview=${value}`)} style={{padding:8}}><Text style={{fontSize:12,color:value===preview?'#C2452D':'#35241E'}}>{index+1}. {previewLabels[index]}</Text></Pressable>)}</ScrollView></View>}
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="홈으로 뒤로 가기" onPress={() => router.replace('/home')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>가족 능력 고사</Text><View style={styles.back}>{state?.status === 'playing' && <Pressable onPress={() => router.replace('/home')}><Text style={examStyles.closeText}>닫기</Text></Pressable>}</View></View>
    {!state || !family ? error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>다시 시도하기</Text></Pressable></View> : <ContentSkeleton variant="exam" inset /> : <>
      <ScrollView contentContainerStyle={styles.content}>
        {state.status === 'idle' && <>
          {state.status !== 'idle' && <View style={styles.notice}><Text style={styles.noticeTitle}>{state.status === 'expired' ? '도전장 만료' : state.status === 'cancelled' ? '도전 취소 완료' : '도전 거절'}</Text><Text style={styles.detail}>{state.status === 'expired' ? '이 도전장은 만료됐어요. 새 도전장을 보낼 수 있어요.' : '원할 때 다시 도전할 수 있어요.'}</Text></View>}
          <View style={styles.hero}><Text style={styles.chip}>{(state.completed_questions || 0) >= 5 ? '문답 5개 완료 · 도전 가능' : `함께 답한 문답 ${state.completed_questions || 0} / 5개`}</Text><View style={styles.artBox}><Image source={ticketArt} resizeMode="contain" style={[styles.art, !state.tickets && idleStyles.dimArt]} /></View><Text style={styles.heroTitle}>가족 능력 고사</Text><Text style={styles.detail}>서로가 남긴 문답으로 만든 퀴즈예요.</Text></View>
          {!state.tickets && <View style={idleStyles.progressCard}><Text style={idleStyles.progressTitle}>문답을 함께 완성해 주세요</Text><Text style={idleStyles.progressCount}>함께 답한 문답 {Math.min(state.completed_questions || 0, 5)} / 5개</Text><View style={idleStyles.progressTrack}><View style={[idleStyles.progressFill, { width: `${Math.min((state.completed_questions || 0) / 5, 1) * 100}%` }]} /></View><Text style={idleStyles.progressHelp}>두 사람이 함께 답한 문답 5개부터 계속 도전할 수 있어요.</Text></View>}
          <View style={idleStyles.partnerCard}><View style={idleStyles.partnerAvatar}><Image source={family.partner_role === 'parent' ? require('../../assets/figma/characters/clover-parent.png') : require('../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={idleStyles.partnerImage} /></View><View style={idleStyles.partnerInfo}><Text style={idleStyles.partnerName} numberOfLines={1}>{partner}</Text><Text style={idleStyles.partnerCaption}>도전을 보낼 가족</Text></View></View>
          <View style={idleStyles.ruleCard}>{[['3','라운드'],['4','선택지'],['20초','문제당']].map(([number,label]) => <View key={label} style={idleStyles.rule}><Text style={idleStyles.ruleNumber}>{number}</Text><Text style={idleStyles.ruleLabel}>{label}</Text></View>)}</View>
          <View style={idleStyles.startGroup}><Text style={styles.hint}>상대가 수락하면 함께 퀴즈를 시작해요.</Text><Pressable accessibilityRole="button" disabled={busy || !state.tickets} onPress={() => void act('create')} style={[styles.primary, idleStyles.startButton, !state.tickets && styles.disabled]}><Text style={styles.primaryText}>{busy ? '처리 중...' : '도전장 보내기'}</Text></Pressable></View>
        </>}
        {state.status === 'pending' && <>
          <View style={styles.hero}><Text style={styles.chip}>{state.mine ? '✓ 도전장 전송 완료' : '도전장 도착'}</Text><View style={styles.artBox}><Image source={ticketArt} resizeMode="contain" style={styles.art} /></View><Text style={styles.heroTitle}>{state.mine ? '수락을 기다리고 있어요' : '도전장이 도착했어요'}</Text><Text style={styles.detail}>{state.mine ? `${partner}에게 도전장을 보냈어요.` : `${partner}과 3라운드를 풀어요.`}</Text></View>
          {state.mine ? <View style={idleStyles.participants}><Participant name={mine} role={family.role} detail="나 · 신청 완료" badge="✓ 신청" /><View style={idleStyles.divider} /><Participant name={partner} role={family.partner_role} detail="상대 · 수락 대기 중" badge="대기 중" /></View> : <View style={examStyles.endPartner}><Participant name={partner} role={family.partner_role} detail="가족 능력 고사에 초대했어요" badge="" /></View>}
          <View style={styles.notice}><Text style={styles.noticeTitle}>{state.mine ? '수락하면 알림으로 알려드릴게요' : '문제당 20초 · 선택지 4개'}</Text><Text style={idleStyles.noticeDetail}>{state.mine ? '홈으로 돌아가도 도전은 유지돼요.' : '수락하면 바로 첫 문제가 시작돼요.'}</Text></View>
        </>}
        {['cancelled','declined','expired'].includes(state.status) && <><View style={[examStyles.endHero,state.status==='expired'&&examStyles.timeoutHero]}><Text style={examStyles.endChip}>{state.status==='expired'?'도전장 만료':state.status==='cancelled'?'도전 취소 완료':'도전 거절'}</Text><Text style={examStyles.endTitle}>{state.status==='expired'?'이 도전장은 만료됐어요':state.status==='cancelled'?'도전을 취소했어요':'도전을 거절했어요'}</Text><Text style={examStyles.endDescription}>{state.status==='expired'?'수락할 수 있는 시간이 지났어요. 같은 가족에게 새 도전장을 보낼 수 있어요.':state.status==='cancelled'?'수락을 기다리던 도전장을 취소했어요. 원할 때 다시 신청할 수 있어요.':'원할 때 다시 도전할 수 있어요.'}</Text><Image source={ticketArt} resizeMode="contain" style={examStyles.endArt} /></View><View style={examStyles.endPartner}><Participant name={partner} role={family.partner_role} detail="대결 상대" badge="" /></View></>}
        {state.status === 'playing' && (feedback ? <>
          <View style={[examStyles.feedbackHero, feedback.timed_out ? examStyles.timeoutHero : feedback.correct ? examStyles.correctHero : examStyles.wrongHero]}>
            <Text style={examStyles.feedbackChip}>{feedback.round} / 3라운드 · 답안 공개</Text>
            <Text style={examStyles.feedbackMark}>{feedback.timed_out ? '⌛' : feedback.correct ? '✓' : '×'}</Text>
            <Text style={examStyles.feedbackTitle}>{feedback.timed_out ? '답변 시간이 끝났어요' : feedback.correct ? '정답이에요!' : '오답이에요'}</Text>
            <Text style={examStyles.feedbackDescription}>{feedback.timed_out ? '답안을 제출하지 않아 이번 문제는 미응답으로 기록돼요.' : feedback.correct ? '가족의 기억을 정확히 맞혔어요.' : '괜찮아요. 가족의 새 이야기를 알게 됐어요.'}</Text>
          </View>
          <View style={examStyles.feedbackQuestion}>
            <Text style={examStyles.feedbackPrompt}>{feedback.prompt}</Text>
            {feedback.selected_index !== null && <><Text style={examStyles.answerLabel}>{feedback.correct ? '✓  내가 고른 답 · 정답' : '×  내가 고른 답 · 오답'}</Text><Text style={examStyles.answerText}>{state.options?.[feedback.selected_index]}</Text></>}
            {!feedback.correct && <View style={examStyles.correctAnswer}><Text style={examStyles.answerLabel}>✓  정답</Text><Text style={examStyles.answerText}>{feedback.correct_option}</Text></View>}
            <Text style={examStyles.actualLabel}>{partner}의 실제 답변</Text><Text style={examStyles.actualText}>“{feedback.actual_answer}”</Text>
          </View>
        </> : <>
          <View style={examStyles.roundHeader}><View style={examStyles.roundProgress}><Text style={examStyles.roundLabel}>전체 3라운드 중 {state.round}라운드</Text><View style={examStyles.progressSegments}>{[1,2,3].map(n => <View key={n} style={[examStyles.segment, n <= (state.round || 1) && examStyles.segmentActive]} />)}</View></View><View style={examStyles.timePill}><Text style={examStyles.timeLabel}>남은 시간 {seconds}초</Text><View style={examStyles.timeTrack}><View style={[examStyles.timeFill,{width: `${Math.max(0,Math.min(100,seconds*5))}%`}]} /></View></View></View>
          <View style={examStyles.questionCard}><Text style={examStyles.questionNumber}>문제 {String(state.round).padStart(2,'0')}</Text><Text style={examStyles.questionPrompt}>{state.prompt}</Text></View>
          <View style={examStyles.options}>{state.options?.map((option,index) => <Pressable key={index} accessibilityRole="radio" accessibilityState={{checked:selected===index}} onPress={() => setSelected(index)} style={[examStyles.option,selected===index&&examStyles.optionSelected]}><View style={[examStyles.optionNumber,selected===index&&examStyles.optionNumberSelected]}><Text style={examStyles.optionNumberText}>{index+1}</Text></View><Text style={[examStyles.optionText,selected===index&&examStyles.optionTextSelected]}>{option}</Text><Text style={examStyles.optionMark}>{selected===index?'✓ 선택':'○'}</Text></Pressable>)}</View>
          <Text style={styles.hint}>제출하기 전까지 답을 바꿀 수 있어요.</Text>
        </>)}
        {['waiting_result','completed'].includes(state.status) && <><View style={idleStyles.resultHero}><View style={idleStyles.resultTop}><View style={idleStyles.resultIntro}><Text style={styles.chip}>3라운드 완료</Text><Text style={idleStyles.resultTitle}>{state.status === 'completed' ? '함께 풀어서 더 즐거웠어요!' : '가족의 답변을 기다리고 있어요'}</Text><Text style={idleStyles.crown}>👑</Text></View><Image source={celebrationArt} resizeMode="contain" style={idleStyles.resultArt} /></View><View style={idleStyles.scoreRow}><Score name={mine} score={state.my_score || 0} highlight={state.status === 'completed' && (state.my_score || 0) >= (state.partner_score || 0)} /><Score name={partner} score={state.partner_score || 0} highlight={state.status === 'completed' && (state.partner_score || 0) > (state.my_score || 0)} pending={state.status !== 'completed'} /></View></View>{state.status === 'completed' && <><View style={idleStyles.titleCard}><Text style={idleStyles.titleCaption}>가족 칭호 획득</Text><Text style={idleStyles.titleName}>{state.title}</Text></View>{state.id && <AiResultCard variant="review" request={{ task: 'quiz-review', challengeId: state.id }} />}</>}{state.status === 'waiting_result' && <Text style={styles.hint}>가족이 마지막 문제를 풀면 결과를 함께 볼 수 있어요.</Text>}</>}
        {!!error && <View><Text accessibilityRole="alert" style={styles.error}>{error}</Text>{state.status === 'playing' && !feedback && seconds === 0 && <Pressable disabled={busy} onPress={() => void submit(null)}><Text style={styles.link}>시간 초과 답안 다시 전송하기</Text></Pressable>}</View>}
      </ScrollView>
      {['cancelled','declined','expired'].includes(state.status) && <><Pressable style={styles.primary} disabled={busy||!state.tickets} onPress={() => void act('create')}><Text style={styles.primaryText}>새 도전장 보내기</Text></Pressable><Pressable style={styles.secondary} onPress={() => router.replace('/home')}><Text style={styles.secondaryText}>홈으로 돌아가기</Text></Pressable></>}
      {state.status === 'pending' && (state.mine ? <><Pressable style={styles.primary} onPress={() => router.replace('/home')}><Text style={styles.primaryText}>홈으로 가기</Text></Pressable><Pressable style={idleStyles.textButton} disabled={busy} onPress={() => void act('cancel')}><Text style={styles.secondaryText}>도전 취소</Text></Pressable></> : <><Pressable style={styles.primary} disabled={busy} onPress={() => void act('accept')}><Text style={styles.primaryText}>수락하고 시작하기</Text></Pressable><Pressable style={idleStyles.textButton} disabled={busy} onPress={() => void act('decline')}><Text style={styles.secondaryText}>나중에 할래요</Text></Pressable></>)}
      {state.status === 'playing' && <Pressable accessibilityRole="button" style={[styles.primary, !feedback && selected === null && styles.disabled]} disabled={busy || (!feedback && selected === null)} onPress={() => feedback ? void nextRound() : void submit(selected)}><Text style={styles.primaryText}>{feedback ? feedback.round === 3 ? '결과 확인하기' : `${feedback.round + 1}라운드 시작하기` : `${state.round}번 답안 제출하기`}</Text></Pressable>}
      {state.status === 'completed' && <Pressable accessibilityRole="button" style={[styles.primary, !state.tickets && styles.disabled]} disabled={busy || !state.tickets} onPress={() => void act('create')}><Text style={styles.primaryText}>재대결 신청하기</Text></Pressable>}
      {['completed','waiting_result'].includes(state.status) && <Pressable style={idleStyles.textButton} onPress={() => router.replace('/home')}><Text style={styles.secondaryText}>홈으로 돌아가기</Text></Pressable>}
      {state.status === 'idle' && <BottomNav active="sheet" />}
    </>}
  </View></SafeAreaView>;
}
function Participant({ name, role, detail, badge }: { name: string; role: Family['role'] | null; detail: string; badge: string }) {
  return <View style={idleStyles.participant}><View style={idleStyles.partnerAvatar}><Image source={role === 'parent' ? require('../../assets/figma/characters/clover-parent.png') : require('../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={idleStyles.partnerImage} /></View><View style={idleStyles.partnerInfo}><Text style={idleStyles.partnerName} numberOfLines={1}>{name}</Text><Text style={idleStyles.partnerCaption}>{detail}</Text></View><Text style={[idleStyles.participantBadge, badge.includes('✓') && idleStyles.badgeAccepted]}>{badge}</Text></View>;
}
function Score({ name, score, highlight, pending = false }: { name: string; score: number; highlight: boolean; pending?: boolean }) {
  return <View style={idleStyles.score}><Text style={idleStyles.scoreName} numberOfLines={1}>{name}</Text><Text style={idleStyles.scoreValue}>{pending ? '—' : `${score} / 3`}</Text><Text style={idleStyles.scoreCaption}>{pending ? '응답 대기' : highlight ? '최고 점수' : '맞힌 문제'}</Text></View>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.background},page:{flex:1,width:'100%',maxWidth:420,alignSelf:'center'},header:{height:54,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:24},back:{width:44,height:40,justifyContent:'center'},backText:{fontSize:30,color:'#35241E'},headerTitle:{fontSize:17,fontWeight:'700',color:'#35241E'},content:{paddingHorizontal:24,paddingTop:12,paddingBottom:20,gap:14},hero:{backgroundColor:'#FFFCF6',borderColor:'#E8D1C3',borderWidth:1,borderRadius:24,padding:16,alignItems:'center',gap:9},chip:{backgroundColor:'#FBE6D9',color:'#753E2E',fontSize:12,fontWeight:'700',overflow:'hidden',borderRadius:20,paddingHorizontal:12,paddingVertical:5},artBox:{width:'100%',height:140,backgroundColor:'#FBE6D9',borderRadius:17,alignItems:'center'},art:{width:203,height:134},heroTitle:{color:'#35241E',fontSize:26,lineHeight:35,fontWeight:'800',textAlign:'center'},detail:{color:'#6F5246',fontSize:15,lineHeight:22,textAlign:'center'},card:{backgroundColor:'#FFFCF6',borderColor:'#E8D1C3',borderWidth:1,borderRadius:20,padding:16,gap:12},cardTitle:{color:'#35241E',fontSize:16,fontWeight:'700'},partner:{color:'#35241E',fontSize:20,fontWeight:'800'},stats:{flexDirection:'row',justifyContent:'space-around'},stat:{color:'#753E2E',fontSize:16,lineHeight:22,fontWeight:'800',textAlign:'center'},hint:{color:'#6F5246',fontSize:13,lineHeight:20,textAlign:'center'},progress:{color:'#753E2E',fontSize:14,fontWeight:'700'},time:{color:'#C2452D',fontSize:20,fontWeight:'800'},option:{minHeight:65,borderRadius:15,borderWidth:1,borderColor:'#E8D1C3',backgroundColor:'#FFFCF6',flexDirection:'row',alignItems:'center',gap:12,padding:12},optionSelected:{borderColor:'#FA7959',backgroundColor:'#FBE6D9'},optionNumber:{color:'#C2452D',fontSize:18,fontWeight:'800'},optionText:{flexShrink:1,color:'#35241E',fontSize:15,lineHeight:22,fontWeight:'700'},mark:{fontSize:44,color:'#C2452D',fontWeight:'800'},correct:{color:'#375841',fontSize:16,fontWeight:'800'},notice:{backgroundColor:'#FBE6D9',borderRadius:20,padding:16,gap:8},noticeTitle:{color:'#753E2E',fontSize:18,fontWeight:'800'},error:{color:'#C2452D',fontSize:13,lineHeight:20,textAlign:'center'},link:{color:'#753E2E',fontSize:14,fontWeight:'700'},center:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:14},primary:{backgroundColor:'#FA7959',borderRadius:15,minHeight:52,marginHorizontal:24,marginBottom:10,alignItems:'center',justifyContent:'center'},primaryText:{color:'#35241E',fontSize:16,fontWeight:'800'},disabled:{opacity:0.5},secondary:{backgroundColor:'#FFFCF6',borderRadius:15,borderColor:'#E8D1C3',borderWidth:1,minHeight:48,marginHorizontal:24,marginBottom:12,alignItems:'center',justifyContent:'center'},secondaryText:{color:'#753E2E',fontSize:15,fontWeight:'700'},tabBar:{minHeight:72,borderTopWidth:1,borderTopColor:'#DDD0BE',backgroundColor:'#FFFAF1',flexDirection:'row',paddingHorizontal:12,paddingTop:4},tab:{flex:1,alignItems:'center',justifyContent:'center',gap:3},tabIcon:{width:21,height:21},tabText:{color:'#6F5246',fontSize:11}});

const idleStyles = StyleSheet.create({
  dimArt: { opacity: 0.48 },
  progressCard: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20, padding: 16, gap: 8 },
  progressTitle: { color: '#35241E', fontSize: 16, fontWeight: '700' },
  progressCount: { color: '#753E2E', fontSize: 14, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: '#E8D1C3', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#FA7959' },
  progressHelp: { color: '#6F5246', fontSize: 12, lineHeight: 18 },
  partnerCard: { minHeight: 76, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  partnerAvatar: { width: 43, height: 41, borderRadius: 22, backgroundColor: '#FBE6D9', alignItems: 'center', justifyContent: 'center' },
  partnerImage: { width: 35, height: 35 },
  partnerInfo: { flex: 1, gap: 2 },
  partnerName: { color: '#35241E', fontSize: 15, lineHeight: 22, fontWeight: '700' },
  partnerCaption: { color: '#6F5246', fontSize: 12, lineHeight: 18 },
  ruleCard: { minHeight: 71, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, padding: 12, flexDirection: 'row', gap: 8 },
  rule: { flex: 1, alignItems: 'center', gap: 1 },
  ruleNumber: { color: '#753E2E', fontSize: 19, lineHeight: 26, fontWeight: '700' },
  ruleLabel: { color: '#6F5246', fontSize: 12, lineHeight: 18 },
  startGroup: { gap: 8 },
  startButton: { marginHorizontal: 0, marginBottom: 0 },
  participants: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 11, gap: 7 },
  participant: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: 1, backgroundColor: '#E8D1C3' },
  participantBadge: { color: '#753E2E', backgroundColor: '#FBE6D9', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, overflow: 'hidden', fontSize: 12, fontWeight: '700' },
  badgeAccepted: { color: '#36513A', backgroundColor: '#E5EDDF' },
  noticeDetail: { color: '#6F5246', fontSize: 14, lineHeight: 22 },
  textButton: { minHeight: 44, marginHorizontal: 24, marginBottom: 12, alignItems: 'center', justifyContent: 'center' },
  resultHero: { backgroundColor: '#FBE6D9', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  resultTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultIntro: { flex: 1, alignItems: 'flex-start', gap: 3 },
  resultTitle: { color: '#35241E', fontSize: 16, fontWeight: '800', lineHeight: 23 },
  crown: { color: '#35241E', fontSize: 24, lineHeight: 26 },
  resultArt: { width: 97, height: 66 },
  scoreRow: { flexDirection: 'row', gap: 8 },
  score: { flex: 1, alignItems: 'center', backgroundColor: '#FFFCF6', borderRadius: 13, paddingVertical: 7, gap: 1 },
  scoreName: { color: '#6F5246', fontSize: 12, fontWeight: '700' },
  scoreValue: { color: '#35241E', fontSize: 25, fontWeight: '800', lineHeight: 32 },
  scoreCaption: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  titleCard: { backgroundColor: '#FFF1D1', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, gap: 4 },
  titleCaption: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  titleName: { color: '#35241E', fontSize: 20, lineHeight: 28, fontWeight: '800' },
  tabIconWrap: { width: 50, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tabIconSelected: { backgroundColor: '#FBE6D9' },
  tabTextSelected: { color: '#753E2E', fontWeight: '700' },
});

const examStyles = StyleSheet.create({
  closeText: { color: '#753E2E', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  roundHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundProgress: { flex: 1, gap: 4 },
  roundLabel: { color: '#753E2E', fontSize: 14, lineHeight: 22, fontWeight: '700' },
  progressSegments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#E8D1C3' },
  segmentActive: { backgroundColor: '#FA7959' },
  timePill: { backgroundColor: '#FFF0D4', borderRadius: 30, paddingHorizontal: 9, paddingTop: 5, paddingBottom: 7, gap: 4, alignItems: 'center' },
  timeLabel: { color: '#6F5246', fontSize: 14, lineHeight: 21, fontWeight: '700' },
  timeTrack: { width: 99, height: 4, borderRadius: 2, backgroundColor: '#E7CBB6', overflow: 'hidden' },
  timeFill: { height: 4, borderRadius: 2, backgroundColor: '#FA7959' },
  questionCard: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, padding: 16, gap: 8 },
  questionNumber: { color: '#753E2E', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  questionPrompt: { color: '#35241E', fontSize: 25, lineHeight: 34, fontWeight: '700' },
  options: { gap: 8 },
  option: { minHeight: 60, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, paddingVertical: 10 },
  optionSelected: { backgroundColor: '#FBE6D9', borderColor: '#FA7959', borderWidth: 2 },
  optionNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FDF4E4', alignItems: 'center', justifyContent: 'center' },
  optionNumberSelected: { backgroundColor: '#FA7959' },
  optionNumberText: { color: '#6F5246', fontSize: 14, fontWeight: '700' },
  optionText: { flex: 1, color: '#35241E', fontSize: 17, lineHeight: 25, fontWeight: '500' },
  optionTextSelected: { fontWeight: '700' },
  optionMark: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  feedbackHero: { borderRadius: 24, padding: 16, alignItems: 'center', gap: 4, minHeight: 184 },
  correctHero: { backgroundColor: '#E5EDDF' },
  wrongHero: { backgroundColor: '#FBE6D9' },
  timeoutHero: { backgroundColor: '#F4E7CD' },
  feedbackChip: { color: '#753E2E', backgroundColor: '#FFFCF6', fontSize: 12, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, overflow: 'hidden' },
  feedbackMark: { color: '#36513A', fontSize: 42, lineHeight: 52, fontWeight: '700' },
  feedbackTitle: { color: '#35241E', fontSize: 26, lineHeight: 35, fontWeight: '800' },
  feedbackDescription: { color: '#6F5246', fontSize: 14, lineHeight: 22, textAlign: 'center' },
  feedbackQuestion: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, padding: 16, gap: 9 },
  feedbackPrompt: { color: '#35241E', fontSize: 16, lineHeight: 24, fontWeight: '700' },
  answerLabel: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  answerText: { color: '#35241E', fontSize: 15, lineHeight: 23, fontWeight: '600' },
  correctAnswer: { backgroundColor: '#E5EDDF', borderRadius: 10, padding: 10, gap: 4 },
  actualLabel: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  actualText: { color: '#35241E', fontSize: 15, lineHeight: 23 },
  endHero: { backgroundColor: '#FBE6D9', borderRadius: 24, padding: 16, gap: 8 },
  endChip: { alignSelf: 'flex-start', backgroundColor: '#FFFCF6', color: '#753E2E', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: '700' },
  endTitle: { color: '#35241E', fontSize: 25, lineHeight: 34, fontWeight: '800' },
  endDescription: { color: '#6F5246', fontSize: 14, lineHeight: 22 },
  endArt: { width: 220, height: 120, alignSelf: 'center' },
  endPartner: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 16, padding: 12 },
});
