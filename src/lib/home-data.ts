import { client } from '@/lib/auth';
import { getNotifications, type FamilyNotification } from '@/lib/notifications';

export type HomeActivity = { id: string; text: string; kind: FamilyNotification['kind']; createdAt: string };
export type HomeSummary = { streak: number; recentActivities: HomeActivity[] };

export async function getHomeSummary(familyId: string, partnerName: string): Promise<HomeSummary> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) throw userError || new Error('로그인이 필요해요.');

  const { data: days, error: daysError } = await client.from('daily_questions')
    .select('id,question_date').eq('family_id', familyId)
    .order('question_date', { ascending: false }).limit(100);
  if (daysError) throw daysError;
  const notifications = await getNotifications(familyId);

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

  const subject = partnerName.endsWith('님') ? partnerName : `${partnerName}님`;
  const activityText: Record<FamilyNotification['kind'], string> = {
    answer: `${subject}이 질문에 답변했어요.`,
    poke: `${subject}이 콕 찔렀어요.`,
    reaction: `${subject}이 내 답변에 반응했어요.`,
    comment: `${subject}이 댓글을 남겼어요.`,
    challenge: `${subject}이 도전장을 보냈어요.`,
  };
  const recentActivities: HomeActivity[] = notifications.map(item => ({
    id: item.id, kind: item.kind, createdAt: item.created_at, text: activityText[item.kind],
  }));
  return { streak, recentActivities };
}
