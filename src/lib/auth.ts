import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Browser from 'expo-web-browser';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const web = Platform.OS === 'web';
const nativeRedirect = 'maeumondo://auth/callback';
export const expoGo = !web && Constants.executionEnvironment === 'storeClient';

export const client = url && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  key?.startsWith('sb_publishable_') ? createClient(url, key, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: web,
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

export async function login() {
  if (!client || !url || !key || expoGo) throw new Error('setup');
  if (web) {
    const { error } = await client.auth.signInWithOAuth({
      provider: 'kakao', options: { redirectTo: window.location.origin + '/' },
    });
    if (error) throw error;
    return true;
  }

  // Native PKCE S256. Keep the verifier in memory until this browser session returns.
  const verifier = Array.from(await Crypto.getRandomBytesAsync(32),
    b => b.toString(16).padStart(2, '0')).join('');
  const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,
    verifier, { encoding: Crypto.CryptoEncoding.BASE64 });
  const params = new URLSearchParams({
    provider: 'kakao', redirect_to: nativeRedirect, code_challenge_method: 's256',
    code_challenge: challenge.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  });
  const result = await Browser.openAuthSessionAsync(url + '/auth/v1/authorize?' + params, nativeRedirect);
  if (result.type !== 'success') return false;
  const callback = new URL(result.url);
  if (result.url.split('?')[0] !== nativeRedirect) throw new Error('redirect');
  if (callback.searchParams.get('error') === 'access_denied') return false;
  const code = callback.searchParams.get('code');
  if (!code || callback.searchParams.has('error')) throw new Error('callback');
  const response = await fetch(url + '/auth/v1/token?grant_type=pkce', {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
  });
  if (!response.ok) throw new Error('exchange');
  const { access_token, refresh_token } = await response.json();
  if (!access_token || !refresh_token) throw new Error('session');
  const { error } = await client.auth.setSession({ access_token, refresh_token });
  if (error) throw error;
  return true;
}
