import { client } from '@/lib/auth';

export type HomeActivity = { text: string; kind: 'answer' | 'reaction' | 'poke'; createdAt: string };
export type HomeSummary = { streak: number; recentActivities: HomeActivity[] };

export async function getHomeSummary(familyId: string, partnerName: string): Promise<HomeSummary> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) throw userError || new Error('로그인이 필요해요.');

  const { data: days, error: daysError } = await client.from('daily_questions')
    .select('id,question_date').eq('family_id', familyId)
    .order('question_date', { ascending: false }).limit(100);
  if (daysError) throw daysError;
  const { data: pokes, error: pokesError } = await client.from('notifications')
    .select('message,created_at').eq('family_id', familyId)
    .eq('recipient_id', userData.user.id).eq('kind', 'poke')
    .order('created_at', { ascending: false }).limit(2);
  if (pokesError) throw pokesError;

  const { data: answers, error: answersError } = days?.length
    ? await client.from('answers').select('id,question_id,author_id,created_at')
      .eq('family_id', familyId).in('question_id', days.map(day => day.id))
    : { data: [], error: null };
  if (answersError) throw answersError;

  const counts = new Map<string, number>();
  for (const answer of answers || []) counts.set(answer.question_id, (counts.get(answer.question_id) || 0) + 1);
  const complete = new Set(days.filter(day => counts.get(day.id) === 2).map(day => day.question_date));
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const datePart = (type: string) => parts.find(part => part.type === type)?.value || '';
  const today = `${datePart('year')}-${datePart('month')}-${datePart('day')}`;
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!complete.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (complete.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const myAnswerIds = (answers || []).filter(answer => answer.author_id === userData.user.id).map(answer => answer.id);
  const { data: reactions, error: reactionsError } = myAnswerIds.length
    ? await client.from('answer_reactions').select('actor_id,reaction,created_at').eq('family_id', familyId)
      .in('answer_id', myAnswerIds).order('created_at', { ascending: false }).limit(2)
    : { data: [], error: null };
  if (reactionsError) throw reactionsError;
  const reactionLabel: Record<string, string> = { thanks: '고마워요', funny: '웃겨요', touched: '뭉클해요' };
  const recentActivities: HomeActivity[] = [
    ...(pokes || []).map(poke => ({
      text: `${partnerName}님이 콕 찔렀어요. ${poke.message || ''}`.trim().slice(0, 80),
      kind: 'poke' as const, createdAt: poke.created_at,
    })),
    ...(reactions || []).filter(reaction => reaction.actor_id !== userData.user.id).map(reaction => ({
      text: `${partnerName}님이 내 답변에 ${reactionLabel[reaction.reaction] || '반응'}를 남겼어요.`,
      kind: 'reaction' as const, createdAt: reaction.created_at,
    })),
    ...(answers || []).filter(answer => answer.author_id !== userData.user.id).map(answer => ({
      text: `${partnerName}님이 질문에 답변했어요.`, kind: 'answer' as const, createdAt: answer.created_at,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2);
  return { streak, recentActivities };
}
