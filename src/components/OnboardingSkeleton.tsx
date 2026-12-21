import { SafeAreaView } from 'react-native-safe-area-context';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { LoadingView } from '@/components/LoadingView';
import { colors } from '@/theme/colors';

export type OnboardingVariant = 'start' | 'setup' | 'invite-code' | 'invite-preview' | 'invite-nickname' | 'invite-send' | 'invite-waiting' | 'invite-connected';
export function OnboardingSkeleton({ variant = 'setup' }: { variant?: OnboardingVariant }) {
  if (variant === 'start') return <LoadingView fullScreen />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: variant === 'invite-connected' ? colors.primary : colors.background }}>
    <ContentSkeleton variant={variant} immediate />
  </SafeAreaView>;
}
