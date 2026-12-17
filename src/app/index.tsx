import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';

export default function StartScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image source={require('../../assets/figma/logo-start.png')}
            accessibilityLabel="마음온도" accessible resizeMode="contain" style={styles.logo} />
          <Text accessibilityRole="header" style={styles.title}>{'우리가 서로를\n알아가는 시간'}</Text>
          <Image source={require('../../assets/figma/characters/holding-hands.png')}
            resizeMode="contain" style={styles.family} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  hero: { width: '100%', maxWidth: 360, alignItems: 'center', gap: 10 },
  logo: { width: '75%', aspectRatio: 242 / 112 },
  title: { color: colors.introText, textAlign: 'center', fontSize: 31, lineHeight: 38, fontWeight: '700' },
  family: { width: '100%', aspectRatio: 324 / 230 },
});
