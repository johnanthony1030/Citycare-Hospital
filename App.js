import { useState, useEffect, useRef, useCallback } from 'react';
import { useFonts } from 'expo-font';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Linking,
  Alert,
  Image,
  Modal,
  TextInput,
  AppState,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from './src/config/firebase';
import HomeScreen from './src/screens/HomeScreen';
import DoctorsScreen from './src/screens/DoctorsScreen';
import ContactScreen from './src/screens/ContactScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import ProfileScreen from './src/screens/ProfileScreen';

SplashScreen.preventAutoHideAsync();

const STAFF_PIN = '1234';
const MY_BOOKING_IDS_KEY = '@citycare_my_booking_ids';
const USER_PROFILE_KEY = '@citycare_user_profile';
const THEME_PREFS_KEY = '@citycare_theme_prefs';

export default function App() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [isBooting, setIsBooting] = useState(true);
  const [activeTab, setActiveTab] = useState('Home');
  const [chosenDoctor, setChosenDoctor] = useState('');
  const [allAppointments, setAllAppointments] = useState([]);
  const [myBookingIds, setMyBookingIds] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');

  // Personal Profile & Theme State
  const [userProfile, setUserProfile] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [accentColor, setAccentColor] = useState('#0056B3');
  

  const appState = useRef(AppState.currentState);

    // Trigger fresh splash bootup & lock Admin Mode whenever user leaves and reopens the app (Native Mobile only)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let resumeTimer;
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState.match(/inactive|background/)) {
        setIsAdmin(false);
        setShowPinModal(false);
        setPinInput('');
        setActiveTab('Home');
        setIsBooting(true);
      } else if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        resumeTimer = setTimeout(() => setIsBooting(false), 1800);
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
      if (resumeTimer) clearTimeout(resumeTimer);
    };
  }, []);


    // Load CityCare iPhone Home Screen Logo & Icons on Web / iOS Safari
  useEffect(() => {
    if (Platform.OS === 'web') {
      const touchIcon = document.createElement('link');
      touchIcon.rel = 'apple-touch-icon';
      touchIcon.href = '/apple-touch-icon.png';
      document.head.appendChild(touchIcon);

      const metaCapable = document.createElement('meta');
      metaCapable.name = 'apple-mobile-web-app-capable';
      metaCapable.content = 'yes';
      document.head.appendChild(metaCapable);

      const style = document.createElement('style');
      style.textContent = `
        input:focus, textarea:focus {
          outline: none !important;
        }
        @font-face {
          font-family: 'ionicons';
          src: url('https://jsdelivr.net') format('truetype');
        }
        @font-face {
          font-family: 'FontAwesome5_Solid';
          src: url('https://jsdelivr.net') format('truetype');
        }
        @font-face {
          font-family: 'FontAwesome5_Regular';
          src: url('https://jsdelivr.net') format('truetype');
        }
      `;

      document.head.appendChild(style);
    }
  }, []);



    // Handle Android hardware back button across modals and tabs
  useEffect(() => {
    const onBackPress = () => {
      if (showPinModal) {
        setShowPinModal(false);
        setPinInput('');
        return true;
      }
      if (activeTab !== 'Home') {
        setActiveTab('Home');
        return true;
      }
      return false;
    };

    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [activeTab, showPinModal]);


  // Load saved profile, theme, booking IDs & connect live Firestore sync
  useEffect(() => {
    const initialBootTimer = setTimeout(() => setIsBooting(false), 2000);

    async function loadSavedData() {
      try {
        const [savedIds, savedProfile, savedTheme] = await Promise.all([
          AsyncStorage.getItem(MY_BOOKING_IDS_KEY),
          AsyncStorage.getItem(USER_PROFILE_KEY),
          AsyncStorage.getItem(THEME_PREFS_KEY),
        ]);
        if (savedIds) setMyBookingIds(JSON.parse(savedIds));
        if (savedTheme) {
          const parsedTheme = JSON.parse(savedTheme);
          setIsDarkMode(parsedTheme.isDarkMode ?? false);
          setAccentColor(parsedTheme.accentColor || '#0056B3');
        }
        if (savedProfile) {
          setUserProfile(JSON.parse(savedProfile));
        }
      } catch (e) {
        console.log('Init note:', e);
      } finally {
        setIsInitializing(false);
      }
    }
    loadSavedData();

    const q = query(collection(db, 'appointments'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const liveList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setAllAppointments(liveList);
      },
      (error) => console.log('Firestore sync note:', error.message)
    );

    return () => {
      clearTimeout(initialBootTimer);
      unsubscribe();
    };
  }, []);

  const onLayoutRootView = useCallback(async () => {
    await SplashScreen.hideAsync();
  }, []);

  const handleSaveProfile = async (profile, triggerSplash = false) => {
    setUserProfile(profile);
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
    if (triggerSplash) {
      setActiveTab('Home');
      setIsBooting(true);
      setTimeout(() => setIsBooting(false), 1800);
    }
  };

  const handleLogout = async () => {
    setUserProfile(null);
    setIsAdmin(false);
    setActiveTab('Home');
    await AsyncStorage.removeItem(USER_PROFILE_KEY);
  };

  const handleToggleDarkMode = async (val) => {
    setIsDarkMode(val);
    await AsyncStorage.setItem(THEME_PREFS_KEY, JSON.stringify({ isDarkMode: val, accentColor }));
  };

  const handleChangeAccentColor = async (hex) => {
    setAccentColor(hex);
    await AsyncStorage.setItem(THEME_PREFS_KEY, JSON.stringify({ isDarkMode, accentColor: hex }));
  };

  const handleBookingSuccess = async (newDocId) => {
    const updatedIds = [newDocId, ...myBookingIds];
    setMyBookingIds(updatedIds);
    await AsyncStorage.setItem(MY_BOOKING_IDS_KEY, JSON.stringify(updatedIds));
    setActiveTab('Appointments');
  };

  const visibleAppointments = isAdmin
    ? allAppointments
    : allAppointments.filter(
        (item) =>
          myBookingIds.includes(item.id) ||
          (userProfile?.phone && item.phone === userProfile.phone)
      );

    const handlePinVerify = () => {
    if (pinInput === STAFF_PIN) {
      setIsAdmin(true);
      setShowPinModal(false);
      setPinInput('');
      setActiveTab('Appointments');
      
    } else {
      if (Platform.OS === 'web') {
        window.alert('Access Denied: Incorrect Staff PIN.');
      } else {
        Alert.alert('Access Denied', 'Incorrect Staff PIN.');
      }
      setPinInput('');
    }
  };


  const handleBookDoctor = (doctorName) => {
    setChosenDoctor(doctorName);
    setActiveTab('Contact');
  };

  const handleEmergencyCall = () => {
    Alert.alert(
      'Emergency Ambulance Dispatch',
      'Call CityCare 24/7 Emergency Response (112)?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call Now', onPress: () => Linking.openURL('tel:112') },
      ]
    );
  };

  const chromeBg = isDarkMode ? '#0F172A' : '#FFFFFF';
  const chromeBorder = isDarkMode ? '#1E293B' : '#E2E8F0';
  const brandTitleColor = isDarkMode ? '#F8FAFC' : '#0F172A';

  if (isInitializing) {
    return null;
  }

 


  // 1. CITYCARE BOOTUP SPLASH SCREEN (ALWAYS DISPLAYS FIRST ON LAUNCH & REOPEN)
  if (isBooting) {
    return (
      <View
        style={[navStyles.splashContainer, { backgroundColor: chromeBg }]}
        onLayout={onLayoutRootView}
      >
        <StatusBar
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={chromeBg}
        />
        <Image
          source={require('./src/images/logo.png')}
          style={navStyles.splashLogo}
          resizeMode="contain"
        />
        <Text style={[navStyles.splashTitle, { color: brandTitleColor }]}>
          CityCare Specialist Hospital
        </Text>
        <Text style={navStyles.splashSubtitle}>
          {userProfile ? `Welcome back, ${userProfile.fullName}` : '24/7 Clinical Excellence & Patient Care'}
        </Text>
        <ActivityIndicator size="large" color={accentColor} style={{ marginTop: 28 }} />
        <Text style={navStyles.loadingHint}>Connecting securely...</Text>
      </View>
    );
  }

  // 2. MANDATORY LOGIN GATE (IF NOT SIGNED IN)
  if (!userProfile && !isAdmin) {
    return (
      <View
        style={[navStyles.safeArea, { backgroundColor: chromeBg }]}
        onLayout={onLayoutRootView}
      >
        <StatusBar
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={chromeBg}
        />
        <ProfileScreen
          userProfile={null}
          onSaveProfile={handleSaveProfile}
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          accentColor={accentColor}
          onChangeAccentColor={handleChangeAccentColor}
          onOpenStaffPortal={() => setShowPinModal(true)}
        />

        {/* HOSPITAL STAFF PIN MODAL (ACCESSIBLE BY HOLDING LOGO 1.5s) */}
        <Modal visible={showPinModal} transparent animationType="fade">
          <View style={navStyles.modalBackdrop}>
            <View style={navStyles.pinCard}>
              <Ionicons name="shield-checkmark" size={36} color={accentColor} style={{ marginBottom: 8 }} />
              <Text style={navStyles.pinTitle}>Hospital Staff Portal</Text>
              <Text style={navStyles.pinSub}>Enter 4-digit reception PIN to manage bookings</Text>

                            <TextInput
                style={[navStyles.pinInput, { borderColor: accentColor }]}
                placeholder="••••"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                value={pinInput}
                onChangeText={setPinInput}
              />


              <TouchableOpacity
                style={[navStyles.pinSubmitBtn, { backgroundColor: accentColor }]}
                onPress={handlePinVerify}
              >
                <Text style={navStyles.pinSubmitText}>Unlock Reception Desk</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ marginTop: 12 }}
                onPress={() => {
                  setShowPinModal(false);
                  setPinInput('');
                }}
              >
                <Text style={{ color: '#64748B', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // 3. MAIN AUTHENTICATED HOSPITAL APP
  return (
    <View
      style={[navStyles.safeArea, { backgroundColor: chromeBg }]}
      onLayout={onLayoutRootView}
    >
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={chromeBg}
      />

      {/* CLEAN PATIENT TOP HEADER BAR */}
      <View
        style={[
          navStyles.topBar,
          { backgroundColor: chromeBg, borderBottomColor: chromeBorder },
        ]}
      >
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center' }}
          activeOpacity={0.9}
          delayLongPress={1500}
          onLongPress={() => {
            if (isAdmin) {
              setIsAdmin(false);
              Alert.alert('Staff Mode Closed', 'Returned to private patient view.');
            } else {
              setShowPinModal(true);
            }
          }}
        >
          <Image
            source={require('./src/images/logo.png')}
            style={navStyles.logoImg}
            resizeMode="contain"
          />
          <View style={{ marginLeft: 8 }}>
            <Text style={[navStyles.brandMainText, { color: brandTitleColor }]}>CityCare</Text>
            <Text style={[navStyles.brandSubText, { color: accentColor }]}>
              SPECIALIST HOSPITAL
            </Text>
          </View>
        </TouchableOpacity>

        {isAdmin ? (
          <TouchableOpacity
            style={[navStyles.emergencyBtn, { backgroundColor: '#DBEAFE' }]}
            onPress={() => setIsAdmin(false)}
          >
            <Ionicons name="log-out-outline" size={14} color="#1D4ED8" />
            <Text style={[navStyles.emergencyTag, { color: '#1D4ED8' }]}>Exit Desk</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={navStyles.emergencyBtn} onPress={handleEmergencyCall}>
            <Ionicons name="call" size={14} color="#DC2626" />
            <Text style={navStyles.emergencyTag}>112</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ACTIVE SCREEN DISPLAY */}
      <View style={[navStyles.screenArea, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
        {activeTab === 'Home' && <HomeScreen onNavigate={setActiveTab} />}
        {activeTab === 'Doctors' && <DoctorsScreen onSelectDoctor={handleBookDoctor} />}
        {activeTab === 'Contact' && (
          <ContactScreen
            selectedDoctor={chosenDoctor}
            userProfile={userProfile}
            onBookingSuccess={handleBookingSuccess}
          />
        )}
        {activeTab === 'Appointments' && (
          <AppointmentsScreen
            appointments={visibleAppointments}
            isAdmin={isAdmin}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'Profile' && (
          <ProfileScreen
            userProfile={userProfile}
            onSaveProfile={handleSaveProfile}
            onLogout={handleLogout}
            isDarkMode={isDarkMode}
            onToggleDarkMode={handleToggleDarkMode}
            accentColor={accentColor}
            onChangeAccentColor={handleChangeAccentColor}
            onOpenStaffPortal={() => setShowPinModal(true)}
          />
        )}
      </View>

      {/* 5-TAB ENTERPRISE BOTTOM NAVIGATION BAR */}
      <View
        style={[
          navStyles.bottomBar,
          { backgroundColor: chromeBg, borderTopColor: chromeBorder },
        ]}
      >
        <TouchableOpacity style={navStyles.tabBtn} onPress={() => setActiveTab('Home')}>
          <Ionicons
            name={activeTab === 'Home' ? 'home' : 'home-outline'}
            size={20}
            color={activeTab === 'Home' ? accentColor : '#64748B'}
          />
          <Text
            style={[
              navStyles.tabText,
              activeTab === 'Home' && { color: accentColor, fontWeight: 'bold' },
            ]}
          >
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={navStyles.tabBtn} onPress={() => setActiveTab('Doctors')}>
          <FontAwesome5
            name="user-md"
            size={18}
            color={activeTab === 'Doctors' ? accentColor : '#64748B'}
          />
          <Text
            style={[
              navStyles.tabText,
              activeTab === 'Doctors' && { color: accentColor, fontWeight: 'bold' },
            ]}
          >
            Doctors
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={navStyles.tabBtn} onPress={() => setActiveTab('Contact')}>
          <Ionicons
            name={activeTab === 'Contact' ? 'add-circle' : 'add-circle-outline'}
            size={21}
            color={activeTab === 'Contact' ? accentColor : '#64748B'}
          />
          <Text
            style={[
              navStyles.tabText,
              activeTab === 'Contact' && { color: accentColor, fontWeight: 'bold' },
            ]}
          >
            Book
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={navStyles.tabBtn} onPress={() => setActiveTab('Appointments')}>
          <Ionicons
            name={activeTab === 'Appointments' ? 'folder-open' : 'folder-open-outline'}
            size={20}
            color={activeTab === 'Appointments' ? accentColor : '#64748B'}
          />
          <Text
            style={[
              navStyles.tabText,
              activeTab === 'Appointments' && { color: accentColor, fontWeight: 'bold' },
            ]}
          >
            {isAdmin ? `Desk (${visibleAppointments.length})` : `Visits (${visibleAppointments.length})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={navStyles.tabBtn} onPress={() => setActiveTab('Profile')}>
          <Ionicons
            name={activeTab === 'Profile' ? 'person' : 'person-outline'}
            size={20}
            color={activeTab === 'Profile' ? accentColor : '#64748B'}
          />
          <Text
            style={[
              navStyles.tabText,
              activeTab === 'Profile' && { color: accentColor, fontWeight: 'bold' },
            ]}
          >
            {userProfile ? userProfile.fullName.split(' ')[0] : 'Profile'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* HOSPITAL STAFF PIN MODAL */}
      <Modal visible={showPinModal} transparent animationType="fade">
        <View style={navStyles.modalBackdrop}>
          <View style={navStyles.pinCard}>
            <Ionicons name="shield-checkmark" size={36} color={accentColor} style={{ marginBottom: 8 }} />
            <Text style={navStyles.pinTitle}>Hospital Staff Portal</Text>
            <Text style={navStyles.pinSub}>Enter 4-digit reception PIN to manage bookings</Text>

            <TextInput
              style={[navStyles.pinInput, { borderColor: accentColor }]}
              placeholder="••••"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              value={pinInput}
              onChangeText={setPinInput}
            />

            <TouchableOpacity
              style={[navStyles.pinSubmitBtn, { backgroundColor: accentColor }]}
              onPress={handlePinVerify}
            >
              <Text style={navStyles.pinSubmitText}>Unlock Reception Desk</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ marginTop: 12 }}
              onPress={() => {
                setShowPinModal(false);
                setPinInput('');
              }}
            >
              <Text style={{ color: '#64748B', fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const navStyles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashLogo: { width: 165, height: 165, marginBottom: 14 },
  splashTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  splashSubtitle: { fontSize: 14, color: '#64748B', marginTop: 6, textAlign: 'center', fontWeight: '600' },
  loadingHint: { fontSize: 12, color: '#94A3B8', marginTop: 10, fontWeight: '600' },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  logoImg: { width: 46, height: 46 },
  brandMainText: { fontSize: 18, fontWeight: 'bold', lineHeight: 20 },
  brandSubText: { fontSize: 9.5, fontWeight: '700', letterSpacing: 0.8 },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  emergencyTag: { color: '#DC2626', fontWeight: 'bold', fontSize: 12, marginLeft: 5 },
  screenArea: { flex: 1 },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  tabBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 10.5, color: '#64748B', fontWeight: '600', marginTop: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pinCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  pinTitle: { fontSize: 19, fontWeight: 'bold', color: '#0F172A' },
  pinSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4, marginBottom: 16 },
  pinInput: {
    width: '60%',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 10,
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 16,
  },
  pinSubmitBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  pinSubmitText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
});
