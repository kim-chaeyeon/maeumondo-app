import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { client } from '@/lib/auth';

export type Role = 'parent' | 'child';
export type Family = {
  family_id: string;
  status: 'pending' | 'connected' | 'closed';
  role: Role;
  nickname_for_partner: string;
  partner_role: Role | null;
  partner_nickname_for_me: string | null;
};
export type InvitePreview = {
  status: 'valid' | 'invalid' | 'expired' | 'used';
  inviter_role?: Role;
  invitee_role?: Role;
  expires_at?: string;
};
export type Invite = { family_id: string; code: string; expires_at: string };

const pendingCodeKey = 'maeumondo-pending-invite-code';
const ownCodeKey = 'maeumondo-own-invite-code';

function db() {
  if (!client) throw new Error('NOT_CONFIGURED');
  return client;
}

export function normalizeCode(value: string) {
  return value.replace(/[^0-9a-f]/gi, '').toUpperCase().slice(0, 12);
}

export function familyError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('INVITE_EXPIRED')) return '초대 코드가 만료됐어요. 가족에게 새 코드를 요청해 주세요.';
  if (message.includes('INVITE_USED')) return '이미 사용한 초대 코드예요.';
  if (message.includes('SELF_INVITE')) return '본인이 만든 초대장은 수락할 수 없어요.';
  if (message.includes('AUTH_REQUIRED') || message.includes('JWT')) return '로그인이 만료됐어요. 카카오로 다시 로그인해 주세요.';
  if (message.includes('ALREADY_IN_FAMILY')) return '이미 가족과 연결되어 있어요.';
  if (message.includes('INVALID_NICKNAME')) return '애칭을 1~20자로 입력해 주세요.';
  if (message.includes('INVITE_INVALID')) return '코드를 올바르게 입력했는지 확인해 주세요.';
  return '연결에 실패했어요. 잠시 후 다시 시도해 주세요.';
}

async function store(key: string, value: string | null) {
  if (Platform.OS === 'web') {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } else if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

async function read(key: string) {
  return Platform.OS === 'web' ? window.localStorage.getItem(key) : SecureStore.getItemAsync(key);
}

export const savePendingCode = (code: string | null) => store(pendingCodeKey, code);
export const readPendingCode = () => read(pendingCodeKey);
export const saveOwnCode = (code: string | null) => store(ownCodeKey, code);
export const readOwnCode = () => read(ownCodeKey);

export async function ensureProfile() {
  const { data: { user }, error } = await db().auth.getUser();
  if (error || !user) throw error || new Error('AUTH_REQUIRED');
  const result = await db().from('profiles').upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true });
  if (result.error) throw result.error;
}

export async function getMyFamily(includeArchived = false): Promise<Family | null> {
  const { data, error } = await db().rpc('get_my_family');
  if (error) throw error;
  if (!data && includeArchived) { const archived = await db().rpc('get_archived_family'); if (archived.error) throw archived.error; return archived.data as Family | null; }
  return data as Family | null;
}

export async function disconnectFamily() {
  const { error } = await db().rpc('disconnect_my_family');
  if (error) throw error;
  await Promise.all([saveOwnCode(null), savePendingCode(null)]);
}

export async function updatePartnerNickname(nickname: string) {
  const { error } = await db().rpc('update_my_partner_nickname', { p_nickname: nickname.trim() });
  if (error) throw error;
}

export async function createFamily(role: Role, nickname: string): Promise<Invite> {
  const { data, error } = await db().rpc('create_family_and_invite', { p_role: role, p_nickname: nickname.trim() });
  if (error) throw error;
  const invite = data as Invite;
  await saveOwnCode(invite.code);
  return invite;
}

export async function reissueInvite(): Promise<Invite> {
  const { data, error } = await db().rpc('reissue_family_invite');
  if (error) throw error;
  const invite = data as Invite;
  await saveOwnCode(invite.code);
  return invite;
}

export async function previewInvite(code: string): Promise<InvitePreview> {
  const { data, error } = await db().rpc('preview_family_invite', { p_code: normalizeCode(code) });
  if (error) throw error;
  return data as InvitePreview;
}

export async function acceptInvite(code: string, nickname: string) {
  const { data, error } = await db().rpc('accept_family_invite', {
    p_code: normalizeCode(code), p_nickname: nickname.trim(),
  });
  if (error) throw error;
  await savePendingCode(null);
  await saveOwnCode(null);
  return data as { family_id: string; role: Role };
}
