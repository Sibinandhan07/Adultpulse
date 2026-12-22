import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import {
  createLearner,
  deleteLearner,
  Learner,
  LearnerInput,
  LearningCentre,
  listLearningCentres,
  listLearners,
  updateLearner,
} from '../services/learners';
import { colors, radii, spacing, typography } from '../theme/tokens';

type LearnersScreenProps = {
  onBack: () => void;
};

export function LearnersScreen({ onBack }: LearnersScreenProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [centres, setCentres] = useState<LearningCentre[]>([]);
  const [query, setQuery] = useState('');
  const [centreFilter, setCentreFilter] = useState('All');
  const [editing, setEditing] = useState<Learner | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [centreId, setCentreId] = useState<number | null>(null);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState('');

  const load = async () => {
    const [learnerResult, centreResult] = await Promise.all([
      listLearners(),
      listLearningCentres(),
    ]);
    setLearners(learnerResult.data);
    setCentres(centreResult.data);
    setError(learnerResult.error ?? centreResult.error ?? '');
  };

  useEffect(() => {
    void Promise.all([listLearners(), listLearningCentres()]).then(
      ([learnerResult, centreResult]) => {
        setLearners(learnerResult.data);
        setCentres(centreResult.data);
        setError(learnerResult.error ?? centreResult.error ?? '');
      },
    );
  }, []);

  const resetForm = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setCentreId(null);
    setStatus('active');
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (learner: Learner) => {
    setEditing(learner);
    setFullName(learner.full_name);
    setEmail(learner.email);
    setPhone(learner.phone);
    setCentreId(learner.learning_centre_id);
    setStatus(learner.status);
    setShowForm(true);
  };

  const save = async () => {
    setError('');
    if (fullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      phone.replace(/\D/g, '').length < 7 || !centreId) {
      setError('Enter a name, valid email and phone, and select a learning centre.');
      return;
    }
    const input: LearnerInput = {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      learning_centre_id: centreId,
      status,
    };
    const result = editing ? await updateLearner(editing.id, input) : await createLearner(input);
    if (result.error) {
      setError(result.error);
      return;
    }
    setShowForm(false);
    resetForm();
    await load();
  };

  const confirmDelete = (learner: Learner) => {
    Alert.alert(
      'Delete learner?',
      `${learner.full_name} (${learner.learner_id}) will be permanently removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteLearner(learner.id);
            if (result.error) setError(result.error);
            else await load();
          },
        },
      ],
    );
  };

  const filtered = learners.filter((learner) => {
    const centreName =
      centres.find((centre) => centre.id === learner.learning_centre_id)?.name ?? '';
    const matchesName = learner.full_name.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCentre = centreFilter === 'All' || centreName === centreFilter;
    return matchesName && matchesCentre;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Learner management</Text>
          </View>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}

        <View style={styles.toolbar}>
          <TextInput
            onChangeText={setQuery}
            placeholder="Search learners by name"
            placeholderTextColor={colors.slate500}
            style={styles.search}
            value={query}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {['All', ...centres.map((centre) => centre.name)].map((centre) => (
              <Pressable
                key={centre}
                onPress={() => setCentreFilter(centre)}
                style={[styles.filter, centreFilter === centre && styles.filterSelected]}
              >
                <Text style={[styles.filterText, centreFilter === centre && styles.filterTextSelected]}>
                  {centre}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <AppButton label={showForm ? 'Close form' : 'Add learner'} onPress={() => showForm ? setShowForm(false) : openCreate()} />
        </View>

        {showForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>{editing ? 'Edit learner' : 'New learner'}</Text>
            <AppInput label="Full name" onChangeText={setFullName} value={fullName} />
            <AppInput autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
            <AppInput keyboardType="phone-pad" label="Phone" onChangeText={setPhone} value={phone} />
            <Text style={styles.fieldLabel}>Learning centre</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {centres.map((centre) => (
                <Pressable
                  key={centre.id}
                  onPress={() => setCentreId(centre.id)}
                  style={[styles.filter, centreId === centre.id && styles.filterSelected]}
                >
                  <Text style={[styles.filterText, centreId === centre.id && styles.filterTextSelected]}>{centre.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.statusRow}>
              {(['active', 'inactive'] as const).map((option) => (
                <Pressable key={option} onPress={() => setStatus(option)} style={[styles.status, status === option && styles.statusSelected]}>
                  <Text style={styles.statusText}>{option}</Text>
                </Pressable>
              ))}
            </View>
            <AppButton label="Save learner" onPress={save} />
          </View>
        ) : null}

        {filtered.map((learner) => {
          const centre = centres.find((item) => item.id === learner.learning_centre_id)?.name ?? 'Unassigned';
          return (
            <View key={learner.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{learner.full_name.slice(0, 1).toUpperCase()}</Text></View>
                <View style={styles.cardIdentity}>
                  <Text style={styles.cardName}>{learner.full_name}</Text>
                  <Text style={styles.cardId}>{learner.learner_id}</Text>
                </View>
                <Text style={[styles.statusBadge, learner.status === 'inactive' && styles.statusBadgeInactive]}>
                  {learner.status}
                </Text>
              </View>
              <Text style={styles.detail}>{learner.email}</Text>
              <Text style={styles.detail}>{learner.phone}</Text>
              <Text style={styles.detail}>Learning centre: {centre}</Text>
              <Text style={styles.detail}>Registered: {learner.registration_date}</Text>
              <View style={styles.cardActions}>
                <Pressable onPress={() => openEdit(learner)} style={styles.cardButton}><Text style={styles.cardButtonText}>Edit</Text></Pressable>
                <Pressable onPress={() => confirmDelete(learner)} style={[styles.cardButton, styles.deleteButton]}><Text style={styles.deleteText}>Delete</Text></Pressable>
              </View>
            </View>
          );
        })}
        {!filtered.length ? <Text style={styles.empty}>No learners match your search.</Text> : null}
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
  backButton: { borderWidth: 1, borderColor: colors.navy800, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backText: { ...typography.caption, color: colors.navy900 },
  error: { ...typography.label, color: colors.danger, backgroundColor: '#FFF0F2', padding: spacing.md, borderRadius: radii.sm },
  toolbar: { gap: spacing.sm },
  search: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  filters: { gap: spacing.sm, paddingVertical: spacing.xs },
  filter: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  filterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  filterText: { ...typography.caption, color: colors.navy900 },
  filterTextSelected: { fontWeight: '700' },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  formTitle: { ...typography.heading, color: colors.navy950 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  status: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, padding: spacing.sm },
  statusSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  statusText: { ...typography.label, color: colors.navy900, textTransform: 'capitalize' },
  card: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg, gap: spacing.xs },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.navy900 },
  avatarText: { color: colors.cyan300, fontSize: 20, fontWeight: '800' },
  cardIdentity: { flex: 1, marginLeft: spacing.md },
  cardName: { ...typography.heading, color: colors.navy950 },
  cardId: { ...typography.caption, color: colors.navy800 },
  statusBadge: { borderRadius: radii.pill, backgroundColor: colors.cyan100, color: colors.success, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, overflow: 'hidden' },
  statusBadgeInactive: { backgroundColor: '#FFF0F2', color: colors.danger },
  detail: { ...typography.caption, color: colors.slate700 },
  cardActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  cardButton: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.navy800, borderRadius: radii.md, paddingVertical: spacing.sm },
  cardButtonText: { ...typography.label, color: colors.navy900 },
  deleteButton: { borderColor: colors.danger },
  deleteText: { ...typography.label, color: colors.danger },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center', marginTop: spacing.xl },
});
