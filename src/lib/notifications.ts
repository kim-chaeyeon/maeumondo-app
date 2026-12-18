import { client } from '@/lib/auth';

export type FamilyNotification = {
  id: string;
  kind: 'answer' | 'poke' | 'reaction' | 'comment' | 'challenge';
  target_id: string | null;
  created_at: string;
  read_at: string | null;
};

export async function getNotifications(): Promise<FamilyNotification[]> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const { data, error } = await client.from('notifications')
    .select('id,kind,target_id,created_at,read_at').order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return data as FamilyNotification[];
}

export async function readNotification(id: string): Promise<void> {
  if (!client) throw new Error('데이터베이스 연결을 확인해 주세요.');
  const { error } = await client.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}
