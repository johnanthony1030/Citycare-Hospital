import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { homeStyles } from '../styles/HomeStyles';

const EQUIPMENT = [
  {
    id: '1',
    tag: 'RADIOLOGY',
    name: '3.0 Tesla MRI Scanner',
    desc: 'High-resolution non-invasive body imaging',
    image: require('../images/mri.jpg'),
  },
  {
    id: '2',
    tag: 'SURGERY',
    name: 'Hybrid Operating Theater',
    desc: 'Advanced sterile surgical & cardiac suite',
    image: require('../images/surgery.jpg'),
  },
  {
    id: '3',
    tag: 'DIAGNOSTICS',
    name: 'Automated Clinical Lab',
    desc: 'Rapid hematology & pathology analysis',
    image: require('../images/lab.jpg'),
  },
];

export default function HomeScreen({ onNavigate }) {
  return (
    <ScrollView style={homeStyles.container} showsVerticalScrollIndicator={false}>
      {/* HOSPITAL FACILITY HERO BANNER */}
      <View style={homeStyles.headerCard}>
        <Image
          source={require('../images/hospital.jpg')}
          style={homeStyles.heroImage}
          resizeMode="cover"
        />
        <View style={homeStyles.heroOverlay}>
          <View style={homeStyles.badgeRow}>
            <Ionicons name="shield-checkmark" size={16} color="#BAE6FD" />
            <Text style={homeStyles.badge}>ACCREDITED 24/7 MEDICAL CENTER</Text>
          </View>
          <Text style={homeStyles.heroTitle}>CityCare Specialist Hospital</Text>
          <Text style={homeStyles.heroSubtitle}>
            Consult top-rated doctors, schedule lab tests, and manage your family’s healthcare seamlessly.
          </Text>
          <TouchableOpacity style={homeStyles.primaryBtn} onPress={() => onNavigate('Contact')}>
            <Ionicons name="calendar" size={18} color="#004B9B" />
            <Text style={homeStyles.primaryBtnText}>Book an Appointment</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* CLINICAL DEPARTMENTS WITH VECTOR ICONS */}
      <View style={homeStyles.sectionHeaderRow}>
        <Text style={homeStyles.sectionTitle}>Clinical Departments</Text>
        <TouchableOpacity onPress={() => onNavigate('Doctors')}>
          <Text style={homeStyles.seeAllText}>Find Doctors →</Text>
        </TouchableOpacity>
      </View>

      <View style={homeStyles.grid}>
        <TouchableOpacity style={homeStyles.serviceBox} onPress={() => onNavigate('Doctors')}>
          <View style={homeStyles.iconCircle}>
            <Ionicons name="heart" size={22} color="#DC2626" />
          </View>
          <Text style={homeStyles.serviceName}>Cardiology</Text>
          <Text style={homeStyles.serviceDesc}>Heart & vascular care</Text>
        </TouchableOpacity>

        <TouchableOpacity style={homeStyles.serviceBox} onPress={() => onNavigate('Doctors')}>
          <View style={homeStyles.iconCircle}>
            <MaterialCommunityIcons name="stethoscope" size={22} color="#0056B3" />
          </View>
          <Text style={homeStyles.serviceName}>General Medicine</Text>
          <Text style={homeStyles.serviceDesc}>Outpatient & checkups</Text>
        </TouchableOpacity>

        <TouchableOpacity style={homeStyles.serviceBox} onPress={() => onNavigate('Doctors')}>
          <View style={homeStyles.iconCircle}>
            <MaterialCommunityIcons name="baby-face-outline" size={22} color="#0284C7" />
          </View>
          <Text style={homeStyles.serviceName}>Pediatrics</Text>
          <Text style={homeStyles.serviceDesc}>Infant & child wellness</Text>
        </TouchableOpacity>

        <TouchableOpacity style={homeStyles.serviceBox} onPress={() => onNavigate('Doctors')}>
          <View style={homeStyles.iconCircle}>
            <Ionicons name="flask" size={22} color="#7C3AED" />
          </View>
          <Text style={homeStyles.serviceName}>Diagnostics Lab</Text>
          <Text style={homeStyles.serviceDesc}>MRI, CT scans & bloodwork</Text>
        </TouchableOpacity>
      </View>

      {/* REAL MEDICAL EQUIPMENT GALLERY */}
      <Text style={homeStyles.sectionTitle}>Our Medical Technology</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {EQUIPMENT.map((item) => (
          <View key={item.id} style={homeStyles.equipmentCard}>
            <Image
              source={item.image}
              style={homeStyles.equipmentImg}
              resizeMode="cover"
            />
            <View style={homeStyles.equipmentInfo}>
              <Text style={homeStyles.equipmentTag}>{item.tag}</Text>
              <Text style={homeStyles.equipmentTitle}>{item.name}</Text>
              <Text style={homeStyles.equipmentSub}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </ScrollView>
  );
}
