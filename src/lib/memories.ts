import { client } from '@/lib/auth';
import { getAnswerMedia, type Answer, type AnswerMedia, type Reaction } from '@/lib/questions';

export type Memory = { id: string; date: string; prompt: string; answers: Answer[]; photos: (AnswerMedia & { url: string })[]; reactions: Reaction[] };

export async function getMemorySummary(questionId: string): Promise<string> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const { data, error } = await client.functions.invoke('memory-summary', { body: { questionId } });
  if (error || typeof data?.summary !== 'string' || !data.summary.trim()) throw new Error('AI 요약을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.');
  return data.summary.trim();
}

export async function getMemories(familyId: string, questionId?: string): Promise<Memory[]> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const questions: { id: string; question_date: string; prompt: string }[] = [];
  for (let start = 0; ; start += 100) {
    let query = client.from('daily_questions').select('id,question_date,prompt')
      .eq('family_id', familyId).order('question_date', { ascending: false });
    if (questionId) query = query.eq('id', questionId);
    const { data, error } = await query.range(start, start + 99);
    if (error) throw error;
    questions.push(...(data || []));
    if (!data || data.length < 100) break;
  }
  const result: Memory[] = [];
  for (let start = 0; start < questions.length; start += 50) {
    const batch = questions.slice(start, start + 50);
    const { data, error } = await client.from('answers').select('*').in('question_id', batch.map(q => q.id));
    if (error) throw error;
    const answers = data as Answer[];
    const grouped = new Map<string, Answer[]>();
    for (const answer of answers) grouped.set(answer.question_id, [...(grouped.get(answer.question_id) || []), answer]);
    const complete = batch.filter(q => grouped.get(q.id)?.length === 2);
    const visibleAnswerIds = complete.flatMap(q => grouped.get(q.id)!.map(a => a.id));
    const [media, reactionResult] = await Promise.all([
      getAnswerMedia(visibleAnswerIds),
      visibleAnswerIds.length
        ? client.from('answer_reactions').select('answer_id,reaction').in('answer_id', visibleAnswerIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const photos = media.filter(file => file.kind === 'photo');
    const { data: reactionRows, error: reactionError } = reactionResult;
    if (reactionError) throw reactionError;
    result.push(...complete.map(q => {
      const pair = grouped.get(q.id)!;
      return { id: q.id, date: q.question_date, prompt: q.prompt, answers: pair, photos: photos.filter(file => pair.some(a => a.id === file.answer_id)), reactions: (reactionRows || []).filter(row => pair.some(a => a.id === row.answer_id)).map(row => row.reaction as Reaction) };
    }));
  }
  return result;
}
