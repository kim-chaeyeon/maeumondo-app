import { useEffect } from 'react';
import { OnboardingSkeleton } from '@/components/OnboardingSkeleton';
import { router, useLocalSearchParams } from 'expo-router';
import { normalizeCode, savePendingCode } from '@/lib/family';

export default function InviteLink() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  useEffect(() => {
    const normalized = normalizeCode(typeof code === 'string' ? code : '');
    if (normalized.length !== 12) { router.replace('/invite/code'); return; }
    savePendingCode(normalized).then(() => router.replace('/invite/preview'))
      .catch(() => router.replace('/invite/code'));
  }, [code]);
  return <OnboardingSkeleton variant="invite-preview" />;
}
