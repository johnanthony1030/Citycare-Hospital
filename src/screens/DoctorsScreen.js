import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, TextInput, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doctorStyles } from '../styles/DoctorsStyles';

const IMG_HOST = 'https://randomuser.me';

const SPECIALTY_FILTERS = ['All', 'Cardiologist', 'Pediatrician', 'Neurologist', 'Surgeon'];

const DOCTORS = [
  {
    id: '1',
    name: 'Dr. Amina Bello',
    specialty: 'Senior Cardiologist • 12 Yrs Exp',
    fee: '₦25,000 Consultation',
    bio: 'Fellow of the West African College of Physicians. Specializes in interventional cardiology, hypertension, and heart failure management.',
    slots: ['09:30 AM', '11:00 AM', '02:30 PM', '04:00 PM'],
    status: 'Available Today',
    photo: { uri: IMG_HOST + '/api/portraits/women/44.jpg' },
  },
  {
    id: '2',
    name: 'Dr. David Okafor',
    specialty: 'Chief Pediatrician • 15 Yrs Exp',
    fee: '₦20,000 Consultation',
    bio: 'Dedicated child health specialist focusing on neonatal care, childhood immunizations, and pediatric nutrition.',
    slots: ['10:00 AM', '01:00 PM', '03:30 PM'],
    status: 'Available Today',
    photo: { uri: IMG_HOST + '/api/portraits/men/32.jpg' },
  },
  {
    id: '3',
    name: 'Dr. Sarah Mensah',
    specialty: 'Consultant Neurologist • 9 Yrs Exp',
    fee: '₦30,000 Consultation',
    bio: 'Expert in migraine management, stroke rehabilitation, and neuro-diagnostic evaluations.',
    slots: ['09:00 AM', '12:30 PM', '04:15 PM'],
    status: 'Next Slot: Tomorrow',
    photo: { uri: IMG_HOST + '/api/portraits/women/68.jpg' },
  },
  {
    id: '4',
    name: 'Dr. Samuel Adeyemi',
    specialty: 'General Surgeon • 14 Yrs Exp',
    fee: '₦28,000 Consultation',
    bio: 'Consultant laparoscopic and general surgeon experienced in minimally invasive surgical procedures.',
    slots: ['11:30 AM', '02:00 PM', '05:00 PM'],
    status: 'Available Today',
    photo: { uri: IMG_HOST + '/api/portraits/men/75.jpg' },
  },
];

export default function DoctorsScreen({ onSelectDoctor }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [profileModalDoc, setProfileModalDoc] = useState(null);

  const filteredDoctors = DOCTORS.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.specialty.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' ||
      doc.specialty.toLowerCase().includes(selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={doctorStyles.container} showsVerticalScrollIndicator={false}>
        <Text style={doctorStyles.header}>Medical Specialists</Text>
        <Text style={doctorStyles.subHeader}>Filter by department or search by name</Text>

        {/* SEARCH BAR */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#CBD5E1',
            paddingHorizontal: 12,
            marginBottom: 12,
          }}
        >
          <Ionicons name="search" size={20} color="#64748B" />
          <TextInput
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 15 }}
            placeholder="Search cardiologist, Dr. Amina..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* SPECIALTY FILTER CHIPS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {SPECIALTY_FILTERS.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={{
                  backgroundColor: isActive ? '#0056B3' : '#FFFFFF',
                  paddingVertical: 7,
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
                    fontSize: 12,
                  }}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filteredDoctors.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 30 }}>
            <Ionicons name="search-outline" size={40} color="#94A3B8" />
            <Text style={{ color: '#64748B', marginTop: 8, fontSize: 14 }}>
              No specialists found matching your filter.
            </Text>
          </View>
        ) : (
          filteredDoctors.map((doc) => (
            <TouchableOpacity
              key={doc.id}
              style={doctorStyles.card}
              onPress={() => setProfileModalDoc(doc)}
            >
              <View style={doctorStyles.leftRow}>
                <Image source={doc.photo} style={doctorStyles.avatar} resizeMode="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={doctorStyles.docName}>{doc.name}</Text>
                  <Text style={doctorStyles.specialty}>{doc.specialty}</Text>
                  <Text style={doctorStyles.status}>● {doc.status}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={doctorStyles.bookSmallBtn}
                onPress={() => onSelectDoctor(doc.name)}
              >
                <Text style={doctorStyles.bookSmallText}>Book</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* DOCTOR PROFILE BOTTOM MODAL */}
      <Modal visible={!!profileModalDoc} transparent animationType="slide">
        <View style={doctorStyles.modalBackdrop}>
          {profileModalDoc && (
            <View style={doctorStyles.modalSheet}>
              <View style={doctorStyles.modalHeaderRow}>
                <Image source={profileModalDoc.photo} style={doctorStyles.modalAvatar} />
                <View style={{ flex: 1 }}>
                  <Text style={doctorStyles.modalName}>{profileModalDoc.name}</Text>
                  <Text style={doctorStyles.modalSpec}>{profileModalDoc.specialty}</Text>
                  <Text style={doctorStyles.feeBadge}>{profileModalDoc.fee}</Text>
                </View>
              </View>

              <Text style={doctorStyles.bioText}>{profileModalDoc.bio}</Text>

              <Text style={doctorStyles.slotTitle}>Available Consultation Slots:</Text>
              <View style={doctorStyles.slotRow}>
                {profileModalDoc.slots.map((slot) => (
                  <TouchableOpacity
                    key={slot}
                    style={doctorStyles.slotPill}
                    onPress={() => {
                      const docLabel = `${profileModalDoc.name} (${slot})`;
                      setProfileModalDoc(null);
                      onSelectDoctor(docLabel);
                    }}
                  >
                    <Text style={doctorStyles.slotText}>{slot}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={doctorStyles.modalBookBtn}
                onPress={() => {
                  const name = profileModalDoc.name;
                  setProfileModalDoc(null);
                  onSelectDoctor(name);
                }}
              >
                <Text style={doctorStyles.modalBookText}>Book Consultation Now</Text>
              </TouchableOpacity>

              <TouchableOpacity style={doctorStyles.modalCloseBtn} onPress={() => setProfileModalDoc(null)}>
                <Text style={doctorStyles.modalCloseText}>Close Profile</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
