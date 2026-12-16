# 🏥 CityCare Hospital — Mobile & Web Patient Portal

A cross-platform **React Native (Expo)** healthcare application and Progressive Web App (PWA) built for **CityCare Hospital**. Patients and reception staff can manage bookings, digital health IDs, and clinical records seamlessly across **Android, iOS, and Web**.

---

## ✨ Key Features

- **Digital Patient ID Card:** Instant patient registration (`CC-XXXXXX`), blood group, genotype, one-tap saved account switching, custom accent themes, and Dark Mode.
- **Multi-Method Authentication & Recovery:**
  - **Google Sign-In:** Native One-Tap Sign-In on Android and popup authentication on iOS/Web.
  - **Email & Password:** Sign-in and password reset via **Firebase Authentication**.
  - **Mobile & 4-Digit PIN:** Offline phone login with instant local PIN recovery.
- **Doctor Directory & Appointment Booking:** Browse specialists by department, book consultations with live **Firebase Firestore** sync, and manage visit statuses.
- **Hospital Reception Admin Portal:** PIN-protected staff dashboard (`1234`) to confirm, reschedule, or send live clinical feedback to patients, complete with automatic idle session locking.
- **24/7 Emergency Dispatch:** One-tap ambulance and trauma dispatch (`112`).

---

## 📸 App Preview (iOS, Android & Desktop Web)

### 📱 Mobile Experience (iOS & Android)
| iOS Home Dashboard | Android Specialist Directory |
| :---: | :---: |
| <img src="screenshots/home.png" width="230" alt="iOS Home Dashboard" /> | <img src="screenshots/android-doctors.png" width="230" alt="Android Doctors Directory" /> |

| Digital Patient ID & Dark Mode | Reception Staff Admin Desk |
| :---: | :---: |
| <img src="screenshots/profile.png" width="230" alt="Patient Profile" /> | <img src="screenshots/admin.png" width="230" alt="Reception Admin Desk" /> |

### 💻 Desktop Web Portal
<p align="center">
  <img src="screenshots/desktop-web.png" width="720" alt="Desktop Web Portal" />
</p>


---

## 🛠️ Tech Stack

- **Framework:** React Native & Expo SDK
- **Backend & Hosting:** Firebase Authentication, Cloud Firestore, Firebase Hosting
- **Local Storage & UI:** AsyncStorage, Expo Vector Icons (`Ionicons`, `FontAwesome5`)
- **Build & Deployment:** Expo Application Services (EAS) & Firebase CLI

---

## 🚀 How to Run & Deploy

- **Start Development Server:** `npx expo start`
- **Build Standalone Android APK:** `eas build -p android --profile preview`
- **Export & Deploy Web / iOS PWA:** `npx expo export --platform web` followed by `firebase.cmd deploy --only hosting`

---

## 🌐 Live App (iOS & Web)

Open on iPhone Safari (tap **Share → Add to Home Screen** to install) or any browser:  
**[https://cityclinic-project.web.app](https://cityclinic-project.web.app)**

---

## 📱 Android Mobile App (APK Download)

Download and install the standalone Android `.apk` directly on any Android device:  
**[Download CityCare Hospital v1.0.0 (.apk)](https://github.com/johnanthony1030/Citycare-Hospital/releases/download/v1.0.0/CityCare-Hospital-v1.0.0.apk)**

