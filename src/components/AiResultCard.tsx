import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { requestAi, type AiRequest } from '@/lib/ai';
import { colors } from '@/theme/colors';

export function AiResultCard({ request, variant }: { request: AiRequest; variant: 'interpret' | 'review' }) {
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify(request);
  useEffect(() => {
    let active = true;
    setResult(''); setError('');
    void requestAi(JSON.parse(requestKey)).then(value => { if (active) setResult(value); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [requestKey, attempt]);
  const interpretation = variant === 'interpret';
  return <View style={[styles.card, interpretation && styles.green]}>
    <Text style={[styles.title, interpretation && styles.greenText]}>✦  {interpretation ? 'AI 다정한 통역' : 'AI 게임 총평'}</Text>
    {result ? <Text style={[styles.body, !interpretation && styles.reviewBody]}>{result}</Text> : error ? <><Text style={styles.body}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setAttempt(v => v + 1)} style={styles.retry}><Text style={styles.title}>다시 시도하기</Text></Pressable></> : <ContentSkeleton variant="summary" />}
    <Text style={[styles.note, interpretation && styles.greenText]}>{interpretation ? '답변을 바탕으로 만든 AI 해석이에요.' : '가족 문답을 바탕으로 AI가 작성했어요. 참고용으로 읽어 주세요.'}</Text>
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.selectionCard, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, gap: 5 },
  green: { backgroundColor: colors.interpretationCard, borderWidth: 0, borderRadius: 17, padding: 13 },
  greenText: { color: colors.interpretationText },
  title: { color: colors.inviteText, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  body: { color: colors.bodyText, fontSize: 14, lineHeight: 23 },
  reviewBody: { fontSize: 15 },
  note: { color: colors.secondaryText, fontSize: 12, lineHeight: 19 },
  retry: { alignSelf: 'flex-start', paddingVertical: 10 },
});
