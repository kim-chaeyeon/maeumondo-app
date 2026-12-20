import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View, type ImageProps, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { client } from '@/lib/auth';

type Props = { uri: string; storagePath?: string; style: StyleProp<ViewStyle>; resizeMode?: ImageProps['resizeMode']; compact?: boolean; onReady?: (ready: boolean) => void };
/** Stable file identity keeps a loaded photo visible when its signed URL changes. */
export function PhotoImage(props: Props) { return <PhotoRequest key={props.storagePath || props.uri} {...props} />; }
function PhotoRequest({ uri, storagePath, style, resizeMode = 'cover', compact = false, onReady }: Props) {
  const [source, setSource] = useState(uri);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const active = useRef(true);
  const retrying = useRef(false);
  const notify = useRef(onReady); notify.current = onReady;
  useEffect(() => { active.current = true; notify.current?.(false); return () => { active.current = false; }; }, []);
  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(() => { if (active.current) { setState('error'); notify.current?.(false); } }, 20000);
    return () => clearTimeout(timer);
  }, [state, attempt, source]);
  const finish = (ready: boolean) => { if (active.current) { setState(ready ? 'ready' : 'error'); notify.current?.(ready); } };
  const retry = async () => {
    if (retrying.current) return;
    retrying.current = true; setState('loading'); notify.current?.(false);
    try {
      if (storagePath && client) {
        const { data, error } = await client.storage.from('answer-media').createSignedUrl(storagePath, 3600);
        if (error || !data?.signedUrl) throw new Error('사진 주소를 갱신하지 못했어요.');
        if (active.current) setSource(data.signedUrl);
      }
      if (active.current) setAttempt(value => value + 1);
    } catch { finish(false); }
    finally { retrying.current = false; }
  };
  return <View style={[styles.frame, style]}>
    <Image key={`${source}:${attempt}`} source={{ uri: source }} resizeMode={resizeMode} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: state === 'ready' ? 1 : 0 }]} onLoad={() => finish(true)} onError={() => finish(false)} accessibilityLabel="첨부 사진" />
    {state === 'loading' && <View pointerEvents="none" style={StyleSheet.absoluteFill}><ContentSkeleton variant="photo" immediate /></View>}
    {state === 'error' && (compact ? <View style={styles.error}><Text accessibilityLabel="사진을 불러오지 못했어요" style={styles.small}>!</Text></View> : <View style={styles.error}><Text style={styles.message}>사진을 불러오지 못했어요.</Text><Pressable accessibilityRole="button" accessibilityLabel="사진 다시 불러오기" onPress={() => void retry()} style={styles.retry}><Text style={styles.label}>다시 불러오기</Text></Pressable></View>)}
  </View>;
}
const styles = StyleSheet.create({ frame: { overflow: 'hidden', backgroundColor: '#F0E3D5' }, error: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 6 }, message: { color: '#6F5246', fontSize: 13, textAlign: 'center' }, retry: { minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFFCF6' }, label: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, small: { color: '#753E2E', fontSize: 16 } });
