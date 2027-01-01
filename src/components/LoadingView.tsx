import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { useMotionPreferences } from '@/components/MotionProvider';
import { colors } from '@/theme/colors';

export function LoadingView({ fullScreen = false, size = 180 }: { fullScreen?: boolean; size?: number }) {
  const { reduced } = useMotionPreferences();
  return <View style={[styles.container, fullScreen && styles.fullScreen]} accessibilityLabel="로딩 중" accessibilityState={{ busy: true }}>
    {reduced ? <View style={[styles.still, { width: size, height: size }]}>
      <Image source={require('../../assets/figma/logo-default.png')} resizeMode="contain" accessible={false} style={{ width: size, height: size * 0.55 }} />
      <Text style={styles.label}>로딩 중</Text>
    </View> : <Image source={require('../../assets/figma/loading-spinner.gif')} resizeMode="contain" style={{ width: size, height: size }} />}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fullScreen: { backgroundColor: colors.background },
  still: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  label: { color: colors.secondaryText, fontSize: 14 },
});
