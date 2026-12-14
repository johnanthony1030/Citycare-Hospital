import { StyleSheet } from 'react-native';

export const contactStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F8FB', padding: 20 },
  header: { fontSize: 22, fontWeight: 'bold', color: '#0A2540', marginBottom: 4 },
  subHeader: { fontSize: 14, color: '#64748B', marginBottom: 20 },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, elevation: 2 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
  },
  textArea: { height: 90, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: '#0056B3',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
});
