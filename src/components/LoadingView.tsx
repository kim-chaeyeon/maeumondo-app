import { Image, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/colors';

export function LoadingView({ fullScreen = false }: { fullScreen?: boolean }) {
  return <View style={[styles.container, fullScreen && styles.fullScreen]} accessibilityLabel="로딩 중">
    <Image source={require('../../assets/figma/loading-spinner.gif')} resizeMode="contain" style={styles.image} />
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fullScreen: { backgroundColor: colors.background },
  image: { width: 180, height: 180 },
});
