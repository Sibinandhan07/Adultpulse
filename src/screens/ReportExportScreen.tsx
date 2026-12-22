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
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { AppButton } from '../components/AppButton';
import { Learner, listLearners } from '../services/learners';
import {
  fetchExportReport,
  reportToHtml,
  ReportKind,
} from '../services/reportExport';
import { colors, radii, spacing, typography } from '../theme/tokens';

type ReportExportScreenProps = { onBack: () => void };

const reportKinds: ReportKind[] = [
  'Learner attendance',
  'Monthly attendance',
  'Learner progress',
  'Assessment',
  'Learning centre',
];

export function ReportExportScreen({ onBack }: ReportExportScreenProps) {
  const [kind, setKind] = useState<ReportKind>('Learner attendance');
  const [learners, setLearners] = useState<Learner[]>([]);
  const [learnerId, setLearnerId] = useState('');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    void listLearners().then((result) => {
      setLearners(result.data);
      setError(result.error ?? '');
    });
  }, []);

  const generatePdf = async (share: boolean) => {
    setError('');
    setNotice('');
    setGenerating(true);
    const result = await fetchExportReport({
      kind,
      learnerId: learnerId || undefined,
      date: date || undefined,
      month: month || undefined,
    });
    if (result.error || !result.data) {
      setError(result.error ?? 'Unable to generate report.');
      setGenerating(false);
      return;
    }

    try {
      const file = await Print.printToFileAsync({
        html: reportToHtml(result.data),
        base64: false,
      });
      if (share) {
        if (!(await Sharing.isAvailableAsync())) {
          setError('Sharing is not available on this device.');
        } else {
          await Sharing.shareAsync(file.uri, {
            mimeType: 'application/pdf',
            dialogTitle: result.data.title,
            UTI: 'com.adobe.pdf',
          });
          setNotice('Report PDF created and opened in the share/save options.');
        }
      } else {
        await Print.printAsync({ uri: file.uri });
        setNotice('Report sent to the print dialog.');
      }
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'Unable to create the report PDF.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Generate report</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Reports</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <Text style={styles.fieldLabel}>Report type</Text>
        <View style={styles.kindGrid}>
          {reportKinds.map((option) => (
            <Pressable
              key={option}
              onPress={() => setKind(option)}
              style={[styles.kind, kind === option && styles.kindSelected]}
            >
              <Text style={[styles.kindText, kind === option && styles.kindTextSelected]}>{option}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Learner (optional)</Text>
        <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
          <Pressable
            onPress={() => setLearnerId('')}
            style={[styles.filter, !learnerId && styles.filterSelected]}
          >
            <Text style={styles.filterText}>All learners</Text>
          </Pressable>
          {learners.map((learner) => (
            <Pressable
              key={learner.id}
              onPress={() => setLearnerId(learner.id)}
              style={[styles.filter, learnerId === learner.id && styles.filterSelected]}
            >
              <Text style={styles.filterText}>{learner.full_name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>Date (YYYY-MM-DD, optional)</Text>
        <TextInput style={styles.input} value={date} onChangeText={setDate} />
        <Text style={styles.fieldLabel}>Month (YYYY-MM, optional)</Text>
        <TextInput style={styles.input} value={month} onChangeText={setMonth} />

        <View style={styles.actions}>
          <AppButton
            disabled={generating}
            label={generating ? 'Generating...' : 'Share / Save PDF'}
            onPress={() => generatePdf(true)}
          />
          <AppButton
            disabled={generating}
            label="Print PDF"
            onPress={() => generatePdf(false)}
            variant="secondary"
          />
        </View>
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
  fieldLabel: { ...typography.label, color: colors.navy900 },
  kindGrid: { gap: spacing.sm },
  kind: { borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, padding: spacing.md },
  kindSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  kindText: { ...typography.label, color: colors.navy900 },
  kindTextSelected: { color: colors.navy950 },
  filters: { gap: spacing.sm, paddingVertical: spacing.xs },
  filter: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  filterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  filterText: { ...typography.caption, color: colors.navy900 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});
