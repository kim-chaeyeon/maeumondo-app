import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Browser from 'expo-web-browser';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const kakaoKey = process.env.EXPO_PUBLIC_KAKAO_REST_API_KEY?.trim();
const web = Platform.OS === 'web';
const nativeRedirect = 'maeumondo://auth/callback';
const hostedWeb = 'maeumondo-family-invite.smartoffer256.chatgpt.site';
const stateKey = 'maeumondo-kakao-state';
export const expoGo = !web && Constants.executionEnvironment === 'storeClient';

export const client = url && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  key?.startsWith('sb_publishable_') ? createClient(url, key, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: false,
      persistSession: true,
      autoRefreshToken: true,
      storage: web ? undefined : {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      },
    },
  }) : null;

export function watchRefresh() {
  if (!client || web) return;
  const auth = client.auth;
  const sub = AppState.addEventListener('change', state => {
    if (state === 'active') auth.startAutoRefresh();
    else auth.stopAutoRefresh();
  });
  return () => sub.remove();
}

async function finishLogin(fragment: string, expectedState: string) {
  if (!client) throw new Error('setup');
  const params = new URLSearchParams(fragment.replace(/^#/, ''));
  if (params.get('state') !== expectedState) throw new Error('state');
  const token = params.get('id_token');
  if (!token) throw new Error(params.get('error') || 'token');
  const { error } = await client.auth.signInWithIdToken({ provider: 'kakao', token });
  if (error) throw error;
}

export async function completeWebLogin() {
  const expectedState = window.sessionStorage.getItem(stateKey);
  window.sessionStorage.removeItem(stateKey);
  const fragment = window.location.hash;
  window.history.replaceState({}, '', window.location.pathname);
  if (!expectedState) throw new Error('state');
  await finishLogin(fragment, expectedState);
}

export async function login() {
  if (!client || !url || !kakaoKey || expoGo) throw new Error('setup');
  const state = Array.from(await Crypto.getRandomBytesAsync(24),
    b => b.toString(16).padStart(2, '0')).join('');
  const destination = web ? (window.location.hostname === hostedWeb ? 'site' : 'web') : 'native';
  const callback = url + '/functions/v1/kakao-oidc';
  const params = new URLSearchParams({
    response_type: 'code', client_id: kakaoKey, redirect_uri: callback,
    scope: 'openid', prompt: 'login', state: destination + '.' + state,
  });
  const authUrl = 'https://kauth.kakao.com/oauth/authorize?' + params;
  if (web) {
    window.sessionStorage.setItem(stateKey, destination + '.' + state);
    window.location.assign(authUrl);
    return true;
  }
  const result = await Browser.openAuthSessionAsync(authUrl, nativeRedirect);
  if (result.type !== 'success') return false;
  if (result.url.split(/[?#]/)[0] !== nativeRedirect) throw new Error('redirect');
  await finishLogin(new URL(result.url).hash, destination + '.' + state);
  return true;
}
