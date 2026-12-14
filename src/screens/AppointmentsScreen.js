import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { appointmentStyles } from '../styles/AppointmentsStyles';

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'RESCHEDULED'];

export default function AppointmentsScreen({ appointments, isAdmin, onNavigate }) {
  const [replyItem, setReplyItem] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('CONFIRMED');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('ALL');

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const filteredAppointments = appointments.filter((item) => {
    if (activeFilter === 'ALL') return true;
    return (item.status || 'PENDING') === activeFilter;
  });

  const openAdminReplyModal = (item) => {
    setReplyItem(item);
    setSelectedStatus(item.status === 'PENDING' ? 'CONFIRMED' : item.status);
    setFeedbackMsg(
      item.status === 'PENDING'
        ? `Confirmed! Please arrive at CityCare Reception 15 mins before your consultation with ${item.department}.`
        : item.hospitalFeedback || ''
    );
  };

  const handleSendAdminReply = async () => {
    if (!replyItem) return;
    try {
      await updateDoc(doc(db, 'appointments', replyItem.id), {
        status: selectedStatus,
        hospitalFeedback: feedbackMsg.trim() || `Appointment marked as ${selectedStatus}.`,
      });
      Alert.alert('Feedback Sent!', `Live update delivered to ${replyItem.name}.`);
      setReplyItem(null);
    } catch (e) {
      Alert.alert('Update Error', e.message);
    }
  };

  const confirmCancel = async (id) => {
    if (Platform.OS === 'web') {
      if (window.confirm('Cancel Appointment: Are you sure you want to cancel and remove this visit?')) {
        await deleteDoc(doc(db, 'appointments', id));
      }
      return;
    }

    Alert.alert('Cancel Appointment', 'Are you sure you want to cancel and remove this visit?', [
      { text: 'Keep Visit', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => await deleteDoc(doc(db, 'appointments', id)),
      },
    ]);
  };


  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={appointmentStyles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#0056B3']}
            tintColor="#0056B3"
          />
        }
      >
        <Text style={appointmentStyles.header}>
          {isAdmin ? '🏥 Reception Admin Desk' : 'My Appointments'}
        </Text>
        <Text style={appointmentStyles.subHeader}>
          {isAdmin
            ? `Managing ${appointments.length} total hospital patient requests`
            : 'Pull down to refresh your live consultation status'}
        </Text>

        {/* STATUS FILTER PILLS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {STATUS_FILTERS.map((filter) => {
            const isActive = activeFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                style={{
                  backgroundColor: isActive ? '#0056B3' : '#FFFFFF',
                  paddingVertical: 6,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  marginRight: 8,
                  borderWidth: 1,
                  borderColor: isActive ? '#0056B3' : '#CBD5E1',
                }}
              >
                <Text
                  style={{
                    color: isActive ? '#FFFFFF' : '#334155',
                    fontWeight: 'bold',
                    fontSize: 11,
                  }}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filteredAppointments.length === 0 ? (
          <View style={appointmentStyles.emptyBox}>
            <Ionicons name="calendar-clear-outline" size={48} color="#94A3B8" />
            <Text style={appointmentStyles.emptyTitle}>No {activeFilter !== 'ALL' ? activeFilter : ''} Visits</Text>
            <Text style={appointmentStyles.emptyDesc}>
              {isAdmin
                ? 'Patient bookings matching this status will appear here automatically.'
                : 'Your booked hospital visits will appear privately here.'}
            </Text>
            {!isAdmin && (
              <TouchableOpacity style={appointmentStyles.bookNowBtn} onPress={() => onNavigate('Doctors')}>
                <Text style={appointmentStyles.bookNowText}>Browse Specialists</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredAppointments.map((item) => {
            const isConfirmed = item.status === 'CONFIRMED';
            const isRescheduled = item.status === 'RESCHEDULED';
            const isCompleted = item.status === 'COMPLETED';

            return (
              <View
                key={item.id}
                style={[
                  appointmentStyles.card,
                  {
                    borderLeftColor: isConfirmed
                      ? '#16A34A'
                      : isRescheduled
                      ? '#EA580C'
                      : isCompleted
                      ? '#64748B'
                      : '#0056B3',
                  },
                ]}
              >
                <View style={appointmentStyles.topRow}>
                  <Text
                    style={[
                      appointmentStyles.statusBadge,
                      {
                        backgroundColor: isConfirmed
                          ? '#DCFCE7'
                          : isRescheduled
                          ? '#FFEDD5'
                          : isCompleted
                          ? '#F1F5F9'
                          : '#DBEAFE',
                        color: isConfirmed
                          ? '#166534'
                          : isRescheduled
                          ? '#9A3412'
                          : isCompleted
                          ? '#334155'
                          : '#1E40AF',
                      },
                    ]}
                  >
                    ● {item.status || 'PENDING'}
                  </Text>
                  <Text style={appointmentStyles.dateText}>{item.bookedAt}</Text>
                </View>

                <Text style={appointmentStyles.docTitle}>{item.department}</Text>
                <Text style={appointmentStyles.patientInfo}>Patient: {item.name}</Text>
                <Text style={appointmentStyles.patientInfo}>Phone: {item.phone}</Text>
                {item.notes ? <Text style={appointmentStyles.notesText}>Symptoms: "{item.notes}"</Text> : null}

                {/* HOSPITAL FEEDBACK BOX */}
                <View
                  style={{
                    backgroundColor: '#F8FAFC',
                    padding: 10,
                    borderRadius: 10,
                    marginTop: 10,
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#475569' }}>
                    HOSPITAL FEEDBACK:
                  </Text>
                  <Text style={{ fontSize: 13, color: '#0F172A', marginTop: 2 }}>
                    {item.hospitalFeedback || 'Awaiting confirmation...'}
                  </Text>
                </View>

                {/* ADMIN CONTROLS */}
                {isAdmin ? (
                  <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: '#0056B3',
                        paddingVertical: 10,
                        borderRadius: 8,
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                      onPress={() => openAdminReplyModal(item)}
                    >
                      <Ionicons name="chatbox-ellipses" size={15} color="#FFFFFF" />
                      <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 12, marginLeft: 6 }}>
                        Accept & Send Feedback
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{
                        backgroundColor: '#16A34A',
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderRadius: 8,
                        justifyContent: 'center',
                      }}
                      onPress={() => Linking.openURL(`tel:${item.phone}`)}
                    >
                      <Ionicons name="call" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={appointmentStyles.cancelBtn} onPress={() => confirmCancel(item.id)}>
                    <Text style={appointmentStyles.cancelText}>Cancel Appointment</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ADMIN FEEDBACK & STATUS MODAL */}
      <Modal visible={!!replyItem} transparent animationType="slide">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              justifyContent: 'flex-end',
            }}
          >
            {replyItem && (
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 24,
                }}
              >
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0F172A' }}>
                  Respond to {replyItem.name}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748B', marginTop: 2, marginBottom: 14 }}>
                  {replyItem.department} • {replyItem.phone}
                </Text>

                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginBottom: 8 }}>
                  SELECT DECISION STATUS:
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                  {['CONFIRMED', 'RESCHEDULED', 'COMPLETED'].map((statusOption) => (
                    <TouchableOpacity
                      key={statusOption}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 8,
                        alignItems: 'center',
                        backgroundColor: selectedStatus === statusOption ? '#0056B3' : '#F1F5F9',
                        borderWidth: 1,
                        borderColor: selectedStatus === statusOption ? '#0056B3' : '#CBD5E1',
                      }}
                      onPress={() => setSelectedStatus(statusOption)}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: 'bold',
                          color: selectedStatus === statusOption ? '#FFFFFF' : '#334155',
                        }}
                      >
                        {statusOption}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginBottom: 6 }}>
                  CUSTOM FEEDBACK MESSAGE TO PATIENT:
                </Text>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: '#CBD5E1',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 14,
                    height: 90,
                    textAlignVertical: 'top',
                    backgroundColor: '#F8FAFC',
                    marginBottom: 16,
                  }}
                  multiline
                  placeholder="Write confirmation instructions, room number, or new time..."
                  value={feedbackMsg}
                  onChangeText={setFeedbackMsg}
                />

                <TouchableOpacity
                  style={{
                    backgroundColor: '#16A34A',
                    paddingVertical: 14,
                    borderRadius: 12,
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                  onPress={handleSendAdminReply}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
                    Send Feedback to Patient
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{ paddingVertical: 8, alignItems: 'center' }}
                  onPress={() => setReplyItem(null)}
                >
                  <Text style={{ color: '#64748B', fontWeight: 'bold', fontSize: 14 }}>Close</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
