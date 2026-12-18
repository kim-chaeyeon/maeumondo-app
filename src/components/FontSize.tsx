import { createContext, forwardRef, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type FontSize = 'normal' | 'large';
const key = 'maeumondo-font-size';
const FontSizeContext = createContext<{ size: FontSize; setSize: (size: FontSize) => Promise<void> }>({ size: 'normal', setSize: async () => {} });

export function FontSizeProvider({ children }: { children: ReactNode }) {
  const [size, update] = useState<FontSize>('normal');
  useEffect(() => {
    let active = true;
    const read = async () => {
      try {
        const saved = Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : await SecureStore.getItemAsync(key);
        if (active && saved === 'large') update('large');
      } catch { /* 기기 저장소가 차단돼도 기본 크기로 계속 사용 */ }
    };
    void read();
    return () => { active = false; };
  }, []);
  const value = useMemo(() => ({ size, setSize: async (next: FontSize) => {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, next);
    else await SecureStore.setItemAsync(key, next);
    update(next);
  } }), [size]);
  return <FontSizeContext.Provider value={value}>{children}</FontSizeContext.Provider>;
}

export const useFontSize = () => useContext(FontSizeContext);

function scaledStyle(style: TextProps['style'], size: FontSize) {
  if (size === 'normal') return style;
  const flat = StyleSheet.flatten(style);
  if (!flat) return style;
  return [style, { fontSize: typeof flat.fontSize === 'number' ? flat.fontSize * 1.25 : 20,
    lineHeight: typeof flat.lineHeight === 'number' ? flat.lineHeight * 1.25 : undefined }];
}

export function AppText({ style, ...props }: TextProps) {
  const { size } = useFontSize();
  return <NativeText {...props} style={scaledStyle(style, size)} />;
}

export const AppTextInput = forwardRef<React.ElementRef<typeof NativeTextInput>, TextInputProps>(function AppTextInput({ style, ...props }, ref) {
  const { size } = useFontSize();
  return <NativeTextInput {...props} ref={ref} style={scaledStyle(style, size)} />;
});
