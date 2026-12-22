import { useEffect, useState } from 'react';
import {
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
  CentreSummary,
  listCentreSummaries,
  listCentres,
  saveCentre,
} from '../services/learningCentres';
import { colors, radii, spacing, typography } from '../theme/tokens';

type LearningCentresScreenProps = { onBack: () => void };

export function LearningCentresScreen({ onBack }: LearningCentresScreenProps) {
  const [centres, setCentres] = useState<CentreSummary[]>([]);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CentreSummary | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState('');

  const load = async () => {
    const [summaryResult, centreResult] = await Promise.all([
      listCentreSummaries(),
      listCentres(),
    ]);
    setCentres(summaryResult.data.length ? summaryResult.data : centreResult.data);
    setError(summaryResult.error ?? centreResult.error ?? '');
  };

  useEffect(() => {
    void Promise.all([listCentreSummaries(), listCentres()]).then(
      ([summaryResult, centreResult]) => {
        setCentres(summaryResult.data.length ? summaryResult.data : centreResult.data);
        setError(summaryResult.error ?? centreResult.error ?? '');
      },
    );
  }, []);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setAddress('');
    setPhone('');
    setStatus('active');
  };

  const openEdit = (centre: CentreSummary) => {
    setEditing(centre);
    setName(centre.name);
    setAddress(centre.address ?? '');
    setPhone(centre.contactPhone ?? '');
    setStatus(centre.status);
    setShowForm(true);
  };

  const save = async () => {
    setError('');
    if (name.trim().length < 2) {
      setError('Enter a centre name.');
      return;
    }
    const result = await saveCentre({
      name: name.trim(),
      address: address.trim(),
      contact_phone: phone.trim(),
      status,
    }, editing?.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setShowForm(false);
    resetForm();
    await load();
  };

  const filtered = centres.filter((centre) =>
    centre.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Learning centres</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TextInput
          onChangeText={setQuery}
          placeholder="Search learning centres"
          placeholderTextColor={colors.slate500}
          style={styles.search}
          value={query}
        />
        <AppButton label={showForm ? 'Close form' : 'Add learning centre'} onPress={() => {
          if (showForm) setShowForm(false);
          else { resetForm(); setShowForm(true); }
        }} />

        {showForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>{editing ? 'Edit centre' : 'New centre'}</Text>
            <AppInput label="Centre name" onChangeText={setName} value={name} />
            <AppInput label="Address" onChangeText={setAddress} value={address} />
            <AppInput keyboardType="phone-pad" label="Contact phone" onChangeText={setPhone} value={phone} />
            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.statusRow}>
              {(['active', 'inactive'] as const).map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setStatus(option)}
                  style={[styles.status, status === option && styles.statusSelected]}
                >
                  <Text style={styles.statusText}>{option}</Text>
                </Pressable>
              ))}
            </View>
            <AppButton label="Save centre" onPress={save} />
          </View>
        ) : null}

        {filtered.map((centre) => (
          <View key={centre.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.centreMark}><Text style={styles.centreMarkText}>LC</Text></View>
              <View style={styles.cardIdentity}>
                <Text style={styles.cardName}>{centre.name}</Text>
                <Text style={styles.cardMeta}>{centre.status}</Text>
              </View>
            </View>
            {centre.address ? <Text style={styles.detail}>{centre.address}</Text> : null}
            {centre.contactPhone ? <Text style={styles.detail}>{centre.contactPhone}</Text> : null}
            <View style={styles.stats}>
              <View style={styles.stat}><Text style={styles.statValue}>{centre.learnerCount}</Text><Text style={styles.statLabel}>Learners</Text></View>
              <View style={styles.stat}><Text style={styles.statValue}>{centre.trainerCount}</Text><Text style={styles.statLabel}>Trainers</Text></View>
              <View style={styles.stat}><Text style={styles.statValue}>{centre.todayAttendancePercent}%</Text><Text style={styles.statLabel}>Today</Text></View>
            </View>
            <Text style={styles.assignmentNote}>Trainer and learner assignments are managed in their modules.</Text>
            <AppButton label="Edit centre" onPress={() => openEdit(centre)} variant="secondary" />
          </View>
        ))}
        {!filtered.length ? <Text style={styles.empty}>No learning centres found.</Text> : null}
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
  error: { ...typography.label, color: colors.danger, backgroundColor: '#FFF0F2', padding: spacing.md, borderRadius: radii.sm },
  search: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  formTitle: { ...typography.heading, color: colors.navy950 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  status: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, padding: spacing.sm },
  statusSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  statusText: { ...typography.label, color: colors.navy900, textTransform: 'capitalize' },
  card: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  centreMark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.navy900 },
  centreMarkText: { ...typography.label, color: colors.cyan300 },
  cardIdentity: { flex: 1, marginLeft: spacing.md },
  cardName: { ...typography.heading, color: colors.navy950 },
  cardMeta: { ...typography.caption, color: colors.slate500, textTransform: 'capitalize' },
  detail: { ...typography.caption, color: colors.slate700 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.cyan100, paddingVertical: spacing.sm },
  statValue: { ...typography.heading, color: colors.navy950 },
  statLabel: { ...typography.caption, color: colors.navy800 },
  assignmentNote: { ...typography.caption, color: colors.slate500 },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center', marginTop: spacing.xl },
});
