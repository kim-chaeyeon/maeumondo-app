import { client } from '@/lib/auth';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type TodayQuestion = {
  id: string;
  family_id: string;
  question_date: string;
  prompt: string;
  my_answered: boolean;
  partner_answered: boolean;
};
export type Answer = { id: string; question_id: string; family_id: string; author_id: string; content: string; created_at: string; updated_at: string };
export type AnswerMedia = { id: string; answer_id: string; family_id: string; owner_id: string; kind: 'photo' | 'audio'; storage_path: string; mime_type: string; caption: string | null };
export type Reaction = 'thanks' | 'funny' | 'touched';
export type AnswerReaction = { id: string; answer_id: string; actor_id: string; reaction: Reaction };
export type AnswerComment = { id: string; answer_id: string; author_id: string; content: string; created_at: string };

function db() { if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.'); return client; }
async function userId() {
  const { data, error } = await db().auth.getUser();
  if (error || !data.user) throw new Error('로그인이 필요해요.');
  return data.user.id;
}

function draftKey(questionId: string, authorId: string) { return `answer-draft-${questionId}-${authorId}`; }
export async function getAnswerDraft(questionId: string, authorId: string) {
  const key = draftKey(questionId, authorId);
  if (Platform.OS !== 'web') return SecureStore.getItemAsync(key);
  try { return globalThis.localStorage?.getItem(key) ?? null; }
  catch { return globalThis.sessionStorage?.getItem(key) ?? null; }
}
export async function setAnswerDraft(questionId: string, authorId: string, content: string | null) {
  const key = draftKey(questionId, authorId);
  if (Platform.OS === 'web') {
    try {
      if (content === null) globalThis.localStorage?.removeItem(key);
      else globalThis.localStorage?.setItem(key, content);
    } catch {
      if (content === null) globalThis.sessionStorage?.removeItem(key);
      else globalThis.sessionStorage?.setItem(key, content);
    }
  } else if (content === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, content);
}

export async function getTodayQuestion(): Promise<TodayQuestion> {
  const { data, error } = await db().rpc('get_today_question');
  if (error) throw error;
  return data as TodayQuestion;
}

export async function getVisibleAnswers(questionId: string): Promise<Answer[]> {
  const { data, error } = await db().from('answers').select('*').eq('question_id', questionId).order('created_at');
  if (error) throw error;
  return data as Answer[];
}

export async function saveAnswer(question: TodayQuestion, content: string): Promise<Answer> {
  const author_id = await userId();
  const trimmed = content.trim();
  if (!trimmed || trimmed.length > 500) throw new Error('답변을 1~500자로 입력해 주세요.');
  const { data, error } = await db().from('answers').upsert({ question_id: question.id, family_id: question.family_id, author_id, content: trimmed, updated_at: new Date().toISOString() }, { onConflict: 'question_id,author_id' }).select('*').single();
  if (error) throw error;
  return data as Answer;
}

export async function uploadAnswerMedia(answer: Answer, kind: AnswerMedia['kind'], uri: string, mimeType: string, webFile?: globalThis.File, caption = '') {
  const owner_id = await userId();
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : mimeType === 'audio/webm' ? 'webm' : mimeType === 'audio/mpeg' ? 'mp3' : mimeType === 'audio/mp4' ? 'm4a' : 'jpg';
  const path = `${answer.family_id}/${answer.id}/${Crypto.randomUUID()}.${extension}`;
  const bytes = Platform.OS === 'web' ? await (webFile ? webFile.arrayBuffer() : (await fetch(uri)).arrayBuffer()) : await new File(uri).arrayBuffer();
  if (bytes.byteLength > 10 * 1024 * 1024) throw new Error('첨부 파일은 10MB 이하로 선택해 주세요.');
  const { error: uploadError } = await db().storage.from('answer-media').upload(path, bytes, { contentType: mimeType, upsert: false });
  if (uploadError) throw uploadError;
  const { data, error } = await db().from('answer_media').insert({ answer_id: answer.id, family_id: answer.family_id, owner_id, kind, storage_path: path, mime_type: mimeType, caption: caption.trim() || null }).select('*').single();
  if (error) { await db().storage.from('answer-media').remove([path]); throw error; }
  return data as AnswerMedia;
}

export async function getAnswerMedia(answerIds: string[]): Promise<(AnswerMedia & { url: string })[]> {
  if (!answerIds.length) return [];
  const { data, error } = await db().from('answer_media').select('*').in('answer_id', answerIds);
  if (error) throw error;
  const rows = data as AnswerMedia[];
  if (!rows.length) return [];
  const { data: signed, error: signError } = await db().storage.from('answer-media')
    .createSignedUrls(rows.map(row => row.storage_path), 3600);
  if (signError) throw signError;
  const urls = new Map((signed || []).map(file => [file.path, file]));
  return rows.map(row => {
    const file = urls.get(row.storage_path);
    if (!file?.signedUrl || file.error) throw new Error('첨부 사진을 불러오지 못했어요. 다시 시도해 주세요.');
    return { ...row, url: file.signedUrl };
  });
}

export async function getReactions(answerId: string): Promise<AnswerReaction[]> {
  const { data, error } = await db().from('answer_reactions').select('id,answer_id,actor_id,reaction').eq('answer_id', answerId);
  if (error) throw error;
  return data as AnswerReaction[];
}
export async function setReaction(answer: Answer, reaction: Reaction) {
  const actor_id = await userId();
  const { error } = await db().from('answer_reactions').upsert({ answer_id: answer.id, family_id: answer.family_id, actor_id, reaction }, { onConflict: 'answer_id,actor_id' });
  if (error) throw error;
}
export async function getComments(answerId: string): Promise<AnswerComment[]> {
  const { data, error } = await db().from('answer_comments').select('id,answer_id,author_id,content,created_at').eq('answer_id', answerId).order('created_at');
  if (error) throw error;
  return data as AnswerComment[];
}
export async function addComment(answer: Answer, content: string) {
  const author_id = await userId();
  const trimmed = content.trim();
  if (!trimmed || trimmed.length > 100) throw new Error('댓글을 1~100자로 입력해 주세요.');
  const { error } = await db().from('answer_comments').insert({ answer_id: answer.id, family_id: answer.family_id, author_id, content: trimmed });
  if (error) throw error;
}
