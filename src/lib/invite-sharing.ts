import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export async function copyInviteCode(code: string) {
  await Clipboard.setStringAsync(code);
}

export async function shareInviteCode(code: string) {
  const message = `마음온도에서 함께 이야기해요.\n초대 코드: ${code}\n앱에서 열기: maeumondo://invite?code=${code}`;
  if (Platform.OS === 'web') {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ text: message }); return; }
      catch (error) { if ((error as Error).name === 'AbortError') return; }
    }
    await Clipboard.setStringAsync(message);
    return;
  }
  await Share.share({ message });
}
