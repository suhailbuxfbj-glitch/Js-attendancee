import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView, Modal, SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';

export default function LoginScreen({ onLogin }) {
  const { login, forgotPasswordByPhone } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forgot password modal
  const [forgotModal, setForgotModal] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirm, setForgotConfirm] = useState('');
  const [forgotRole, setForgotRole] = useState('employee');
  const [showForgotPass, setShowForgotPass] = useState(false);

  const handleLogin = () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const user = login(username.trim(), password);
      if (user) {
        onLogin(user);
      } else {
        Alert.alert('Login Failed', 'Invalid username or password.');
      }
      setLoading(false);
    }, 600);
  };

  const handleForgotPassword = () => {
    if (!forgotPhone.trim()) { Alert.alert('Error', 'Enter your mobile number'); return; }
    if (!forgotNewPass.trim() || forgotNewPass.length < 4) { Alert.alert('Error', 'Password must be at least 4 characters'); return; }
    if (forgotNewPass !== forgotConfirm) { Alert.alert('Error', 'Passwords do not match'); return; }

    const result = forgotPasswordByPhone(forgotPhone.trim(), forgotNewPass, forgotRole === 'admin');
    if (result.success) {
      Alert.alert('✅ Success', 'Password reset successfully! Please login with new password.');
      setForgotModal(false);
      setForgotPhone(''); setForgotNewPass(''); setForgotConfirm('');
    } else {
      Alert.alert('Not Found', result.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoBox}>
              <Ionicons name="business" size={44} color="#fff" />
            </View>
            <Text style={styles.appName}>JS Attendance</Text>
            <Text style={styles.subtitle}>Employee Management System</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome Back 👋</Text>
            <Text style={styles.cardSub}>Sign in to continue</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username</Text>
              <View style={styles.inputRow}>
                <Ionicons name="person-outline" size={18} color="#999" style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter username"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  placeholderTextColor="#bbb"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color="#999" style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  placeholderTextColor="#bbb"
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#999" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity onPress={() => setForgotModal(true)} style={styles.forgotLink}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <Text style={styles.loginBtnText}>Signing In...</Text>
                : <>
                    <Ionicons name="log-in-outline" size={20} color="#fff" />
                    <Text style={styles.loginBtnText}>  Sign In</Text>
                  </>
              }
            </TouchableOpacity>

            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>🔑 Demo Credentials</Text>
              <Text style={styles.demoText}>Admin: admin / admin123</Text>
              <Text style={styles.demoText}>Employee: ahmed / 1234</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal visible={forgotModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <TouchableOpacity onPress={() => setForgotModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>Enter your registered mobile number to reset password</Text>

            <View style={styles.roleRow}>
              {['employee', 'admin'].map(r => (
                <TouchableOpacity key={r} onPress={() => setForgotRole(r)}
                  style={[styles.roleBtn, forgotRole === r && styles.roleBtnActive]}>
                  <Text style={[styles.roleBtnText, forgotRole === r && styles.roleBtnTextActive]}>
                    {r === 'admin' ? '🔐 Admin' : '👤 Employee'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Mobile Number</Text>
            <View style={styles.inputRow}>
              <Ionicons name="phone-portrait-outline" size={18} color="#999" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. 0300-1234567"
                value={forgotPhone}
                onChangeText={setForgotPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#bbb"
              />
            </View>

            <Text style={styles.modalLabel}>New Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color="#999" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="New password"
                value={forgotNewPass}
                onChangeText={setForgotNewPass}
                secureTextEntry={!showForgotPass}
                placeholderTextColor="#bbb"
              />
              <TouchableOpacity onPress={() => setShowForgotPass(!showForgotPass)} style={styles.eyeBtn}>
                <Ionicons name={showForgotPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#999" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Confirm Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color="#999" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                value={forgotConfirm}
                onChangeText={setForgotConfirm}
                secureTextEntry={!showForgotPass}
                placeholderTextColor="#bbb"
              />
            </View>

            <TouchableOpacity style={styles.resetBtn} onPress={handleForgotPassword} activeOpacity={0.85}>
              <Ionicons name="refresh-outline" size={18} color="#fff" />
              <Text style={styles.resetBtnText}>  Reset Password</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#1a73e8' },
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: 28 },
  logoBox: { width: 88, height: 88, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  appName: { fontSize: 30, fontWeight: 'bold', color: '#fff', letterSpacing: 0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 28, padding: 28, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 12 },
  cardTitle: { fontSize: 22, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 4 },
  cardSub: { fontSize: 13, color: '#999', marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 14, paddingHorizontal: 14, backgroundColor: '#fafafa', height: 52 },
  icon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#222' },
  eyeBtn: { padding: 4 },
  forgotLink: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -4 },
  forgotText: { fontSize: 13, color: '#1a73e8', fontWeight: '600' },
  loginBtn: { backgroundColor: '#1a73e8', borderRadius: 14, height: 54, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', elevation: 3, shadowColor: '#1a73e8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  loginBtnDisabled: { backgroundColor: '#a0bff5' },
  loginBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  demoBox: { marginTop: 20, padding: 14, backgroundColor: '#f0f7ff', borderRadius: 14, borderLeftWidth: 3, borderLeftColor: '#1a73e8' },
  demoTitle: { fontSize: 12, fontWeight: 'bold', color: '#1a73e8', marginBottom: 6 },
  demoText: { fontSize: 12, color: '#555', marginBottom: 2 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#222' },
  modalSub: { fontSize: 13, color: '#888', marginBottom: 20 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8, marginTop: 12 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  roleBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: '#e0e0e0', alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#e8f0fe', borderColor: '#1a73e8' },
  roleBtnText: { fontSize: 13, color: '#888', fontWeight: '600' },
  roleBtnTextActive: { color: '#1a73e8' },
  resetBtn: { backgroundColor: '#1a73e8', borderRadius: 14, height: 54, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20, elevation: 2 },
  resetBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});
