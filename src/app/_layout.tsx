import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/theme/colors';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { MotionProvider, useMotionPreferences } from '@/components/MotionProvider';
import { FontSizeProvider } from '@/components/FontSize';

function AppStack() {
  const { reduced } = useMotionPreferences();
  return <Stack screenOptions={{ headerShown: false, animation: reduced ? 'none' : undefined, contentStyle: { backgroundColor: colors.background } }}>
    {['notifications', 'exam-ticket-preview', 'poke'].map(name => <Stack.Screen key={name} name={name} options={{ presentation: 'transparentModal', animation: reduced ? 'none' : 'fade', contentStyle: { backgroundColor: 'transparent' } }} />)}
  </Stack>;
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    // Text editors keep their existing field/card border and caret; avoid an inner focus box.
    // Preserve keyboard focus outlines on buttons, links and other non-text controls.
    style.textContent = `
      *:focus-visible{outline:3px solid #35241E;outline-offset:0}
      :is(textarea,input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"]):not([type="image"]):not([type="hidden"]),[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"]):focus{outline:none}
      ::selection{background:#FCE5DA;color:#34241E}
    `;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
  return (
    <FontSizeProvider>
      <StatusBar style="dark" />
      <View style={Platform.OS === 'web' ? styles.webDevice : styles.nativeRoot}>
        <MotionProvider><AppStack /></MotionProvider>
      </View>
    </FontSizeProvider>
  );
}

const styles = StyleSheet.create({
  nativeRoot: { flex: 1 },
  webDevice: { flex: 1, width: '100%', maxWidth: 393, maxHeight: 852, alignSelf: 'center' },
});
