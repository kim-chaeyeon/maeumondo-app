import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';

/** Static placeholders avoid motion discomfort and a flash on fast requests. */
export function ContentSkeleton({ variant = 'list' }: { variant?: 'home' | 'list' }) {
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const delay = setTimeout(() => setVisible(true), 250);
    const explanation = setTimeout(() => setSlow(true), 3000);
    return () => { clearTimeout(delay); clearTimeout(explanation); };
  }, []);
  return <View style={[styles.root, variant === 'home' && styles.home]} accessibilityLabel="내용을 불러오는 중" accessibilityState={{ busy: true }}>
    {visible && <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.stack}>
      {variant === 'home' && <View style={[styles.line, { width: 110, height: 30 }]} />}
      {Array.from({ length: variant === 'home' ? 3 : 5 }, (_, i) => <View key={i} style={[styles.card, variant === 'home' && i === 1 && { height: 230 }]}>
        <View style={[styles.line, { width: i % 2 ? '65%' : '82%' }]} />
        <View style={[styles.line, { width: i % 2 ? '42%' : '54%', height: 10 }]} />
      </View>)}
    </View>}
    {slow && <Text accessibilityLiveRegion="polite" style={styles.explanation}>저장된 내용을 불러오고 있어요. 잠시만 기다려 주세요.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  root: { minHeight: 380, width: '100%' }, home: { maxWidth: 420, alignSelf: 'center', padding: 24 },
  stack: { gap: 14 }, card: { height: 70, padding: 14, gap: 12, borderRadius: 14, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1 },
  line: { height: 14, borderRadius: 7, backgroundColor: '#F0E3D5' },
  explanation: { color: '#6F5246', fontSize: 13, lineHeight: 21, marginTop: 16, textAlign: 'center' },
});
