import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { LoadingView } from '@/components/LoadingView';
import { getMyFamily, type Family } from '@/lib/family';
import { changeChallenge, createChallenge, examError, getExamState, submitRound, type ExamFeedback, type ExamState } from '@/lib/exam';
import { colors } from '@/theme/colors';

const icons = { home: require('../../assets/figma/home/home.png'), photo: require('../../assets/figma/home/photo.png'), sheet: require('../../assets/figma/home/sheet.png'), user: require('../../assets/figma/home/user.png') };
const art = require('../../assets/figma/characters/holding-hands.png');
const ticketArt = require('../../assets/figma/exam/ticket.png');
export default function ExamScreen() {
  const insets = useSafeAreaInsets();
  const [family, setFamily] = useState<Family | null>(null);
  const [state, setState] = useState<ExamState | null>(null);
  const [feedback, setFeedback] = useState<ExamFeedback | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitLock = useRef(false);
  const load = useCallback(async () => {
    try {
      const [f, next] = await Promise.all([getMyFamily(), getExamState()]);
      if (!f || f.status !== 'connected') return router.replace('/home');
      setFamily(f); setState(next); setError('');
      if (next.status === 'playing') setSelected(null);
    } catch (e) { setError(examError(e)); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => {
    if (!state || !['pending','waiting_result'].includes(state.status)) return;
    const timer = setInterval(() => { void load(); }, 5000);
    return () => clearInterval(timer);
  }, [state?.status, state?.id, load]);
  const submit = useCallback(async (index: number | null) => {
    if (!state?.id || !state.round || submitLock.current) return;
    submitLock.current = true; setBusy(true); setError('');
    try { setFeedback(await submitRound(state.id, state.round, index)); }
    catch (e) { setError(examError(e)); }
    finally { setBusy(false); submitLock.current = false; }
  }, [state]);
  useEffect(() => {
    if (state?.status !== 'playing' || !state.deadline || feedback) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((new Date(state.deadline!).getTime() - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) void submit(null);
    };
    tick(); const timer = setInterval(tick, 250); return () => clearInterval(timer);
  }, [state?.status, state?.deadline, state?.id, feedback, submit]);
  const act = async (action: 'create' | 'accept' | 'cancel' | 'decline') => {
    if (busy) return; setBusy(true); setError('');
    try { if (action === 'create') await createChallenge(); else if (state?.id) await changeChallenge(state.id, action); await load(); }
    catch (e) { setError(examError(e)); }
    finally { setBusy(false); }
  };
  const partner = family?.nickname_for_partner || '가족';
  const mine = family?.partner_nickname_for_me || '나';
  return <SafeAreaView style={styles.safe} edges={['top','left','right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" onPress={() => router.replace('/home')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>가족 능력 고사</Text><View style={styles.back} /></View>
    {!state || !family ? error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>다시 시도하기</Text></Pressable></View> : <LoadingView /> : <>
      <ScrollView contentContainerStyle={styles.content}>
        {['idle','cancelled','declined','expired'].includes(state.status) && <>
          {state.status !== 'idle' && <View style={styles.notice}><Text style={styles.noticeTitle}>{state.status === 'expired' ? '도전장 만료' : state.status === 'cancelled' ? '도전 취소 완료' : '도전 거절'}</Text><Text style={styles.detail}>{state.status === 'expired' ? '이 도전장은 만료됐어요. 새 도전장을 보낼 수 있어요.' : '원할 때 다시 도전할 수 있어요.'}</Text></View>}
          <View style={styles.hero}><Text style={styles.chip}>티켓 {state.tickets || 0}장 보유</Text><View style={styles.artBox}><Image source={ticketArt} resizeMode="contain" style={styles.art} /></View><Text style={styles.heroTitle}>가족 능력 고사</Text><Text style={styles.detail}>서로가 남긴 문답으로 만든 퀴즈예요.</Text></View>
          <View style={styles.card}><Text style={styles.cardTitle}>도전을 보낼 가족</Text><Text style={styles.partner}>{partner}</Text><View style={styles.stats}><Text style={styles.stat}>3{`\n`}라운드</Text><Text style={styles.stat}>4{`\n`}선택지</Text><Text style={styles.stat}>20초{`\n`}문제당</Text></View></View>
          <Text style={styles.hint}>상대가 수락하면 함께 퀴즈를 시작해요.</Text>
          {(state.tickets || 0) < 1 && <Text style={styles.hint}>함께 끝낸 문답 {state.completed_questions || 0}개 · 5개마다 티켓 1장</Text>}
        </>}
        {state.status === 'pending' && <><View style={styles.hero}><Text style={styles.chip}>{state.mine ? '✓ 도전장 전송 완료' : '도전장 도착'}</Text><Image source={art} resizeMode="contain" style={styles.art} /><Text style={styles.heroTitle}>{state.mine ? '수락을 기다리고 있어요' : '도전장이 도착했어요'}</Text><Text style={styles.detail}>{state.mine ? `${partner}에게 도전장을 보냈어요.` : `${partner}과 3라운드를 풀어요.`}</Text></View><View style={styles.card}><Text style={styles.cardTitle}>{mine} · {state.mine ? '신청 완료' : '수락 대기'}</Text><Text style={styles.partner}>{partner}</Text><Text style={styles.detail}>문제당 20초 · 선택지 4개</Text></View><Text style={styles.hint}>{state.mine ? '홈으로 돌아가도 도전은 유지돼요.' : '수락하면 바로 첫 문제가 시작돼요.'}</Text></>}
        {state.status === 'playing' && (feedback ? <><Text style={styles.progress}>{feedback.round} / 3라운드 · 답안 공개</Text><View style={styles.hero}><Text style={styles.mark}>{feedback.timed_out ? '⌛' : feedback.correct ? '✓' : '×'}</Text><Text style={styles.heroTitle}>{feedback.timed_out ? '답변 시간이 끝났어요' : feedback.correct ? '정답이에요!' : '오답이에요'}</Text><Text style={styles.detail}>{feedback.timed_out ? '이번 문제는 미응답으로 기록돼요.' : feedback.correct ? '가족의 기억을 정확히 맞혔어요.' : '괜찮아요. 가족의 새 이야기를 알게 됐어요.'}</Text></View><View style={styles.card}><Text style={styles.cardTitle}>{feedback.prompt}</Text>{feedback.selected_index !== null && <Text style={styles.detail}>내가 고른 답 · {state.options?.[feedback.selected_index]}</Text>}<Text style={styles.correct}>정답 · {feedback.correct_option}</Text><Text style={styles.cardTitle}>{partner}의 실제 답변</Text><Text style={styles.detail}>“{feedback.actual_answer}”</Text></View></> : <><Text style={styles.progress}>전체 3라운드 중 {state.round}라운드</Text><Text style={styles.time}>남은 시간 {seconds}초</Text><View style={styles.hero}><Text style={styles.chip}>문제 {String(state.round).padStart(2,'0')}</Text><Text style={styles.heroTitle}>{partner}은(는) 이 질문에 뭐라고 답했을까요?</Text><Text style={styles.detail}>{state.prompt}</Text></View>{state.options?.map((option, index) => <Pressable key={index} accessibilityRole="radio" accessibilityState={{ selected: selected === index }} onPress={() => setSelected(index)} style={[styles.option, selected === index && styles.optionSelected]}><Text style={styles.optionNumber}>{index + 1}</Text><Text style={styles.optionText}>{option}</Text><Text style={styles.optionText}>{selected === index ? '✓' : '○'}</Text></Pressable>)}<Text style={styles.hint}>제출하기 전까지 답을 바꿀 수 있어요.</Text></>)}
        {['waiting_result','completed'].includes(state.status) && <><View style={styles.hero}><Text style={styles.chip}>3라운드 완료</Text><Image source={art} resizeMode="contain" style={styles.art} /><Text style={styles.heroTitle}>{state.status === 'completed' ? '함께 풀어서 더 즐거웠어요!' : '가족의 답변을 기다리고 있어요'}</Text></View><View style={styles.card}><Text style={styles.partner}>{mine} · {state.my_score} / 3</Text>{state.status === 'completed' && <Text style={styles.partner}>{partner} · {state.partner_score} / 3</Text>}{state.status === 'completed' && <><Text style={styles.cardTitle}>가족 칭호 획득</Text><Text style={styles.correct}>{state.title}</Text></>}</View></>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      </ScrollView>
      {['idle','cancelled','declined','expired'].includes(state.status) && <Pressable accessibilityRole="button" disabled={busy || !state.tickets} onPress={() => void act('create')} style={[styles.primary, !state.tickets && styles.disabled]}><Text style={styles.primaryText}>{busy ? '처리 중...' : '도전장 보내기'}</Text></Pressable>}
      {state.status === 'pending' && (state.mine ? <><Pressable style={styles.primary} onPress={() => router.replace('/home')}><Text style={styles.primaryText}>홈으로 가기</Text></Pressable><Pressable style={styles.secondary} disabled={busy} onPress={() => void act('cancel')}><Text style={styles.secondaryText}>도전 취소</Text></Pressable></> : <><Pressable style={styles.primary} disabled={busy} onPress={() => void act('accept')}><Text style={styles.primaryText}>수락하고 시작하기</Text></Pressable><Pressable style={styles.secondary} disabled={busy} onPress={() => void act('decline')}><Text style={styles.secondaryText}>나중에 할래요</Text></Pressable></>)}
      {state.status === 'playing' && <Pressable style={[styles.primary, !feedback && selected === null && styles.disabled]} disabled={busy || (!feedback && selected === null)} onPress={() => feedback ? (setFeedback(null), void load()) : void submit(selected)}><Text style={styles.primaryText}>{feedback ? feedback.round === 3 ? '결과 확인하기' : `${feedback.round + 1}라운드 시작하기` : `${state.round}번 답안 제출하기`}</Text></Pressable>}
      {state.status === 'completed' && (state.tickets || 0) > 0 && <Pressable style={styles.primary} disabled={busy} onPress={() => void act('create')}><Text style={styles.primaryText}>재대결 신청하기</Text></Pressable>}
      {['completed','waiting_result'].includes(state.status) && <Pressable style={state.status === 'completed' && (state.tickets || 0) > 0 ? styles.secondary : styles.primary} onPress={() => router.replace('/home')}><Text style={styles.primaryText}>홈으로 돌아가기</Text></Pressable>}
      {['idle','cancelled','declined','expired'].includes(state.status) && <View style={[styles.tabBar,{paddingBottom:Math.max(insets.bottom,12)}]}>{Object.entries(icons).map(([key,icon]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected:key==='sheet' }} onPress={() => key==='home'?router.replace('/home'):key==='photo'?router.push('/memories'):key==='user'?router.push('/my'):undefined} style={styles.tab}><Image source={icon} style={styles.tabIcon} /><Text style={styles.tabText}>{key==='home'?'홈':key==='photo'?'추억':key==='sheet'?'시험':'마이'}</Text></Pressable>)}</View>}
    </>}
  </View></SafeAreaView>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.background},page:{flex:1,width:'100%',maxWidth:420,alignSelf:'center'},header:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:24},back:{width:44,height:40,justifyContent:'center'},backText:{fontSize:30,color:'#35241E'},headerTitle:{fontSize:17,fontWeight:'700',color:'#35241E'},content:{paddingHorizontal:24,paddingTop:12,paddingBottom:20,gap:14},hero:{backgroundColor:'#FFFCF6',borderColor:'#E8D1C3',borderWidth:1,borderRadius:24,padding:16,alignItems:'center',gap:9},chip:{backgroundColor:'#FBE6D9',color:'#753E2E',fontSize:12,fontWeight:'700',overflow:'hidden',borderRadius:20,paddingHorizontal:12,paddingVertical:5},artBox:{width:'100%',height:140,backgroundColor:'#FBE6D9',borderRadius:17,alignItems:'center'},art:{width:203,height:134},heroTitle:{color:'#35241E',fontSize:26,lineHeight:35,fontWeight:'800',textAlign:'center'},detail:{color:'#6F5246',fontSize:15,lineHeight:22,textAlign:'center'},card:{backgroundColor:'#FFFCF6',borderColor:'#E8D1C3',borderWidth:1,borderRadius:20,padding:16,gap:12},cardTitle:{color:'#35241E',fontSize:16,fontWeight:'700'},partner:{color:'#35241E',fontSize:20,fontWeight:'800'},stats:{flexDirection:'row',justifyContent:'space-around'},stat:{color:'#753E2E',fontSize:16,lineHeight:22,fontWeight:'800',textAlign:'center'},hint:{color:'#6F5246',fontSize:13,lineHeight:20,textAlign:'center'},progress:{color:'#753E2E',fontSize:14,fontWeight:'700'},time:{color:'#C2452D',fontSize:20,fontWeight:'800'},option:{minHeight:65,borderRadius:15,borderWidth:1,borderColor:'#E8D1C3',backgroundColor:'#FFFCF6',flexDirection:'row',alignItems:'center',gap:12,padding:12},optionSelected:{borderColor:'#FA7959',backgroundColor:'#FBE6D9'},optionNumber:{color:'#C2452D',fontSize:18,fontWeight:'800'},optionText:{flexShrink:1,color:'#35241E',fontSize:15,lineHeight:22,fontWeight:'700'},mark:{fontSize:44,color:'#C2452D',fontWeight:'800'},correct:{color:'#375841',fontSize:16,fontWeight:'800'},notice:{backgroundColor:'#FBE6D9',borderRadius:20,padding:16,gap:8},noticeTitle:{color:'#753E2E',fontSize:18,fontWeight:'800'},error:{color:'#C2452D',fontSize:13,lineHeight:20,textAlign:'center'},link:{color:'#753E2E',fontSize:14,fontWeight:'700'},center:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:14},primary:{backgroundColor:'#FA7959',borderRadius:15,minHeight:52,marginHorizontal:24,marginBottom:10,alignItems:'center',justifyContent:'center'},primaryText:{color:'#35241E',fontSize:16,fontWeight:'800'},disabled:{opacity:0.5},secondary:{backgroundColor:'#FFFCF6',borderRadius:15,borderColor:'#E8D1C3',borderWidth:1,minHeight:48,marginHorizontal:24,marginBottom:12,alignItems:'center',justifyContent:'center'},secondaryText:{color:'#753E2E',fontSize:15,fontWeight:'700'},tabBar:{minHeight:72,borderTopWidth:1,borderTopColor:'#DDD0BE',backgroundColor:'#FFFAF1',flexDirection:'row',paddingHorizontal:12,paddingTop:4},tab:{flex:1,alignItems:'center',justifyContent:'center',gap:3},tabIcon:{width:21,height:21},tabText:{color:'#6F5246',fontSize:11}});
