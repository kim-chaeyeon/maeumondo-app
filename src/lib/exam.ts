import { client } from '@/lib/auth';

export type ExamState = {
  status: 'idle' | 'pending' | 'playing' | 'waiting_result' | 'completed' | 'cancelled' | 'declined' | 'expired';
  id?: string; tickets?: number; completed_questions?: number; mine?: boolean; expires_at?: string;
  round?: number; prompt?: string; options?: string[]; deadline?: string;
  my_score?: number; partner_score?: number; title?: string;
};
export type ExamFeedback = { correct: boolean; timed_out: boolean; selected_index: number | null; correct_index: number; correct_option: string; actual_answer: string; prompt: string; round: number };

function db() { if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.'); return client; }
export async function getExamState(): Promise<ExamState> { const { data, error } = await db().rpc('exam_state'); if (error) throw error; return data as ExamState; }
export async function createChallenge(): Promise<string> { const { data, error } = await db().rpc('exam_create_challenge'); if (error) throw error; return data as string; }
export async function changeChallenge(id: string, action: 'accept' | 'decline' | 'cancel'): Promise<void> { const { error } = await db().rpc('exam_change_challenge', { p_id: id, p_action: action }); if (error) throw error; }
export async function submitRound(id: string, round: number, index: number | null): Promise<ExamFeedback> { const { data, error } = await db().rpc('exam_submit', { p_id: id, p_round: round, p_index: index }); if (error) throw error; return data as ExamFeedback; }
export async function getMyTitles(): Promise<{ title: string; earned_at: string }[]> { const { data, error } = await db().rpc('exam_my_titles'); if (error) throw error; return data as { title: string; earned_at: string }[]; }

export function examError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  if (text.includes('NO_TICKET')) return '함께 끝낸 문답 5개부터 계속 도전할 수 있어요.';
  if (text.includes('CHALLENGE_ALREADY_OPEN')) return '진행 중인 도전이 있어요.';
  if (text.includes('NOT_ENOUGH_QUESTIONS')) return '두 사람이 함께 끝낸 문답이 3개 이상 필요해요.';
  if (text.includes('CHALLENGE_EXPIRED')) return '도전장이 만료됐어요. 다시 신청해 주세요.';
  if (text.includes('ALREADY_SUBMITTED')) return '이미 제출한 문제예요.';
  return '시험을 진행하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

export async function getSelectedTitle(): Promise<string | null> { const { data, error } = await db().rpc('exam_selected_title'); if (error) throw error; return data as string | null; }
export async function saveSelectedTitle(title: string): Promise<void> { const { error } = await db().rpc('exam_select_title', { p_title: title }); if (error) throw error; }
