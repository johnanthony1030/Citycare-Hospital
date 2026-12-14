import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { contactStyles } from '../styles/ContactStyles';

// YOUR EXACT EMAILJS KEYS
const EMAILJS_SERVICE_ID = 'service_e14hsiw';
const EMAILJS_TEMPLATE_ID = 'template_n9fyrcs';
const EMAILJS_PUBLIC_KEY = 'xB6jkh5CV5RNCWHec';
const EMAILJS_URL = ['https:/', 'api.' + 'emailjs.com', 'api', 'v1.0', 'email', 'send'].join('/');

const IMG_HOST = 'https://randomuser.me';
const WA_BASE = ['https:/', 'wa.me', ''].join('/');
const HOSPITAL_RECEPTION_WHATSAPP = '2347089304926';

// DOCTOR DIRECTORY WITH YOUR DIRECT WHATSAPP & EMAIL ROUTING
const DOCTORS_LIST = [
  {
    id: '1',
    name: 'Dr. Amina Bello',
    specialty: 'Cardiologist',
    whatsapp: '2347089304926',
    email: 'johnaanthony1@gmail.com',
    photo: IMG_HOST + '/api/portraits/women/44.jpg',
  },
  {
    id: '2',
    name: 'Dr. David Okafor',
    specialty: 'Pediatrician',
    whatsapp: '2347089304926',
    email: 'johnaanthony1@gmail.com',
    photo: IMG_HOST + '/api/portraits/men/32.jpg',
  },
  {
    id: '3',
    name: 'Dr. Sarah Mensah',
    specialty: 'Neurologist',
    whatsapp: '2347089304926',
    email: 'johnaanthony1@gmail.com',
    photo: IMG_HOST + '/api/portraits/women/68.jpg',
  },
  {
    id: '4',
    name: 'Dr. Samuel Adeyemi',
    specialty: 'General Surgeon',
    whatsapp: '2347089304926',
    email: 'johnaanthony1@gmail.com',
    photo: IMG_HOST + '/api/portraits/men/75.jpg',
  },
  {
    id: '5',
    name: 'General Outpatient',
    specialty: 'Reception Desk',
    whatsapp: HOSPITAL_RECEPTION_WHATSAPP,
    email: 'johnaanthony1@gmail.com',
    photo: IMG_HOST + '/api/portraits/men/11.jpg',
  },
];

export default function ContactScreen({ selectedDoctor, userProfile, onBookingSuccess }) {
    const getValidName = (rawName) =>
    rawName && rawName.trim() !== 'CityCare Patient' ? rawName : '';

  const [name, setName] = useState(getValidName(userProfile?.fullName));
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [department, setDepartment] = useState('Dr. Amina Bello (Cardiologist)');
  const [notes, setNotes] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (selectedDoctor) setDepartment(selectedDoctor);
  }, [selectedDoctor]);

  useEffect(() => {
    if (userProfile) {
      setName(getValidName(userProfile.fullName));
      setPhone(userProfile.phone || '');
    }
  }, [userProfile]);


  // Match selected doctor for direct WhatsApp and Email routing
  const matchedDoctor =
    DOCTORS_LIST.find((d) => department.includes(d.name)) || DOCTORS_LIST[4];

  const launchDoctorWhatsApp = (bookingData) => {
    const message =
      `*NEW CITYCARE HOSPITAL BOOKING*\n\n` +
      `*Specialist:* ${bookingData.department}\n` +
      `*Patient Name:* ${bookingData.name}\n` +
      `*Patient Phone:* ${bookingData.phone}\n` +
      `*Symptoms/Notes:* ${bookingData.notes || 'None provided'}\n` +
      `*Date:* ${bookingData.bookedAt}`;

    const waUrl = `${WA_BASE}${matchedDoctor.whatsapp}?text=${encodeURIComponent(message)}`;
    Linking.openURL(waUrl).catch(() => {
      Alert.alert('WhatsApp Not Found', 'Please make sure WhatsApp is installed on this device.');
    });
  };

  const handleSubmit = async (viaWhatsApp = false) => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Required Details', 'Please enter your full name and phone number.');
      return;
    }

    setIsSending(true);

    const bookingData = {
      name: name.trim(),
      phone: phone.trim(),
      department: department.trim() || 'General Outpatient Consultation',
      assignedDoctor: matchedDoctor.name,
      notes: notes.trim(),
      bookedAt: new Date().toLocaleDateString(),
    };

    try {
      // 1. Save to Live Firebase Cloud Database (Admin Desk + Patient My Visits)
      const docRef = await addDoc(collection(db, 'appointments'), {
        ...bookingData,
        status: 'PENDING',
        hospitalFeedback: `Routed to ${matchedDoctor.name}. Awaiting confirmation...`,
        createdAt: serverTimestamp(),
      });

      // 2. Send Email Notification via EmailJS
      await fetch(EMAILJS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            to_email: matchedDoctor.email,
            patient_name: bookingData.name,
            patient_phone: bookingData.phone,
            doctor_name: bookingData.department,
            notes: bookingData.notes || 'None provided',
          },
        }),
      });

      setName('');
      setPhone('');
      setNotes('');
      onBookingSuccess(docRef.id);

      if (viaWhatsApp) {
        launchDoctorWhatsApp(bookingData);
      } else {
        Alert.alert(
          'Booking Confirmed!',
          `Your consultation request has been sent to ${matchedDoctor.name} and logged at the hospital desk.`
        );
      }
    } catch (error) {
      Alert.alert('Upload Error', error.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={contactStyles.container}
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={contactStyles.header}>Schedule Consultation</Text>
        <Text style={contactStyles.subHeader}>
          Select your specialist—your request routes directly to them
        </Text>

        {/* INTERACTIVE HORIZONTAL DOCTOR SELECTOR */}
        <Text style={[contactStyles.label, { marginBottom: 10 }]}>1. Select Specialist *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
          {DOCTORS_LIST.map((doc) => {
            const isSelected = department.includes(doc.name);
            return (
              <TouchableOpacity
                key={doc.id}
                onPress={() => setDepartment(`${doc.name} (${doc.specialty})`)}
                style={{
                  width: 135,
                  backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: isSelected ? '#0056B3' : '#E2E8F0',
                  borderRadius: 14,
                  padding: 12,
                  marginRight: 10,
                  alignItems: 'center',
                }}
              >
                <Image
                  source={{ uri: doc.photo }}
                  style={{ width: 48, height: 48, borderRadius: 24, marginBottom: 8 }}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: 'bold',
                    color: isSelected ? '#0056B3' : '#0F172A',
                    textAlign: 'center',
                  }}
                  numberOfLines={1}
                >
                  {doc.name}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: '#64748B',
                    textAlign: 'center',
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {doc.specialty}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={contactStyles.formCard}>
          <Text style={contactStyles.label}>Selected Specialist / Time Slot</Text>
          <TextInput
            style={[
              contactStyles.input,
              { backgroundColor: '#EFF6FF', color: '#0056B3', fontWeight: '600' },
            ]}
            value={department}
            onChangeText={setDepartment}
          />

          <Text style={contactStyles.label}>Patient Full Name *</Text>
          <TextInput
            style={contactStyles.input}
            placeholder="e.g. Chinedu Okonkwo"
            value={name}
            onChangeText={setName}
          />

          <Text style={contactStyles.label}>Phone / WhatsApp Number *</Text>
          <TextInput
            style={contactStyles.input}
            placeholder="e.g. 0803 000 0000"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            
          />

          <Text style={contactStyles.label}>Symptoms or Reason for Visit</Text>
          <TextInput
            style={[contactStyles.input, contactStyles.textArea]}
            placeholder="Briefly describe your symptoms..."
            multiline
            value={notes}
            onChangeText={setNotes}
          />

          {/* PRIMARY BLUE SUBMIT BUTTON (CLEAN SINGLE-LINE TEXT) */}
          <TouchableOpacity
            style={[
              contactStyles.submitBtn,
              { paddingHorizontal: 16 },
              isSending && { opacity: 0.7 },
            ]}
            onPress={() => handleSubmit(false)}
            disabled={isSending}
          >
            {isSending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text
                  style={[contactStyles.submitText, { marginLeft: 8, fontSize: 15 }]}
                  numberOfLines={1}
                >
                  Confirm & Book Visit
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* DEDICATED GREEN WHATSAPP BUTTON */}
          <TouchableOpacity
            style={[
              contactStyles.submitBtn,
              {
                backgroundColor: '#16A34A',
                marginTop: 12,
                paddingHorizontal: 16,
              },
              isSending && { opacity: 0.7 },
            ]}
            onPress={() => handleSubmit(true)}
            disabled={isSending}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
              <Text
                style={[contactStyles.submitText, { marginLeft: 8, fontSize: 15 }]}
                numberOfLines={1}
              >
                Book via WhatsApp
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
