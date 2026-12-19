import { client } from '@/lib/auth';

export type HintTone = 'emotional' | 'playful' | 'plain';
export type AiRequest = { task: 'hint'; questionId: string; draft: string; tone: HintTone }
  | { task: 'interpret'; questionId: string }
  | { task: 'quiz-review'; challengeId: string };
const pending = new Map<string, Promise<string>>();

export function requestAi(request: AiRequest): Promise<string> {
  const key = JSON.stringify(request);
  const running = pending.get(key);
  if (running) return running;
  const promise = (async () => {
    if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
    const { data, error } = await client.functions.invoke('memory-summary', { body: request });
    if (error) {
      let code = '';
      try { code = (await error.context?.json())?.error || ''; } catch {}
      if (code === 'not_ready') throw new Error('두 사람 모두 완료한 뒤에 확인할 수 있어요.');
      if (code === 'free_limit_reached') throw new Error('오늘의 무료 AI 사용량을 모두 썼어요. 내일 다시 이용해 주세요.');
      throw new Error('AI 응답을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    if (typeof data?.summary !== 'string' || !data.summary.trim()) throw new Error('AI 응답이 비어 있어요. 다시 시도해 주세요.');
    return data.summary.trim();
  })().finally(() => pending.delete(key));
  pending.set(key, promise);
  return promise;
}
