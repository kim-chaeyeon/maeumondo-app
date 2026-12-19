import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type ReminderSetting = { enabled: boolean; hour: number; minute: number; notificationId: string | null };
const key = 'maeumondo-daily-question-reminder';
const initial: ReminderSetting = { enabled: false, hour: 20, minute: 0, notificationId: null };

export async function readReminder(): Promise<ReminderSetting> {
  try {
    const raw = Platform.OS === 'web' ? window.localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!raw) return initial;
    const value = JSON.parse(raw) as ReminderSetting;
    if (!Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59) return initial;
    return value;
  } catch { return initial; }
}

export async function saveReminder(enabled: boolean, hour: number, minute: number): Promise<ReminderSetting> {
  const previous = await readReminder();
  if (Platform.OS === 'web') {
    const value = { enabled, hour, minute, notificationId: null };
    window.localStorage.setItem(key, JSON.stringify(value));
    return value;
  }
  const Notifications = await import('expo-notifications');
  if (enabled && Platform.OS === 'android') await Notifications.setNotificationChannelAsync('daily-question', { name: '오늘의 질문', importance: Notifications.AndroidImportance.DEFAULT });
  if (enabled) {
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) throw new Error('휴대폰 설정에서 마음온도 알림을 허용해 주세요.');
  }
  if (previous.notificationId) await Notifications.cancelScheduledNotificationAsync(previous.notificationId);
  let notificationId: string | null = null;
  if (enabled) {
    notificationId = await Notifications.scheduleNotificationAsync({
      content: { title: '오늘의 질문이 도착했어요', body: '가족과 나눌 이야기를 남겨 보세요.', data: { route: '/question' }, ...(Platform.OS === 'android' ? { channelId: 'daily-question' } : {}) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  }
  const value = { enabled, hour, minute, notificationId };
  await SecureStore.setItemAsync(key, JSON.stringify(value));
  return value;
}
