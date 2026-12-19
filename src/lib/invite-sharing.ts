import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

const jsKey = process.env.EXPO_PUBLIC_KAKAO_JS_KEY?.trim();
const inviteBase = 'https://maeumondo-family-invite.smartoffer256.chatgpt.site/';
const sdkUrl = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
const sdkIntegrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';

type KakaoSdk = {
  isInitialized: () => boolean;
  init: (key: string) => void;
  Share: { sendDefault: (options: {
    objectType: 'text'; text: string;
    link: { webUrl: string; mobileWebUrl: string };
    buttonTitle: string;
  }) => void };
};

declare global { interface Window { Kakao?: KakaoSdk } }

let sdkLoading: Promise<void> | null = null;

export function prepareKakaoShare(): Promise<void> {
  if (Platform.OS !== 'web') return Promise.resolve();
  if (!jsKey) return Promise.reject(new Error('missing Kakao JavaScript key'));
  if (window.Kakao) {
    if (!window.Kakao.isInitialized()) window.Kakao.init(jsKey);
    return Promise.resolve();
  }
  if (!sdkLoading) sdkLoading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = sdkUrl;
    script.integrity = sdkIntegrity;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      if (!window.Kakao) return reject(new Error('Kakao SDK unavailable'));
      if (!window.Kakao.isInitialized()) window.Kakao.init(jsKey);
      resolve();
    };
    script.onerror = () => { sdkLoading = null; script.remove(); reject(new Error('Kakao SDK load failed')); };
    document.head.appendChild(script);
  });
  return sdkLoading;
}

export async function copyInviteCode(code: string) {
  await Clipboard.setStringAsync(code);
}

export async function shareInviteCode(code: string) {
  const link = `${inviteBase}?code=${encodeURIComponent(code)}`;
  const message = `마음온도 가족 초대\n초대 코드: ${code}\n아래 링크를 열거나 앱에서 코드를 입력해 주세요.\n${link}`;
  if (Platform.OS === 'web') {
    await prepareKakaoShare();
    window.Kakao!.Share.sendDefault({
      objectType: 'text',
      text: `마음온도 가족 초대\n초대 코드: ${code}\n앱에서 코드를 입력해 주세요.`,
      link: { webUrl: link, mobileWebUrl: link },
      buttonTitle: '초대장 열기',
    });
    return;
  }
  await Share.share({ message });
}

export async function sharePokeMessage(message: string) {
  const text = `마음온도에서 가족이 응원을 보냈어요.\n${message}`;
  if (Platform.OS === 'web') {
    await prepareKakaoShare();
    window.Kakao!.Share.sendDefault({ objectType: 'text', text, link: { webUrl: inviteBase, mobileWebUrl: inviteBase }, buttonTitle: '마음온도 열기' });
    return;
  }
  await Share.share({ message: `${text}\n${inviteBase}` });
}

export async function shareApologyMessage(message: string) {
  if (Platform.OS === 'web') {
    await prepareKakaoShare();
    window.Kakao!.Share.sendDefault({
      objectType: 'text', text: message,
      link: { webUrl: inviteBase, mobileWebUrl: inviteBase },
      buttonTitle: '마음온도 열기',
    });
    return;
  }
  await Share.share({ message });
}

export async function shareReconnectRequest(code: string) {
 const link = `${inviteBase.replace(/\/$/, '')}/reconnect?code=${encodeURIComponent(code)}`;
 const text = '마음온도에서 가족이 재연결을 요청했어요. 수락하면 예전 기록과 함께 다시 연결돼요.';
 if (Platform.OS === 'web') { await prepareKakaoShare(); window.Kakao!.Share.sendDefault({ objectType: 'text', text, link: {webUrl:link,mobileWebUrl:link},buttonTitle:'재연결 요청 확인' }); return; }
 await Share.share({message:`${text}\n${link}`});
}
