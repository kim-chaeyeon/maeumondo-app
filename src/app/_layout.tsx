import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/theme/colors';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { FontSizeProvider } from '@/components/FontSize';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    style.textContent = '*:focus,*:focus-visible{outline:none!important;box-shadow:none!important}::selection{background:#FCE5DA;color:#34241E}';
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
  return (
    <FontSizeProvider>
      <StatusBar style="dark" />
      <View style={Platform.OS === 'web' ? styles.webDevice : styles.nativeRoot}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="notifications" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="exam-ticket-preview" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="poke" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
      </View>
    </FontSizeProvider>
  );
}

const styles = StyleSheet.create({
  nativeRoot: { flex: 1 },
  webDevice: { flex: 1, width: '100%', maxWidth: 393, maxHeight: 852, alignSelf: 'center' },
});
