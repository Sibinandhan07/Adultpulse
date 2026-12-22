import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ExpoNotifications from 'expo-notifications';
import { AppButton } from '../components/AppButton';
import {
  AppNotification,
  listNotifications,
  listPreferences,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationPreferences,
  NotificationType,
  savePreferences,
} from '../services/notifications';
import { supabase } from '../services/supabase';
import { colors, radii, spacing, typography } from '../theme/tokens';

type NotificationsScreenProps = { onBack: () => void };

const preferenceLabels: { key: NotificationType; label: string }[] = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'session', label: 'Learning sessions' },
  { key: 'assessment', label: 'Assessments' },
  { key: 'progress', label: 'Progress updates' },
  { key: 'goal', label: 'Goal achievements' },
];

ExpoNotifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export function NotificationsScreen({ onBack }: NotificationsScreenProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    attendance: true,
    session: true,
    assessment: true,
    progress: true,
    goal: true,
    push_enabled: true,
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const [notificationResult, preferenceResult] = await Promise.all([
      listNotifications(),
      listPreferences(),
    ]);
    setNotifications(notificationResult.data);
    setPreferences(preferenceResult.data);
    setError(notificationResult.error ?? preferenceResult.error ?? '');
    setLoading(false);
  };

  useEffect(() => {
    void Promise.all([listNotifications(), listPreferences()]).then(
      ([notificationResult, preferenceResult]) => {
        setNotifications(notificationResult.data);
        setPreferences(preferenceResult.data);
        setError(notificationResult.error ?? preferenceResult.error ?? '');
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    const realtimeClient = supabase;
    if (!realtimeClient) return;
    let channel: ReturnType<typeof realtimeClient.channel> | null = null;
    void realtimeClient.auth.getSession().then(({ data }) => {
      const userId = data.session?.user.id;
      if (!userId) return;
      channel = realtimeClient
        .channel('notifications')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            void load();
          },
        )
        .subscribe();
    });
    return () => {
      if (channel) void realtimeClient.removeChannel(channel);
    };
  }, []);

  const markRead = async (notification: AppNotification) => {
    if (notification.read) return;
    const result = await markNotificationRead(notification.id);
    if (result.error) setError(result.error);
    else {
      setNotifications((current) =>
        current.map((item) => item.id === notification.id ? { ...item, read: true } : item),
      );
    }
  };

  const markAll = async () => {
    const result = await markAllNotificationsRead();
    if (result.error) setError(result.error);
    else {
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      setNotice('All notifications marked as read.');
    }
  };

  const savePreference = async (next: NotificationPreferences) => {
    setPreferences(next);
    const result = await savePreferences(next);
    if (result.error) setError(result.error);
    else setNotice('Notification preferences saved.');
  };

  const requestLocalPermission = async () => {
    if (Platform.OS === 'web') {
      setNotice('Expo local notifications are supported on Android/iOS, not web.');
      return;
    }
    const { status } = await ExpoNotifications.requestPermissionsAsync();
    if (status !== 'granted') {
      setError('Notification permission was not granted.');
      return;
    }
    await ExpoNotifications.scheduleNotificationAsync({
      content: {
        title: 'AdultPulse notifications enabled',
        body: 'You will receive supported local learning reminders.',
      },
      trigger: null,
    });
    setNotice('Notification permission enabled.');
  };

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Notifications</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {loading ? <Text style={styles.loading}>Loading notifications...</Text> : null}

        <View style={styles.summary}>
          <Text style={styles.summaryValue}>{unreadCount}</Text>
          <Text style={styles.summaryLabel}>Unread notifications</Text>
        </View>
        <View style={styles.actions}>
          <AppButton label="Mark all read" onPress={markAll} variant="secondary" />
          <AppButton label="Enable device notifications" onPress={requestLocalPermission} />
        </View>

        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.preferences}>
          <View style={styles.preferenceRow}>
            <Text style={styles.preferenceLabel}>Push/local notifications</Text>
            <Switch
              value={preferences.push_enabled}
              onValueChange={(value) =>
                savePreference({ ...preferences, push_enabled: value })
              }
            />
          </View>
          {preferenceLabels.map(({ key, label }) => (
            <View key={key} style={styles.preferenceRow}>
              <Text style={styles.preferenceLabel}>{label}</Text>
              <Switch
                value={preferences[key]}
                onValueChange={(value) =>
                  savePreference({ ...preferences, [key]: value })
                }
              />
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>History</Text>
        {notifications.map((notification) => (
          <Pressable
            key={notification.id}
            onPress={() => markRead(notification)}
            style={[styles.notification, notification.read ? styles.read : styles.unread]}
          >
            <View style={styles.notificationHeader}>
              <Text style={styles.notificationType}>{notification.type}</Text>
              <Text style={styles.notificationTime}>
                {new Date(notification.created_at).toLocaleString()}
              </Text>
            </View>
            <Text style={styles.notificationTitle}>{notification.title}</Text>
            <Text style={styles.notificationBody}>{notification.body}</Text>
            <Text style={styles.readLabel}>{notification.read ? 'Read' : 'Mark as read'}</Text>
          </Pressable>
        ))}
        {!notifications.length && !loading ? (
          <Text style={styles.empty}>No notifications yet.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { ...typography.caption, color: colors.navy800 },
  title: { ...typography.title, color: colors.navy950 },
  back: { borderWidth: 1, borderColor: colors.navy800, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backText: { ...typography.caption, color: colors.navy900 },
  error: { ...typography.label, color: colors.danger, backgroundColor: '#FFF0F2', borderRadius: radii.sm, padding: spacing.md },
  notice: { ...typography.label, color: colors.success, backgroundColor: '#EAF8F4', borderRadius: radii.sm, padding: spacing.md },
  loading: { ...typography.caption, color: colors.navy800 },
  summary: { alignItems: 'center', borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.lg },
  summaryValue: { color: colors.cyan300, fontSize: 30, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.white },
  actions: { gap: spacing.sm },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  preferences: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  preferenceLabel: { ...typography.label, flex: 1, color: colors.navy900 },
  notification: { gap: spacing.xs, borderRadius: radii.lg, padding: spacing.lg },
  unread: { backgroundColor: colors.cyan100, borderWidth: 1, borderColor: colors.cyan500 },
  read: { backgroundColor: colors.white },
  notificationHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  notificationType: { ...typography.caption, color: colors.navy800, textTransform: 'capitalize' },
  notificationTime: { ...typography.caption, color: colors.slate500 },
  notificationTitle: { ...typography.heading, color: colors.navy950 },
  notificationBody: { ...typography.body, color: colors.slate700 },
  readLabel: { ...typography.caption, color: colors.navy800 },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
