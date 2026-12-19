import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { LoadingView } from '@/components/LoadingView';
import { getMyTitles } from '@/lib/exam';
import { colors } from '@/theme/colors';

export default function TitlesScreen() {
  const [items, setItems] = useState<{ title: string; earned_at: string }[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => { try { setItems(await getMyTitles()); setError(''); } catch { setError('칭호를 불러오지 못했어요.'); } }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <SafeAreaView style={styles.safe} edges={['top','left','right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" onPress={() => router.replace('/my')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>획득한 가족 칭호</Text><View style={styles.back} /></View>
    {items ? <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>함께 쌓은 우리 가족의 칭호</Text>{items.length ? items.map((item, index) => <View key={`${item.earned_at}-${index}`} style={styles.card}><Text style={styles.crown}>👑</Text><View><Text style={styles.name}>{item.title}</Text><Text style={styles.date}>{new Date(item.earned_at).toLocaleDateString('ko-KR')} 획득</Text></View></View>) : <View style={styles.empty}><Text style={styles.crown}>👑</Text><Text style={styles.name}>아직 획득한 칭호가 없어요</Text><Text style={styles.date}>가족 능력 고사를 함께 풀면 칭호를 받을 수 있어요.</Text><Pressable style={styles.button} onPress={() => router.push('/exam')}><Text style={styles.buttonText}>가족 능력 고사 보기</Text></Pressable></View>}</ScrollView> : error ? <View style={styles.center}><Text style={styles.date}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.name}>다시 시도하기</Text></Pressable></View> : <LoadingView />}
  </View></SafeAreaView>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.background},page:{flex:1,width:'100%',maxWidth:420,alignSelf:'center'},header:{height:54,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20},back:{width:44,height:44,justifyContent:'center'},backText:{color:'#35241E',fontSize:30},title:{color:'#35241E',fontSize:17,fontWeight:'700'},content:{padding:24,gap:14},heading:{color:'#35241E',fontSize:21,fontWeight:'800'},card:{backgroundColor:'#FFFCF6',borderWidth:1,borderColor:'#E8D1C3',borderRadius:17,padding:18,flexDirection:'row',alignItems:'center',gap:15},crown:{fontSize:38},name:{color:'#35241E',fontSize:17,fontWeight:'800'},date:{color:'#6F5246',fontSize:13,lineHeight:21},empty:{backgroundColor:'#FFFCF6',borderWidth:1,borderColor:'#E8D1C3',borderRadius:20,padding:22,gap:14,alignItems:'center'},button:{marginTop:8,backgroundColor:'#FA7959',borderRadius:14,minHeight:50,paddingHorizontal:24,justifyContent:'center'},buttonText:{color:'#35241E',fontSize:15,fontWeight:'800'},center:{flex:1,alignItems:'center',justifyContent:'center',gap:12}});
