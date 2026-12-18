import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { inviteStyles } from '@/components/InviteUi';
import { colors } from '@/theme/colors';

export function NicknameField({ value, onChangeText, placeholder, variant = 'invite', style }: {
  value: string; onChangeText: (value: string) => void; placeholder: string;
  variant?: 'setup' | 'invite'; style?: StyleProp<ViewStyle>;
}) {
  const setup = variant === 'setup';
  return <View style={[inviteStyles.card, setup && styles.setupCard, style]}>
    <Text style={inviteStyles.label}>상대방에게 지어줄 애칭</Text>
    <TextInput accessibilityLabel="상대방에게 지어줄 애칭" autoCorrect={false} maxLength={20}
      placeholder={placeholder} placeholderTextColor={colors.secondaryText} returnKeyType="done"
      onChangeText={onChangeText} value={value} style={[inviteStyles.input, setup && styles.setupInput]} />
    <Text style={[inviteStyles.hint, setup && styles.setupHint]}>서로 연결되면 애칭이 공개돼요.</Text>
  </View>;
}

const styles = StyleSheet.create({
  setupCard: { paddingHorizontal: 15, paddingTop: 13, paddingBottom: 14 },
  setupInput: { height: 48, borderRadius: 18, fontSize: 15 },
  setupHint: { marginTop: 13 },
});
