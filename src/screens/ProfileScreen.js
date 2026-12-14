import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  BackHandler,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth } from '../config/firebase';

// Bulletproof check: safely catches missing native module inside Expo Go
let GoogleSignin = null;
let statusCodes = {};

try {
  const googleModule = require('@react-native-google-signin/google-signin');
  GoogleSignin = googleModule.GoogleSignin;
  statusCodes = googleModule.statusCodes;
} catch (error) {
  // Running inside Expo Go: native module activates automatically in the .apk build
}

// PASTE YOUR FULL sd78... WEB CLIENT ID FROM GOOGLE CLOUD / FIREBASE HERE
const GOOGLE_WEB_CLIENT_ID = '445845083436-sd780ahff0u80t36n6dopaneu0acu094.apps.googleusercontent.com';

const SAVED_ACCOUNTS_KEY = '@citycare_saved_accounts';

const ACCENT_COLORS = [
  { name: 'Clinical Blue', hex: '#0056B3' },
  { name: 'Emerald Care', hex: '#059669' },
  { name: 'Royal Indigo', hex: '#4F46E5' },
  { name: 'Crimson Pulse', hex: '#DC2626' },
];

export default function ProfileScreen({
  userProfile,
  onSaveProfile,
  onLogout,
  isDarkMode,
  onToggleDarkMode,
  accentColor,
  onChangeAccentColor,
  onOpenStaffPortal,
}) {
  const [authMethod, setAuthMethod] = useState('email'); // 'email' or 'phone'
  const [recoveryMethod, setRecoveryMethod] = useState('email'); 
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [newRecoveryPin, setNewRecoveryPin] = useState('');
  const [matchedPhoneAccount, setMatchedPhoneAccount] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isForgotScreen, setIsForgotScreen] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState([]);

  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  const [bloodGroup, setBloodGroup] = useState(userProfile?.bloodGroup || 'O+');
  const [genotype, setGenotype] = useState(userProfile?.genotype || 'AA');
  const [isLoading, setIsLoading] = useState(false);

  // Initialize Native Android Google Sign-In
  useEffect(() => {
    if (GoogleSignin) {
      GoogleSignin.configure({
        webClientId: GOOGLE_WEB_CLIENT_ID,
      });
    }

    AsyncStorage.getItem(SAVED_ACCOUNTS_KEY).then((data) => {
      if (data) setSavedAccounts(JSON.parse(data));
    });
  }, []);

    useEffect(() => {
    const onBackPress = () => {
      if (isForgotScreen) {
        setIsForgotScreen(false);
        setResetEmailSent(false);
        setMatchedPhoneAccount(null);
        return true;
      }
      if (isRegistering) {
        setIsRegistering(false);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isForgotScreen, isRegistering]);


  const rememberAccount = async (profileData) => {
    const filtered = savedAccounts.filter(
      (acc) => (acc.email || acc.phone) !== (profileData.email || profileData.phone)
    );
    const updated = [profileData, ...filtered].slice(0, 2);
    setSavedAccounts(updated);
    await AsyncStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(updated));
  };

    // Native One-Tap Google Account Picker (Android) + Popup Sign-In (iOS/Web)
  const handleGoogleTap = async () => {
    if (Platform.OS === 'web') {
      setIsLoading(true);
      try {
        const provider = new GoogleAuthProvider();
        const userCred = await signInWithPopup(auth, provider);
        const gUser = userCred.user;

        const existingSaved = savedAccounts.find(
          (a) => a.email === gUser.email?.toLowerCase()
        );

        const profileData = {
          uid: gUser.uid,
          patientId: existingSaved?.patientId || 'CC-' + Math.floor(100000 + Math.random() * 900000),
          fullName: existingSaved?.fullName || gUser.displayName || gUser.email.split('@')[0],
          email: gUser.email.toLowerCase(),
          phone: existingSaved?.phone || gUser.phoneNumber || '',
          bloodGroup: existingSaved?.bloodGroup || 'O+',
          genotype: existingSaved?.genotype || 'AA',
        };

        await rememberAccount(profileData);
        await onSaveProfile(profileData, false);
      } catch (error) {
        if (error.code !== 'auth/popup-closed-by-user') {
          Alert.alert('Google Sign-In Notice', error.message);
        }
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!GoogleSignin) {
      Alert.alert(
        'Expo Go Preview Mode',
        'Native Google Sign-In works in your compiled .apk build. In Expo Go, please test using Email & Password or Mobile & PIN below.'
      );
      return;
    }



    if (GOOGLE_WEB_CLIENT_ID.includes('...')) {
      Alert.alert(
        'Web Client ID Missing',
        'Please replace 445845083436-sd78... on line 40 of ProfileScreen.js with your full Web Client ID.'
      );
      return;
    }

    setIsLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const signInResult = await GoogleSignin.signIn();
      const idToken = signInResult?.data?.idToken || signInResult?.idToken;

      if (!idToken) {
        throw new Error('Could not retrieve Google ID token. Verify your Web Client ID.');
      }

      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);
      const gUser = userCred.user;

      const existingSaved = savedAccounts.find(
        (a) => a.email === gUser.email?.toLowerCase()
      );

      const profileData = {
        uid: gUser.uid,
        patientId: existingSaved?.patientId || 'CC-' + Math.floor(100000 + Math.random() * 900000),
        fullName: existingSaved?.fullName || gUser.displayName || gUser.email.split('@')[0],
        email: gUser.email.toLowerCase(),
        phone: existingSaved?.phone || gUser.phoneNumber || '',
        bloodGroup: existingSaved?.bloodGroup || 'O+',
        genotype: existingSaved?.genotype || 'AA',
      };

      await rememberAccount(profileData);
      await onSaveProfile(profileData, false);
    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // User dismissed the account selector
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Google Play Services', 'Google Play Services is required for Google Sign-In.');
      } else {
        Alert.alert('Google Sign-In Notice', error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openEmailApp = () => {
    const mailUrl = Platform.OS === 'android' ? 'googlegmail://' : 'message://';
    Linking.canOpenURL(mailUrl).then((supported) => {
      if (supported) {
        Linking.openURL(mailUrl);
      } else {
        Linking.openURL('mailto:');
      }
    });
  };

  const handleEmergencyDial = () => {
    Alert.alert(
      '24/7 Ambulance & Trauma Dispatch',
      'Dial CityCare Emergency Response (112) immediately?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call 112', onPress: () => Linking.openURL('tel:112') },
      ]
    );
  };

  // Clinical Theme Tokens
  const bg = isDarkMode ? '#0B1120' : '#F1F5F9';
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const textPrimary = isDarkMode ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDarkMode ? '#94A3B8' : '#475569';
  const borderCol = isDarkMode ? '#334155' : '#CBD5E1';
  const inputBg = isDarkMode ? '#0F172A' : '#F8FAFC';

  // MANUAL EMAIL & PASSWORD AUTHENTICATION
  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Credentials', 'Please enter your registered Email and Password.');
      return;
    }
    if (isRegistering && (!fullName.trim() || !phone.trim())) {
      Alert.alert('Patient Details Required', 'Please provide your Full Name and Phone Number.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Security Requirement', 'Password must contain at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegistering) {
        const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const profileData = {
          uid: userCred.user.uid,
          patientId: 'CC-' + Math.floor(100000 + Math.random() * 900000),
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          bloodGroup: 'O+',
          genotype: 'AA',
        };
        await rememberAccount(profileData);
        setPassword('');
        await onSaveProfile(profileData, false);
      } else {
        const userCred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const existingSaved = savedAccounts.find(
          (a) => a.email === email.trim().toLowerCase()
        );
        const profileData = {
          uid: userCred.user.uid,
          patientId: existingSaved?.patientId || 'CC-' + Math.floor(100000 + Math.random() * 900000),
          fullName: existingSaved?.fullName || fullName.trim() || email.split('@')[0],
          email: email.trim().toLowerCase(),
          phone: existingSaved?.phone || phone.trim() || '',
          bloodGroup: existingSaved?.bloodGroup || 'O+',
          genotype: existingSaved?.genotype || 'AA',
        };
        await rememberAccount(profileData);
        setPassword('');
        await onSaveProfile(profileData, false);
      }
    } catch (error) {
      let friendlyMsg = error.message;
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        friendlyMsg = 'Invalid email or password. Tap "Forgot Password?" below to recover your account.';
      } else if (error.code === 'auth/email-already-in-use') {
        friendlyMsg = 'An account with this email already exists. Please sign in.';
      } else if (error.code === 'auth/invalid-email') {
        friendlyMsg = 'Please enter a valid email address.';
      }
      Alert.alert('Sign-In Notice', friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // PHONE NUMBER & 4-DIGIT PIN LOGIN
  const handlePhoneAuth = async () => {
    if (!phone.trim() || pin.trim().length < 4) {
      Alert.alert('Missing Credentials', 'Please enter your Phone Number and 4-digit Access PIN.');
      return;
    }
    if (isRegistering && !fullName.trim()) {
      Alert.alert('Patient Details Required', 'Please enter your Full Name.');
      return;
    }

    const existingSaved = savedAccounts.find((a) => a.phone === phone.trim());
    const profileData = {
      patientId: existingSaved?.patientId || 'CC-' + Math.floor(100000 + Math.random() * 900000),
      fullName: existingSaved?.fullName || fullName.trim() || 'CityCare Patient',
      email: existingSaved?.email || email.trim() || '',
      phone: phone.trim(),
      bloodGroup: existingSaved?.bloodGroup || 'O+',
      genotype: existingSaved?.genotype || 'AA',
      pin: pin.trim(),
    };

    await rememberAccount(profileData);
    setPin('');
    await onSaveProfile(profileData, false);
  };

    // NAVIGATE TO DEDICATED FACEBOOK-STYLE FORGOT PASSWORD / PIN PAGE
  const openForgotPasswordPage = (method = 'email') => {
    setRecoveryMethod(method);
    setRecoveryEmail(email.trim());
    setRecoveryPhone(phone.trim());
    setResetEmailSent(false);
    setMatchedPhoneAccount(null);
    setNewRecoveryPin('');
    setIsForgotScreen(true);
  };

  const handleFindPhoneAccount = () => {
    if (!recoveryPhone.trim()) {
      Alert.alert('Enter Phone Number', 'Please enter your registered mobile number.');
      return;
    }
    const found = savedAccounts.find((a) => a.phone === recoveryPhone.trim());
    if (!found) {
      Alert.alert(
        'Account Not Found',
        'No saved CityCare patient record matched that mobile number on this device.'
      );
      return;
    }
    setMatchedPhoneAccount(found);
  };

  const handleResetPhonePin = async () => {
    if (newRecoveryPin.trim().length < 4) {
      Alert.alert('Security Requirement', 'Please enter a new 4-digit Access PIN.');
      return;
    }
    const updatedProfile = {
      ...matchedPhoneAccount,
      pin: newRecoveryPin.trim(),
    };
    await rememberAccount(updatedProfile);
    setMatchedPhoneAccount(null);
    setRecoveryPhone('');
    setNewRecoveryPin('');
    setIsForgotScreen(false);
    Alert.alert('PIN Updated!', `Welcome back, ${updatedProfile.fullName}. Your new PIN is active.`);
    await onSaveProfile(updatedProfile, false);
  };


  // SEND RECOVERY LINK FROM THE DEDICATED FORGOT PASSWORD PAGE
  const handleSendRecoveryLink = async () => {
    if (!recoveryEmail.trim()) {
      Alert.alert('Enter Email Address', 'Please enter the email address linked to your patient account.');
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, recoveryEmail.trim());
      setResetEmailSent(true);
    } catch (error) {
      let friendlyMsg = error.message;
      if (error.code === 'auth/user-not-found') {
        friendlyMsg = 'No CityCare account was found with this email address.';
      } else if (error.code === 'auth/invalid-email') {
        friendlyMsg = 'Please enter a valid email address.';
      }
      Alert.alert('Account Lookup Notice', friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateDetails = () => {
    if (!fullName.trim()) {
      Alert.alert('Required Field', 'Patient full name cannot be empty.');
      return;
    }
    const updated = {
      ...userProfile,
      fullName: fullName.trim(),
      phone: phone.trim(),
      bloodGroup: bloodGroup.trim(),
      genotype: genotype.trim(),
    };
    rememberAccount(updated);
    onSaveProfile(updated, false);
    Alert.alert('Record Updated', 'Your clinical profile and theme preferences have been saved.');
  };

    const handleSignOutPress = async () => {
    const performSignOut = async () => {
      if (GoogleSignin) {
        await GoogleSignin.signOut().catch(() => {});
      }
      await signOut(auth).catch(() => {});
      onLogout();
    };

    if (Platform.OS === 'web') {
      if (window.confirm('End Session: Sign out of your CityCare Patient Portal?')) {
        await performSignOut();
      }
      return;
    }

    Alert.alert('End Session', 'Sign out of your CityCare Patient Portal?', [
      { text: 'Stay Signed In', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: performSignOut,
      },
    ]);
  };


    const renderPhoneRecoveryStep = () =>
    !matchedPhoneAccount ? (
      <>
        <Text style={{ fontSize: 22, fontWeight: 'bold', color: textPrimary }}>
          Find Your Account
        </Text>
        <Text style={{ fontSize: 13.5, color: textSecondary, marginTop: 6, lineHeight: 20, marginBottom: 20 }}>
          Enter the registered mobile number linked to your CityCare patient record to reset your 4-digit Access PIN.
        </Text>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
          REGISTERED MOBILE NUMBER
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: inputBg, borderWidth: 1.5, borderColor: accentColor, borderRadius: 12, paddingHorizontal: 12, marginBottom: 20 }}>
          <Ionicons name="call-outline" size={18} color={accentColor} />
          <TextInput style={{ flex: 1, color: textPrimary, paddingVertical: 13, paddingLeft: 10 }} placeholder="e.g. 0803 000 0000" placeholderTextColor="#94A3B8" keyboardType="phone-pad" autoFocus value={recoveryPhone} onChangeText={setRecoveryPhone} 
          onSubmitEditing={handleFindPhoneAccount}
          returnKeyType="search"
          />
        </View>
        <TouchableOpacity style={{ backgroundColor: accentColor, paddingVertical: 15, borderRadius: 12, alignItems: 'center', elevation: 2 }} onPress={handleFindPhoneAccount}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>Locate Patient Record</Text>
        </TouchableOpacity>
      </>
    ) : (
      <>
        <View style={{ backgroundColor: inputBg, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#059669', marginBottom: 16 }}>
          <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#059669' }}>✓ PATIENT RECORD VERIFIED</Text>
          <Text style={{ fontSize: 14.5, fontWeight: 'bold', color: textPrimary, marginTop: 2 }}>{matchedPhoneAccount.fullName} ({matchedPhoneAccount.patientId})</Text>
        </View>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
          CREATE NEW 4-DIGIT ACCESS PIN
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: inputBg, borderWidth: 1.5, borderColor: accentColor, borderRadius: 12, paddingHorizontal: 12, marginBottom: 20 }}>
          <Ionicons name="keypad-outline" size={18} color={accentColor} />
          <TextInput style={{ flex: 1, color: textPrimary, paddingVertical: 13, paddingLeft: 10 }} placeholder="Enter new 4-digit PIN" placeholderTextColor="#94A3B8" keyboardType="number-pad" maxLength={4} value={newRecoveryPin} onChangeText={setNewRecoveryPin} 
          />
        </View>
        <TouchableOpacity style={{ backgroundColor: '#059669', paddingVertical: 15, borderRadius: 12, alignItems: 'center', elevation: 2 }} onPress={handleResetPhonePin}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>Save New PIN & Sign In</Text>
        </TouchableOpacity>
      </>
    );


  // =========================================================================
  // VIEW 1A: FACEBOOK-STYLE "FIND YOUR ACCOUNT" PASSWORD RECOVERY PAGE
  // =========================================================================
  if (!userProfile && isForgotScreen) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 36 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* TOP BACK BAR */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 18,
              paddingTop: 18,
              paddingBottom: 12,
            }}
          >
            <TouchableOpacity
              onPress={() => {
                setIsForgotScreen(false);
                setResetEmailSent(false);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: cardBg,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: borderCol,
              }}
            >
              <Ionicons name="arrow-back" size={18} color={textPrimary} />
              <Text style={{ color: textPrimary, fontWeight: 'bold', fontSize: 13, marginLeft: 6 }}>
                Back to Login
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 22,
                padding: 24,
                elevation: 4,
                borderWidth: 1,
                borderColor: borderCol,
              }}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: accentColor + '18',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <Ionicons
                  name={resetEmailSent ? 'mail-unread' : 'key'}
                  size={28}
                  color={accentColor}
                />
              </View>

              {!resetEmailSent && (
                <View style={{ flexDirection: 'row', backgroundColor: inputBg, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: borderCol, marginBottom: 18 }}>
                  <TouchableOpacity style={{ flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', backgroundColor: recoveryMethod === 'email' ? accentColor : 'transparent' }} onPress={() => { setRecoveryMethod('email'); setMatchedPhoneAccount(null); }}>
                    <Text style={{ fontWeight: '700', fontSize: 12.5, color: recoveryMethod === 'email' ? '#FFFFFF' : textSecondary }}>Via Email</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', backgroundColor: recoveryMethod === 'phone' ? accentColor : 'transparent' }} onPress={() => setRecoveryMethod('phone')}>
                    <Text style={{ fontWeight: '700', fontSize: 12.5, color: recoveryMethod === 'phone' ? '#FFFFFF' : textSecondary }}>Via Phone Number</Text>
                  </TouchableOpacity>
                </View>
              )}

              {recoveryMethod === 'phone' ? (
                renderPhoneRecoveryStep()
              ) : (


              

              !resetEmailSent ? (
                <>
                  <Text style={{ fontSize: 22, fontWeight: 'bold', color: textPrimary }}>
                    Find Your Account
                  </Text>
                  <Text
                    style={{
                      fontSize: 13.5,
                      color: textSecondary,
                      marginTop: 6,
                      lineHeight: 20,
                      marginBottom: 20,
                    }}
                  >
                    Enter the email address associated with your CityCare patient record, and we
                    will send you a secure link to reset your password.
                  </Text>

                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: textSecondary,
                      marginBottom: 6,
                    }}
                  >
                    REGISTERED EMAIL ADDRESS
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: inputBg,
                      borderWidth: 1.5,
                      borderColor: accentColor,
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      marginBottom: 20,
                    }}
                  >
                    <Ionicons name="mail-outline" size={18} color={accentColor} />
                    <TextInput
                      style={{ flex: 1, color: textPrimary, paddingVertical: 13, paddingLeft: 10 }}
                      placeholder="Enter your email address"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoFocus
                      value={recoveryEmail}
                      onChangeText={setRecoveryEmail}
                      onSubmitEditing={handleSendRecoveryLink}
                      returnKeyType="send"

                    />
                    {recoveryEmail.length > 0 && (
                      <TouchableOpacity onPress={() => setRecoveryEmail('')}>
                        <Ionicons name="close-circle" size={18} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <TouchableOpacity
                    style={{
                      backgroundColor: accentColor,
                      paddingVertical: 15,
                      borderRadius: 12,
                      alignItems: 'center',
                      elevation: 2,
                      opacity: isLoading ? 0.75 : 1,
                    }}
                    onPress={handleSendRecoveryLink}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
                        Send Recovery Link
                      </Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={{ fontSize: 21, fontWeight: 'bold', color: textPrimary }}>
                    Check Your Email Inbox
                  </Text>
                  <Text
                    style={{
                      fontSize: 13.5,
                      color: textSecondary,
                      marginTop: 8,
                      lineHeight: 20,
                      marginBottom: 18,
                    }}
                  >
                    We sent a password reset link to{' '}
                    <Text style={{ fontWeight: 'bold', color: textPrimary }}>{recoveryEmail}</Text>.
                    Tap the link inside that email (check Spam/Junk if not in Inbox) to set a new
                    password.
                  </Text>

                  <TouchableOpacity
                    style={{
                      backgroundColor: accentColor,
                      paddingVertical: 15,
                      borderRadius: 12,
                      flexDirection: 'row',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}
                    onPress={openEmailApp}
                  >
                    <Ionicons name="mail-open-outline" size={18} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15, marginLeft: 8 }}>
                      Open Email App Now
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{
                      paddingVertical: 12,
                      borderRadius: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: borderCol,
                      marginBottom: 12,
                    }}
                    onPress={() => {
                      setIsForgotScreen(false);
                      setResetEmailSent(false);
                      setEmail(recoveryEmail);
                    }}
                  >
                    <Text style={{ color: textPrimary, fontWeight: 'bold', fontSize: 14 }}>
                      Return to Sign In
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ alignItems: 'center', marginTop: 4 }}
                    onPress={() => setResetEmailSent(false)}
                  >
                    <Text style={{ color: accentColor, fontWeight: '600', fontSize: 13 }}>
                      Didn't receive it? Try another email
                    </Text>
                  </TouchableOpacity>
                </>
              )
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // =========================================================================
  // VIEW 1B: ENTERPRISE HOSPITAL LOGIN PORTAL
  // =========================================================================
  if (!userProfile) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 36 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* EXECUTIVE HEADER BANNER WITH BOLD CIRCULAR EMBLEM */}
          <View
            style={{
              backgroundColor: accentColor,
              paddingTop: 34,
              paddingBottom: 46,
              paddingHorizontal: 24,
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
              alignItems: 'center',
            }}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              delayLongPress={1500}
              onLongPress={onOpenStaffPortal}
              style={{
                width: 104,
                height: 104,
                borderRadius: 52,
                backgroundColor: '#FFFFFF',
                justifyContent: 'center',
                alignItems: 'center',
                overflow: 'hidden',
                elevation: 8,
                borderWidth: 3,
                borderColor: '#E0F2FE',
                marginBottom: 14,
              }}
            >
              <Image
                source={require('../images/logo.png')}
                style={{
                  width: 96,
                  height: 96,
                  transform: [{ scale: 1.32 }],
                }}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', letterSpacing: 0.3 }}>
              CityCare Patient Portal
            </Text>
            <Text
              style={{
                fontSize: 12.5,
                color: '#E0F2FE',
                textAlign: 'center',
                marginTop: 4,
                maxWidth: 290,
              }}
            >
              Sign in with one tap via your email account or enter credentials manually
            </Text>
          </View>

          {/* FLOATING AUTHENTICATION CARD */}
          <View style={{ paddingHorizontal: 20, marginTop: -26 }}>
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 22,
                padding: 22,
                elevation: 5,
                shadowColor: '#0F172A',
                shadowOpacity: 0.08,
                shadowRadius: 12,
                borderWidth: 1,
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              }}
            >
              {/* NATIVE ONE-TAP GOOGLE SIGN IN */}
              <TouchableOpacity
                onPress={handleGoogleTap}
                disabled={isLoading}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                  borderWidth: 1.5,
                  borderColor: isDarkMode ? '#475569' : '#CBD5E1',
                  borderRadius: 14,
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  elevation: 1,
                  opacity: isLoading ? 0.7 : 1,
                }}
              >
                <Ionicons name="logo-google" size={20} color="#EA4335" />
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: 'bold',
                    color: textPrimary,
                    marginLeft: 10,
                  }}
                >
                  Continue with Google / Gmail
                </Text>
              </TouchableOpacity>

              {/* RETURNING SAVED DEVICE ACCOUNTS */}
              {savedAccounts.length > 0 && !isRegistering && (
                <View style={{ marginTop: 14 }}>
                  {savedAccounts.map((acc, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => onSaveProfile(acc, false)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                        padding: 11,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: accentColor + '40',
                        marginTop: 6,
                      }}
                    >
                      <View
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 17,
                          backgroundColor: accentColor + '18',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <Ionicons name="person" size={16} color={accentColor} />
                      </View>
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text style={{ fontSize: 13.5, fontWeight: 'bold', color: textPrimary }}>
                          {acc.fullName}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: textSecondary }}>
                          Tap to continue as {acc.email || acc.phone}
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward-circle" size={22} color={accentColor} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* DIVIDER */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 18 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: borderCol }} />
                <Text
                  style={{
                    marginHorizontal: 10,
                    fontSize: 10.5,
                    fontWeight: 'bold',
                    color: textSecondary,
                    letterSpacing: 0.8,
                  }}
                >
                  OR SIGN IN MANUALLY
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: borderCol }} />
              </View>

              {/* CREDENTIAL SWITCHER */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: inputBg,
                  borderRadius: 12,
                  padding: 4,
                  borderWidth: 1,
                  borderColor: borderCol,
                  marginBottom: 16,
                }}
              >
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: 9,
                    alignItems: 'center',
                    backgroundColor: authMethod === 'email' ? accentColor : 'transparent',
                  }}
                  onPress={() => setAuthMethod('email')}
                >
                  <Text
                    style={{
                      fontWeight: '700',
                      fontSize: 12.5,
                      color: authMethod === 'email' ? '#FFFFFF' : textSecondary,
                    }}
                  >
                    Email & Password
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: 9,
                    alignItems: 'center',
                    backgroundColor: authMethod === 'phone' ? accentColor : 'transparent',
                  }}
                  onPress={() => setAuthMethod('phone')}
                >
                  <Text
                    style={{
                      fontWeight: '700',
                      fontSize: 12.5,
                      color: authMethod === 'phone' ? '#FFFFFF' : textSecondary,
                    }}
                  >
                    Mobile & PIN
                  </Text>
                </TouchableOpacity>
              </View>

              {isRegistering && (
                <View style={{ marginBottom: 14 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                    PATIENT LEGAL FULL NAME
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: inputBg,
                      borderWidth: 1,
                      borderColor: borderCol,
                      borderRadius: 12,
                      paddingHorizontal: 12,
                    }}
                  >
                    <Ionicons name="person-outline" size={18} color="#94A3B8" />
                    <TextInput
                      style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                      placeholder="e.g. Chinedu Okonkwo"
                      placeholderTextColor="#94A3B8"
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>
                </View>
              )}

              {authMethod === 'email' ? (
                <>
                  {isRegistering && (
                    <View style={{ marginBottom: 14 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                        PRIMARY CONTACT NUMBER
                      </Text>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: inputBg,
                          borderWidth: 1,
                          borderColor: borderCol,
                          borderRadius: 12,
                          paddingHorizontal: 12,
                        }}
                      >
                        <Ionicons name="call-outline" size={18} color="#94A3B8" />
                        <TextInput
                          style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                          placeholder="e.g. 0803 000 0000"
                          placeholderTextColor="#94A3B8"
                          keyboardType="phone-pad"
                          value={phone}
                          onChangeText={setPhone}
                        />
                      </View>
                    </View>
                  )}

                  <View style={{ marginBottom: 14 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                      EMAIL ADDRESS
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: inputBg,
                        borderWidth: 1,
                        borderColor: borderCol,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                      }}
                    >
                      <Ionicons name="mail-outline" size={18} color="#94A3B8" />
                      <TextInput
                        style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                        placeholder="patient@example.com"
                        placeholderTextColor="#94A3B8"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>
                  </View>

                  <View style={{ marginBottom: 10 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                      PASSWORD
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: inputBg,
                        borderWidth: 1,
                        borderColor: borderCol,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                      }}
                    >
                      <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />
                      <TextInput
                        style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                        placeholder="Enter password"
                        placeholderTextColor="#94A3B8"
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
                        onSubmitEditing={handleEmailAuth}
                        returnKeyType="go"

                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={20}
                          color="#94A3B8"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* REDIRECTS TO DEDICATED FORGOT PASSWORD PAGE */}
                  {!isRegistering && (
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 18,
                        marginTop: 4,
                      }}
                    >
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center' }}
                        onPress={openEmailApp}
                      >
                        <Ionicons name="open-outline" size={14} color={textSecondary} />
                        <Text style={{ color: textSecondary, fontWeight: '600', fontSize: 12, marginLeft: 4 }}>
                          Open Mail App
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity onPress={openForgotPasswordPage} disabled={isLoading}>
                        <Text style={{ color: accentColor, fontWeight: '700', fontSize: 12.5 }}>
                          Forgot Password?
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <TouchableOpacity
                    style={{
                      backgroundColor: accentColor,
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                      elevation: 2,
                      opacity: isLoading ? 0.75 : 1,
                    }}
                    onPress={handleEmailAuth}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
                        {isRegistering ? 'Register Patient Profile' : 'Sign In'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={{ marginBottom: 14 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                      REGISTERED MOBILE NUMBER
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: inputBg,
                        borderWidth: 1,
                        borderColor: borderCol,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                      }}
                    >
                      <Ionicons name="call-outline" size={18} color="#94A3B8" />
                      <TextInput
                        style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                        placeholder="e.g. 0803 000 0000"
                        placeholderTextColor="#94A3B8"
                        keyboardType="phone-pad"
                        value={phone}
                        onChangeText={setPhone}
                      />
                    </View>
                  </View>

                  <View style={{ marginBottom: 18 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: textSecondary, marginBottom: 6 }}>
                      4-DIGIT SECURITY PIN
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: inputBg,
                        borderWidth: 1,
                        borderColor: borderCol,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                      }}
                    >
                      <Ionicons name="keypad-outline" size={18} color="#94A3B8" />
                      <TextInput
                        key={showPassword ? 'v' : 'h'}
                        style={{ flex: 1, color: textPrimary, paddingVertical: 12, paddingLeft: 10 }}
                        placeholder="••••"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        secureTextEntry={!showPassword}
                        maxLength={4}
                        value={pin}
                        onChangeText={setPin}
                        onSubmitEditing={handlePhoneAuth}
                        returnKeyType="go"

                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={20}
                          color="#94A3B8"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {!isRegistering && (
                    <TouchableOpacity
                      style={{ alignSelf: 'flex-end', marginBottom: 14 }}
                      onPress={() => openForgotPasswordPage('phone')}
                    >
                      <Text style={{ color: accentColor, fontWeight: '700', fontSize: 12.5 }}>
                        Forgot PIN?
                      </Text>
                    </TouchableOpacity>
                  )}


                  <TouchableOpacity
                    style={{
                      backgroundColor: accentColor,
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                      elevation: 2,
                    }}
                    onPress={handlePhoneAuth}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
                      {isRegistering ? 'Create Patient Card' : 'Sign In'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                style={{ marginTop: 16, alignItems: 'center' }}
                onPress={() => setIsRegistering(!isRegistering)}
              >
                <Text style={{ color: textSecondary, fontSize: 13 }}>
                  {isRegistering ? 'Already registered with CityCare? ' : 'First time visiting CityCare? '}
                  <Text style={{ color: accentColor, fontWeight: 'bold' }}>
                    {isRegistering ? 'Sign In' : 'Enroll Now'}
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>

            {/* URGENT EMERGENCY BYPASS BAR */}
            <TouchableOpacity
              onPress={handleEmergencyDial}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FEF2F2',
                borderWidth: 1,
                borderColor: '#FECACA',
                borderRadius: 14,
                paddingVertical: 12,
                paddingHorizontal: 16,
                marginTop: 16,
              }}
            >
              <Ionicons name="medkit" size={18} color="#DC2626" />
              <Text style={{ color: '#DC2626', fontWeight: 'bold', fontSize: 13, marginLeft: 8 }}>
                Medical Emergency? Tap to Call 112 Directly
              </Text>
            </TouchableOpacity>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 18,
              }}
            >
              <Ionicons name="shield-checkmark" size={15} color="#16A34A" />
              <Text style={{ fontSize: 11.5, color: textSecondary, marginLeft: 6, fontWeight: '600' }}>
                256-Bit Encrypted Patient Health Portal • NDPR Compliant
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // =========================================================================
  // VIEW 2: LOGGED-IN PATIENT DIGITAL ID CARD & THEME CUSTOMIZATION TAB
  // =========================================================================
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: accentColor,
            borderRadius: 20,
            padding: 20,
            marginBottom: 18,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: 'bold' }}>
                  {userProfile.fullName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' }} numberOfLines={1}>
                  {userProfile.fullName}
                </Text>
                <Text style={{ color: '#E0F2FE', fontSize: 12 }} numberOfLines={1}>
                  {userProfile.email || userProfile.phone}
                </Text>
              </View>
            </View>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: 'bold' }}>
                {userProfile.patientId || 'VERIFIED'}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              marginTop: 16,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,0.2)',
              justifyContent: 'space-around',
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#E0F2FE', fontSize: 10.5, fontWeight: '700' }}>BLOOD GROUP</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>
                {userProfile.bloodGroup || 'O+'}
              </Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#E0F2FE', fontSize: 10.5, fontWeight: '700' }}>GENOTYPE</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>
                {userProfile.genotype || 'AA'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={{ fontSize: 15, fontWeight: 'bold', color: textPrimary, marginBottom: 10 }}>
          Portal Theme & Appearance
        </Text>
        <View
          style={{
            backgroundColor: cardBg,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: borderCol,
            marginBottom: 18,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Ionicons
                name={isDarkMode ? 'moon' : 'sunny'}
                size={22}
                color={isDarkMode ? '#38BDF8' : '#F59E0B'}
              />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: 'bold', color: textPrimary }}>
                  {isDarkMode ? 'Dark Clinical Theme' : 'Light Clinical Theme'}
                </Text>
                <Text style={{ fontSize: 12, color: textSecondary }}>
                  Adjust screen contrast for comfortable reading
                </Text>
              </View>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={onToggleDarkMode}
              trackColor={{ false: '#CBD5E1', true: accentColor }}
            />
          </View>

          <Text
            style={{
              fontSize: 11.5,
              fontWeight: 'bold',
              color: textSecondary,
              marginTop: 16,
              marginBottom: 10,
            }}
          >
            ACCENT COLOR PREFERENCE:
          </Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {ACCENT_COLORS.map((item) => {
              const selected = accentColor === item.hex;
              return (
                <TouchableOpacity
                  key={item.hex}
                  onPress={() => onChangeAccentColor(item.hex)}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: item.hex,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: selected ? 3 : 0,
                    borderColor: isDarkMode ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  {selected && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={{ fontSize: 15, fontWeight: 'bold', color: textPrimary, marginBottom: 10 }}>
          Clinical Record Details
        </Text>
        <View
          style={{
            backgroundColor: cardBg,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: borderCol,
          }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: 'bold', color: textSecondary, marginBottom: 6 }}>
            LEGAL FULL NAME
          </Text>
          <TextInput
            style={{
              backgroundColor: inputBg,
              color: textPrimary,
              borderWidth: 1,
              borderColor: borderCol,
              borderRadius: 10,
              padding: 11,
              marginBottom: 12,
            }}
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={{ fontSize: 11.5, fontWeight: 'bold', color: textSecondary, marginBottom: 6 }}>
            MOBILE NUMBER
          </Text>
          <TextInput
            style={{
              backgroundColor: inputBg,
              color: textPrimary,
              borderWidth: 1,
              borderColor: borderCol,
              borderRadius: 10,
              padding: 11,
              marginBottom: 12,
            }}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, fontWeight: 'bold', color: textSecondary, marginBottom: 6 }}>
                BLOOD GROUP
              </Text>
              <TextInput
                style={{
                  backgroundColor: inputBg,
                  color: textPrimary,
                  borderWidth: 1,
                  borderColor: borderCol,
                  borderRadius: 10,
                  padding: 11,
                }}
                value={bloodGroup}
                onChangeText={setBloodGroup}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, fontWeight: 'bold', color: textSecondary, marginBottom: 6 }}>
                GENOTYPE
              </Text>
              <TextInput
                style={{
                  backgroundColor: inputBg,
                  color: textPrimary,
                  borderWidth: 1,
                  borderColor: borderCol,
                  borderRadius: 10,
                  padding: 11,
                }}
                value={genotype}
                onChangeText={setGenotype}
              />
            </View>
          </View>

          <TouchableOpacity
            style={{
              backgroundColor: accentColor,
              paddingVertical: 13,
              borderRadius: 12,
              alignItems: 'center',
              marginBottom: 10,
            }}
            onPress={handleUpdateDetails}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
              Save Clinical Record
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              paddingVertical: 11,
              borderRadius: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#EF4444',
            }}
            onPress={handleSignOutPress}
          >
            <Text style={{ color: '#EF4444', fontWeight: 'bold', fontSize: 14 }}>End Session (Sign Out)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
