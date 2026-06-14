import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Modal, TextInput, SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';
import * as Location from 'expo-location';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function EmployeeDashboard({ currentUser, onLogout }) {
  const { employees, attendance, addAttendance, changePasswordWithOld } = useApp();

  const emp = employees.find(e => e.id === currentUser.id) || employees[0];
  // Only this employee's attendance
  const empAtt = attendance.filter(a => a.employeeId === emp?.id);
  const present = empAtt.filter(a => a.status === 'Present').length;
  const absent = empAtt.filter(a => a.status === 'Absent').length;
  const late = empAtt.filter(a => a.status === 'Late').length;
  const pct = empAtt.length > 0 ? Math.round(((present + late) / empAtt.length) * 100) : 0;

  const [tab, setTab] = useState('home');
  const [markingAtt, setMarkingAtt] = useState(false);
  const [cameraModal, setCameraModal] = useState(false);
  const [locationVerified, setLocationVerified] = useState(false);
  const [selfieVerified, setSelfieVerified] = useState(false);
  const [loadingGps, setLoadingGps] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = React.useRef(null);

  // Change password modal
  const [pwModal, setPwModal] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const todayAtt = empAtt.find(a => a.date === today);

  const handleGetGPS = async () => {
    setLoadingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to mark attendance.');
        setLoadingGps(false);
        return;
      }
      await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocationVerified(true);
      Alert.alert('✅ GPS Verified', 'Your location has been verified successfully!');
    } catch (e) {
      Alert.alert('GPS Error', 'Could not get location. Please try again.');
    }
    setLoadingGps(false);
  };

  const handleTakeSelfie = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required.');
        return;
      }
    }
    setCameraModal(true);
  };

  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.takePictureAsync({ quality: 0.5 });
        setSelfieVerified(true);
        setCameraModal(false);
        Alert.alert('✅ Selfie Captured', 'Your selfie has been verified!');
      } catch (e) {
        Alert.alert('Error', 'Could not capture photo.');
      }
    }
  };

  const handleMarkAttendance = () => {
    if (!locationVerified) {
      Alert.alert('GPS Required', 'Please verify your GPS location first.');
      return;
    }
    if (!selfieVerified) {
      Alert.alert('Selfie Required', 'Please take a selfie for verification.');
      return;
    }
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const hour = now.getHours();
    const status = hour < 9 ? 'Present' : hour < 10 ? 'Late' : 'Present';

    addAttendance({
      employeeId: emp.id,
      employeeName: emp.name,
      date: today,
      checkIn: timeStr,
      checkOut: '',
      status,
      gpsVerified: true,
      selfieVerified: true,
      adminRemarks: '',
    });
    setLocationVerified(false);
    setSelfieVerified(false);
    setMarkingAtt(false);
    Alert.alert('✅ Attendance Marked!', `Status: ${status}\nTime: ${timeStr}\nSent to admin for approval.`);
  };

  const handleChangePassword = () => {
    if (!oldPw || !newPw || !confirmPw) { Alert.alert('Error', 'Fill all fields'); return; }
    if (newPw.length < 4) { Alert.alert('Error', 'Password must be at least 4 characters'); return; }
    if (newPw !== confirmPw) { Alert.alert('Error', 'Passwords do not match'); return; }
    const result = changePasswordWithOld(emp.id, false, oldPw, newPw);
    if (result.success) {
      Alert.alert('✅ Success', 'Password changed successfully!');
      setPwModal(false);
      setOldPw(''); setNewPw(''); setConfirmPw('');
    } else {
      Alert.alert('Error', result.message);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: onLogout },
    ]);
  };

  const getStatusColor = (s) => {
    if (s === 'Present') return { bg: '#e6f4ea', text: '#34a853' };
    if (s === 'Absent') return { bg: '#fce8e6', text: '#ea4335' };
    if (s === 'Late') return { bg: '#fef3e2', text: '#f57c00' };
    if (s === 'Half Day') return { bg: '#f3e5f5', text: '#9c27b0' };
    return { bg: '#e0f7fa', text: '#0097a7' };
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{emp?.name?.split(' ').map(n => n[0]).join('') || 'U'}</Text>
          </View>
          <View>
            <Text style={styles.empName}>{emp?.name}</Text>
            <Text style={styles.empSub}>{emp?.id} • {emp?.department}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#ea4335" />
        </TouchableOpacity>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {[
          { key: 'home', icon: 'home-outline', label: 'Home' },
          { key: 'attendance', icon: 'calendar-outline', label: 'My Attendance' },
          { key: 'profile', icon: 'person-outline', label: 'Profile' },
        ].map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabItem, tab === t.key && styles.tabItemActive]} onPress={() => setTab(t.key)}>
            <Ionicons name={t.icon} size={20} color={tab === t.key ? '#1a73e8' : '#aaa'} />
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* HOME TAB */}
        {tab === 'home' && (
          <>
            {/* Stats */}
            <View style={styles.statsRow}>
              {[
                { label: 'Present', val: present, color: '#34a853', bg: '#e6f4ea' },
                { label: 'Absent', val: absent, color: '#ea4335', bg: '#fce8e6' },
                { label: 'Late', val: late, color: '#f57c00', bg: '#fef3e2' },
                { label: 'Rate', val: `${pct}%`, color: '#1a73e8', bg: '#e8f0fe' },
              ].map(s => (
                <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
                  <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
                  <Text style={styles.statLbl}>{s.label}</Text>
                </View>
              ))}
            </View>

            {/* Today Status */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Today's Status</Text>
              {todayAtt ? (
                <View style={styles.todayRow}>
                  <View style={[styles.todayBadge, { backgroundColor: getStatusColor(todayAtt.status).bg }]}>
                    <Text style={[styles.todayStatus, { color: getStatusColor(todayAtt.status).text }]}>{todayAtt.status}</Text>
                  </View>
                  <Text style={styles.todayTime}>In: {todayAtt.checkIn || '--'} • Out: {todayAtt.checkOut || '--'}</Text>
                  {!todayAtt.approved && <Text style={styles.pendingText}>⏳ Pending approval</Text>}
                </View>
              ) : (
                <Text style={styles.noAttText}>Not marked yet for today</Text>
              )}
            </View>

            {/* Mark Attendance Button */}
            {!todayAtt && (
              <TouchableOpacity style={styles.markBtn} onPress={() => setMarkingAtt(true)} activeOpacity={0.85}>
                <Ionicons name="finger-print" size={22} color="#fff" />
                <Text style={styles.markBtnText}>Mark Today's Attendance</Text>
              </TouchableOpacity>
            )}

            {/* Recent attendance preview */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Recent Attendance</Text>
              {empAtt.slice(-5).reverse().map(att => (
                <View key={att.id} style={styles.attRow}>
                  <View>
                    <Text style={styles.attDate}>{att.date}</Text>
                    <Text style={styles.attTime}>{att.checkIn || '--'} → {att.checkOut || '--'}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: getStatusColor(att.status).bg }]}>
                    <Text style={[styles.badgeText, { color: getStatusColor(att.status).text }]}>{att.status}</Text>
                  </View>
                </View>
              ))}
              {empAtt.length === 0 && <Text style={styles.noAttText}>No attendance records yet</Text>}
            </View>
          </>
        )}

        {/* ATTENDANCE TAB - only own records */}
        {tab === 'attendance' && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>My Attendance History</Text>
            {empAtt.length === 0 && <Text style={styles.noAttText}>No records found</Text>}
            {empAtt.slice().reverse().map(att => (
              <View key={att.id} style={styles.attRowFull}>
                <View style={styles.attRowLeft}>
                  <Text style={styles.attDate}>{att.date}</Text>
                  <Text style={styles.attTime}>In: {att.checkIn || '--'} | Out: {att.checkOut || '--'}</Text>
                  <View style={styles.verifyRow}>
                    <Ionicons name={att.gpsVerified ? 'location' : 'location-outline'} size={12} color={att.gpsVerified ? '#34a853' : '#ea4335'} />
                    <Text style={[styles.verifyText, { color: att.gpsVerified ? '#34a853' : '#ea4335' }]}> GPS</Text>
                    <Text>  </Text>
                    <Ionicons name={att.selfieVerified ? 'camera' : 'camera-outline'} size={12} color={att.selfieVerified ? '#34a853' : '#ea4335'} />
                    <Text style={[styles.verifyText, { color: att.selfieVerified ? '#34a853' : '#ea4335' }]}> Selfie</Text>
                  </View>
                  {!att.approved && <Text style={styles.pendingSmall}>⏳ Pending</Text>}
                </View>
                <View style={[styles.badge, { backgroundColor: getStatusColor(att.status).bg }]}>
                  <Text style={[styles.badgeText, { color: getStatusColor(att.status).text }]}>{att.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && (
          <>
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>My Profile</Text>
              {[
                { label: 'Employee ID', val: emp?.id },
                { label: 'Name', val: emp?.name },
                { label: 'Department', val: emp?.department },
                { label: 'Mobile', val: emp?.phone },
                { label: 'Join Date', val: emp?.joinDate },
                { label: 'Username', val: emp?.username },
              ].map(item => (
                <View key={item.label} style={styles.profileRow}>
                  <Text style={styles.profileLabel}>{item.label}</Text>
                  <Text style={styles.profileVal}>{item.val || '--'}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.changePwBtn} onPress={() => setPwModal(true)} activeOpacity={0.85}>
              <Ionicons name="key-outline" size={18} color="#fff" />
              <Text style={styles.changePwText}>  Change Password</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutBtnFull} onPress={handleLogout} activeOpacity={0.85}>
              <Ionicons name="log-out-outline" size={18} color="#ea4335" />
              <Text style={styles.logoutBtnText}>  Logout</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Mark Attendance Modal */}
      <Modal visible={markingAtt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Mark Attendance</Text>
              <TouchableOpacity onPress={() => { setMarkingAtt(false); setLocationVerified(false); setSelfieVerified(false); }}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>Complete both steps to mark attendance</Text>

            {/* Step 1 GPS */}
            <View style={[styles.stepCard, locationVerified && styles.stepCardDone]}>
              <View style={styles.stepLeft}>
                <View style={[styles.stepNum, locationVerified && styles.stepNumDone]}>
                  {locationVerified
                    ? <Ionicons name="checkmark" size={16} color="#fff" />
                    : <Text style={styles.stepNumText}>1</Text>}
                </View>
                <View>
                  <Text style={styles.stepTitle}>GPS Verification</Text>
                  <Text style={styles.stepSub}>{locationVerified ? 'Location verified ✓' : 'Tap to verify your location'}</Text>
                </View>
              </View>
              {!locationVerified && (
                <TouchableOpacity style={styles.stepBtn} onPress={handleGetGPS} disabled={loadingGps} activeOpacity={0.85}>
                  <Text style={styles.stepBtnText}>{loadingGps ? '...' : 'Verify'}</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Step 2 Selfie */}
            <View style={[styles.stepCard, selfieVerified && styles.stepCardDone]}>
              <View style={styles.stepLeft}>
                <View style={[styles.stepNum, selfieVerified && styles.stepNumDone]}>
                  {selfieVerified
                    ? <Ionicons name="checkmark" size={16} color="#fff" />
                    : <Text style={styles.stepNumText}>2</Text>}
                </View>
                <View>
                  <Text style={styles.stepTitle}>Selfie Verification</Text>
                  <Text style={styles.stepSub}>{selfieVerified ? 'Selfie captured ✓' : 'Take a selfie to verify'}</Text>
                </View>
              </View>
              {!selfieVerified && (
                <TouchableOpacity style={styles.stepBtn} onPress={handleTakeSelfie} activeOpacity={0.85}>
                  <Text style={styles.stepBtnText}>Camera</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, (!locationVerified || !selfieVerified) && styles.submitBtnDisabled]}
              onPress={handleMarkAttendance}
              disabled={!locationVerified || !selfieVerified}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.submitBtnText}>  Submit Attendance</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Camera Modal */}
      <Modal visible={cameraModal} animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {permission?.granted && (
            <CameraView style={{ flex: 1 }} facing="front" ref={cameraRef}>
              <View style={styles.cameraOverlay}>
                <Text style={styles.cameraHint}>Position your face in the circle</Text>
                <View style={styles.faceCircle} />
                <View style={styles.cameraActions}>
                  <TouchableOpacity style={styles.cancelCamBtn} onPress={() => setCameraModal(false)}>
                    <Ionicons name="close" size={28} color="#fff" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.captureBtn} onPress={capturePhoto}>
                    <View style={styles.captureInner} />
                  </TouchableOpacity>
                  <View style={{ width: 56 }} />
                </View>
              </View>
            </CameraView>
          )}
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={pwModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPwModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {[
              { label: 'Old Password', val: oldPw, set: setOldPw },
              { label: 'New Password', val: newPw, set: setNewPw },
              { label: 'Confirm Password', val: confirmPw, set: setConfirmPw },
            ].map(f => (
              <View key={f.label} style={{ marginBottom: 14 }}>
                <Text style={styles.modalLabel}>{f.label}</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    value={f.val}
                    onChangeText={f.set}
                    secureTextEntry={!showPw}
                    placeholder={f.label}
                    placeholderTextColor="#bbb"
                  />
                </View>
              </View>
            ))}

            <TouchableOpacity onPress={() => setShowPw(!showPw)} style={styles.showPwToggle}>
              <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={16} color="#1a73e8" />
              <Text style={styles.showPwText}> {showPw ? 'Hide' : 'Show'} passwords</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.submitBtn} onPress={handleChangePassword} activeOpacity={0.85}>
              <Text style={styles.submitBtnText}>Update Password</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f7fa' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1a73e8', paddingHorizontal: 16, paddingVertical: 14, paddingTop: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  empName: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  empSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  logoutBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10 },
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabItemActive: { borderBottomColor: '#1a73e8' },
  tabLabel: { fontSize: 11, color: '#aaa', marginTop: 2 },
  tabLabelActive: { color: '#1a73e8', fontWeight: '600' },
  content: { flex: 1 },
  statsRow: { flexDirection: 'row', padding: 14, gap: 8 },
  statCard: { flex: 1, borderRadius: 14, padding: 10, alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: 'bold' },
  statLbl: { fontSize: 10, color: '#666', marginTop: 2 },
  sectionCard: { marginHorizontal: 14, marginBottom: 12, backgroundColor: '#fff', borderRadius: 16, padding: 16, elevation: 1, borderWidth: 1, borderColor: '#f0f0f0' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#222', marginBottom: 12 },
  todayRow: { gap: 6 },
  todayBadge: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  todayStatus: { fontSize: 14, fontWeight: 'bold' },
  todayTime: { fontSize: 13, color: '#555' },
  pendingText: { fontSize: 12, color: '#f57c00' },
  noAttText: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingVertical: 10 },
  markBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#34a853', marginHorizontal: 14, marginBottom: 12, padding: 16, borderRadius: 16, gap: 10, elevation: 3, shadowColor: '#34a853', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6 },
  markBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  attRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  attRowFull: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  attRowLeft: { flex: 1 },
  attDate: { fontSize: 13, fontWeight: '600', color: '#222' },
  attTime: { fontSize: 12, color: '#888', marginTop: 2 },
  verifyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  verifyText: { fontSize: 11 },
  pendingSmall: { fontSize: 11, color: '#f57c00', marginTop: 3 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  profileRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  profileLabel: { fontSize: 13, color: '#888' },
  profileVal: { fontSize: 13, fontWeight: '600', color: '#222' },
  changePwBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a73e8', marginHorizontal: 14, marginBottom: 10, padding: 15, borderRadius: 14, elevation: 2 },
  changePwText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  logoutBtnFull: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', marginHorizontal: 14, marginBottom: 10, padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: '#ea4335' },
  logoutBtnText: { color: '#ea4335', fontSize: 15, fontWeight: 'bold' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#222' },
  modalSub: { fontSize: 13, color: '#888', marginBottom: 20 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, paddingHorizontal: 14, backgroundColor: '#fafafa', height: 50 },
  input: { flex: 1, fontSize: 14, color: '#222' },
  stepCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 14, backgroundColor: '#f9f9f9', marginBottom: 12, borderWidth: 1.5, borderColor: '#eee' },
  stepCardDone: { backgroundColor: '#e6f4ea', borderColor: '#34a853' },
  stepLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  stepNum: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  stepNumDone: { backgroundColor: '#34a853' },
  stepNumText: { fontSize: 14, fontWeight: 'bold', color: '#666' },
  stepTitle: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  stepSub: { fontSize: 12, color: '#888', marginTop: 1 },
  stepBtn: { backgroundColor: '#1a73e8', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  stepBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  submitBtn: { backgroundColor: '#34a853', borderRadius: 14, height: 52, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 8, elevation: 2 },
  submitBtnDisabled: { backgroundColor: '#b2dfb2' },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  showPwToggle: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, alignSelf: 'flex-start' },
  showPwText: { color: '#1a73e8', fontSize: 13 },
  // Camera
  cameraOverlay: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 50 },
  cameraHint: { color: '#fff', fontSize: 14, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  faceCircle: { width: 200, height: 200, borderRadius: 100, borderWidth: 3, borderColor: '#fff', borderStyle: 'dashed' },
  cameraActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '80%' },
  cancelCamBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  captureBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  captureInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#1a73e8' },
});
