import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Modal, TextInput, Alert, SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../data/AppContext';

export default function AdminDashboard({ onLogout }) {
  const { getTodayStats, attendance, employees, auditLogs,
    addEmployee, updateEmployee, deleteEmployee,
    adminChangeEmployeePassword, changePasswordWithOld,
    updateAttendanceStatus, approveAttendance, manualAddAttendance } = useApp();

  const stats = getTodayStats();
  const pending = attendance.filter(a => !a.approved).length;
  const [tab, setTab] = useState('home');

  // Employee management
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({ name: '', department: '', phone: '', salary: '', joinDate: '', username: '', password: '' });
  const [empSearch, setEmpSearch] = useState('');

  // Attendance management
  const [attSearch, setAttSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [editModal, setEditModal] = useState(false);
  const [selectedAtt, setSelectedAtt] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [reason, setReason] = useState('');
  const [addAttModal, setAddAttModal] = useState(false);
  const [newAtt, setNewAtt] = useState({ employeeId: '', date: '', checkIn: '', checkOut: '', status: 'Present' });

  // Admin password change
  const [pwModal, setPwModal] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Admin change employee password
  const [empPwModal, setEmpPwModal] = useState(false);
  const [selectedEmpForPw, setSelectedEmpForPw] = useState(null);
  const [empNewPw, setEmpNewPw] = useState('');

  const today = new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const STATUS_COLORS = {
    'Present': { bg: '#e6f4ea', text: '#34a853' },
    'Absent': { bg: '#fce8e6', text: '#ea4335' },
    'Late': { bg: '#fef3e2', text: '#f57c00' },
    'Half Day': { bg: '#f3e5f5', text: '#9c27b0' },
    'Leave': { bg: '#e0f7fa', text: '#0097a7' },
  };

  const openEmpModal = (emp = null) => {
    setEditingEmp(emp);
    if (emp) {
      setEmpForm({ name: emp.name, department: emp.department, phone: emp.phone, salary: String(emp.salary), joinDate: emp.joinDate, username: emp.username, password: emp.password });
    } else {
      setEmpForm({ name: '', department: '', phone: '', salary: '', joinDate: new Date().toISOString().split('T')[0], username: '', password: '' });
    }
    setEmpModal(true);
  };

  const saveEmployee = () => {
    if (!empForm.name || !empForm.username || !empForm.password) { Alert.alert('Required', 'Name, username, and password are required'); return; }
    if (editingEmp) {
      updateEmployee(editingEmp.id, { ...empForm, salary: Number(empForm.salary) });
      Alert.alert('✅ Updated', 'Employee updated successfully');
    } else {
      addEmployee({ ...empForm, salary: Number(empForm.salary) });
      Alert.alert('✅ Added', 'New employee added successfully');
    }
    setEmpModal(false);
  };

  const handleDeleteEmp = (emp) => {
    Alert.alert('Delete Employee', `Delete ${emp.name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteEmployee(emp.id); Alert.alert('Deleted', 'Employee removed'); } },
    ]);
  };

  const handleAdminChangePw = () => {
    if (!oldPw || !newPw || !confirmPw) { Alert.alert('Error', 'Fill all fields'); return; }
    if (newPw !== confirmPw) { Alert.alert('Error', 'Passwords do not match'); return; }
    const result = changePasswordWithOld('ADMIN001', true, oldPw, newPw);
    if (result.success) { Alert.alert('✅ Success', 'Admin password changed'); setPwModal(false); setOldPw(''); setNewPw(''); setConfirmPw(''); }
    else { Alert.alert('Error', result.message); }
  };

  const handleEmpPwChange = () => {
    if (!empNewPw || empNewPw.length < 4) { Alert.alert('Error', 'Password must be at least 4 characters'); return; }
    adminChangeEmployeePassword(selectedEmpForPw.id, empNewPw);
    Alert.alert('✅ Updated', `Password changed for ${selectedEmpForPw.name}`);
    setEmpPwModal(false); setEmpNewPw('');
  };

  const filteredAtt = attendance.filter(a => {
    const matchSearch = attSearch === '' || a.employeeName.toLowerCase().includes(attSearch.toLowerCase()) || a.employeeId.toLowerCase().includes(attSearch.toLowerCase());
    const matchStatus = filterStatus === 'All' || a.status === filterStatus;
    return matchSearch && matchStatus;
  }).sort((a, b) => b.date.localeCompare(a.date));

  const filteredEmps = employees.filter(e =>
    empSearch === '' || e.name.toLowerCase().includes(empSearch.toLowerCase()) || e.id.toLowerCase().includes(empSearch.toLowerCase())
  );

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>JS Attendance</Text>
          <Text style={styles.headerSub}>Admin Panel</Text>
        </View>
        <View style={styles.headerRight}>
          {pending > 0 && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>{pending} pending</Text>
            </View>
          )}
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="#ea4335" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {[
          { key: 'home', icon: 'grid-outline', label: 'Dashboard' },
          { key: 'employees', icon: 'people-outline', label: 'Employees' },
          { key: 'attendance', icon: 'calendar-outline', label: 'Attendance' },
          { key: 'logs', icon: 'shield-checkmark-outline', label: 'Audit Log' },
          { key: 'settings', icon: 'settings-outline', label: 'Settings' },
        ].map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabItem, tab === t.key && styles.tabItemActive]} onPress={() => setTab(t.key)}>
            <Ionicons name={t.icon} size={18} color={tab === t.key ? '#1a73e8' : '#aaa'} />
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* DASHBOARD TAB */}
        {tab === 'home' && (
          <>
            <View style={styles.dateCard}>
              <Text style={styles.dateText}>{today}</Text>
              <View style={styles.pctCircle}>
                <Text style={styles.pctNum}>{stats.percentage}%</Text>
                <Text style={styles.pctSub}>Today</Text>
              </View>
            </View>

            <View style={styles.statsGrid}>
              {[
                { icon: 'people', label: 'Total', val: stats.total, color: '#1a73e8', bg: '#e8f0fe' },
                { icon: 'checkmark-circle', label: 'Present', val: stats.present, color: '#34a853', bg: '#e6f4ea' },
                { icon: 'close-circle', label: 'Absent', val: stats.absent, color: '#ea4335', bg: '#fce8e6' },
                { icon: 'time', label: 'Late', val: stats.late, color: '#f57c00', bg: '#fef3e2' },
                { icon: 'partly-sunny', label: 'Half Day', val: stats.halfDay, color: '#9c27b0', bg: '#f3e5f5' },
                { icon: 'calendar', label: 'On Leave', val: stats.onLeave, color: '#0097a7', bg: '#e0f7fa' },
              ].map(s => (
                <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
                  <Ionicons name={s.icon} size={22} color={s.color} />
                  <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
                  <Text style={styles.statLbl}>{s.label}</Text>
                </View>
              ))}
            </View>

            {pending > 0 && (
              <TouchableOpacity style={styles.pendingAlert} onPress={() => setTab('attendance')} activeOpacity={0.85}>
                <Ionicons name="alert-circle" size={20} color="#f57c00" />
                <Text style={styles.pendingAlertText}>{pending} attendance records pending approval</Text>
                <Ionicons name="chevron-forward" size={16} color="#f57c00" />
              </TouchableOpacity>
            )}

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              {attendance.slice(-5).reverse().map(att => (
                <View key={att.id} style={styles.actRow}>
                  <View style={[styles.actDot, { backgroundColor: STATUS_COLORS[att.status]?.text || '#ccc' }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.actName}>{att.employeeName}</Text>
                    <Text style={styles.actDate}>{att.date} • {att.checkIn || '--'}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: STATUS_COLORS[att.status]?.bg }]}>
                    <Text style={[styles.badgeText, { color: STATUS_COLORS[att.status]?.text }]}>{att.status}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* EMPLOYEES TAB */}
        {tab === 'employees' && (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={16} color="#999" />
              <TextInput style={styles.searchInput} placeholder="Search employees..." value={empSearch} onChangeText={setEmpSearch} placeholderTextColor="#bbb" />
              <TouchableOpacity style={styles.addSmBtn} onPress={() => openEmpModal()} activeOpacity={0.85}>
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addSmBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            {filteredEmps.map(emp => (
              <View key={emp.id} style={styles.empCard}>
                <View style={styles.empCardTop}>
                  <View style={styles.empAvatar}>
                    <Text style={styles.empAvatarText}>{emp.name.split(' ').map(n => n[0]).join('')}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.empName}>{emp.name}</Text>
                    <Text style={styles.empMeta}>{emp.id} • {emp.department}</Text>
                    <Text style={styles.empMeta}>📱 {emp.phone}</Text>
                  </View>
                </View>

                <View style={styles.credBox}>
                  <Ionicons name="person-outline" size={13} color="#1a73e8" />
                  <Text style={styles.credText}> Username: <Text style={styles.credVal}>{emp.username}</Text></Text>
                  <Text style={styles.credSep}>|</Text>
                  <Ionicons name="lock-closed-outline" size={13} color="#1a73e8" />
                  <Text style={styles.credText}> Password: <Text style={styles.credVal}>{emp.password}</Text></Text>
                </View>

                <View style={styles.empActions}>
                  <TouchableOpacity style={styles.empActionBtn} onPress={() => openEmpModal(emp)} activeOpacity={0.85}>
                    <Ionicons name="create-outline" size={14} color="#1a73e8" />
                    <Text style={[styles.empActionText, { color: '#1a73e8' }]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.empActionBtn, { backgroundColor: '#f3e5f5' }]}
                    onPress={() => { setSelectedEmpForPw(emp); setEmpNewPw(''); setEmpPwModal(true); }} activeOpacity={0.85}>
                    <Ionicons name="key-outline" size={14} color="#9c27b0" />
                    <Text style={[styles.empActionText, { color: '#9c27b0' }]}>Change PW</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.empActionBtn, { backgroundColor: '#fce8e6' }]} onPress={() => handleDeleteEmp(emp)} activeOpacity={0.85}>
                    <Ionicons name="trash-outline" size={14} color="#ea4335" />
                    <Text style={[styles.empActionText, { color: '#ea4335' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {/* ATTENDANCE TAB */}
        {tab === 'attendance' && (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={16} color="#999" />
              <TextInput style={styles.searchInput} placeholder="Search by name/ID..." value={attSearch} onChangeText={setAttSearch} placeholderTextColor="#bbb" />
              <TouchableOpacity style={styles.addSmBtn} onPress={() => setAddAttModal(true)} activeOpacity={0.85}>
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addSmBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
              {['All', 'Present', 'Absent', 'Late', 'Half Day', 'Leave'].map(s => (
                <TouchableOpacity key={s} onPress={() => setFilterStatus(s)}
                  style={[styles.chip, filterStatus === s && styles.chipActive]}>
                  <Text style={[styles.chipText, filterStatus === s && styles.chipTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.countTxt}>{filteredAtt.length} records</Text>

            {filteredAtt.map(att => (
              <View key={att.id} style={styles.attCard}>
                <View style={styles.attCardTop}>
                  <View>
                    <Text style={styles.attName}>{att.employeeName}</Text>
                    <Text style={styles.attMeta}>{att.employeeId} • {att.date}</Text>
                    <Text style={styles.attMeta}>In: {att.checkIn || '--'} | Out: {att.checkOut || '--'}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: STATUS_COLORS[att.status]?.bg }]}>
                    <Text style={[styles.badgeText, { color: STATUS_COLORS[att.status]?.text }]}>{att.status}</Text>
                  </View>
                </View>
                <View style={styles.verifyBadges}>
                  <View style={[styles.vBadge, { backgroundColor: att.gpsVerified ? '#e6f4ea' : '#fce8e6' }]}>
                    <Ionicons name={att.gpsVerified ? 'location' : 'location-outline'} size={12} color={att.gpsVerified ? '#34a853' : '#ea4335'} />
                    <Text style={[styles.vBadgeText, { color: att.gpsVerified ? '#34a853' : '#ea4335' }]}> GPS</Text>
                  </View>
                  <View style={[styles.vBadge, { backgroundColor: att.selfieVerified ? '#e6f4ea' : '#fce8e6' }]}>
                    <Ionicons name={att.selfieVerified ? 'camera' : 'camera-outline'} size={12} color={att.selfieVerified ? '#34a853' : '#ea4335'} />
                    <Text style={[styles.vBadgeText, { color: att.selfieVerified ? '#34a853' : '#ea4335' }]}> Selfie</Text>
                  </View>
                  {!att.approved && <View style={styles.vBadge}><Text style={{ fontSize: 11, color: '#f57c00' }}>⏳ Pending</Text></View>}
                </View>
                <View style={styles.attActions}>
                  <TouchableOpacity style={[styles.attActionBtn, { backgroundColor: '#e8f0fe' }]}
                    onPress={() => { setSelectedAtt(att); setNewStatus(att.status); setReason(''); setEditModal(true); }} activeOpacity={0.85}>
                    <Ionicons name="create-outline" size={13} color="#1a73e8" />
                    <Text style={[styles.attActionText, { color: '#1a73e8' }]}>Edit</Text>
                  </TouchableOpacity>
                  {!att.approved && (
                    <>
                      <TouchableOpacity style={[styles.attActionBtn, { backgroundColor: '#e6f4ea' }]}
                        onPress={() => { approveAttendance(att.id, true); Alert.alert('✅', 'Approved'); }} activeOpacity={0.85}>
                        <Ionicons name="checkmark-circle-outline" size={13} color="#34a853" />
                        <Text style={[styles.attActionText, { color: '#34a853' }]}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.attActionBtn, { backgroundColor: '#fce8e6' }]}
                        onPress={() => { approveAttendance(att.id, false); Alert.alert('❌', 'Rejected'); }} activeOpacity={0.85}>
                        <Ionicons name="close-circle-outline" size={13} color="#ea4335" />
                        <Text style={[styles.attActionText, { color: '#ea4335' }]}>Reject</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            ))}
          </>
        )}

        {/* AUDIT LOG TAB */}
        {tab === 'logs' && (
          <>
            <View style={styles.logHeader}>
              <Ionicons name="shield-checkmark" size={18} color="#1a73e8" />
              <Text style={styles.logHeaderTitle}>Audit Log</Text>
              <Text style={styles.logCount}>{auditLogs.length} entries</Text>
            </View>
            {auditLogs.length === 0 && (
              <View style={styles.emptyBox}>
                <Ionicons name="document-text-outline" size={48} color="#ccc" />
                <Text style={styles.emptyText}>No audit logs yet</Text>
              </View>
            )}
            {auditLogs.map(log => (
              <View key={log.id} style={styles.logCard}>
                <View style={styles.logTop}>
                  <Text style={styles.logAdmin}>👤 {log.adminName}</Text>
                  <Text style={styles.logTime}>{log.timestamp}</Text>
                </View>
                <Text style={styles.logEmp}>{log.employeeName} ({log.employeeId}) • {log.date}</Text>
                <View style={styles.statusChange}>
                  <Text style={styles.oldSt}>{log.originalStatus}</Text>
                  <Ionicons name="arrow-forward" size={12} color="#888" />
                  <Text style={styles.newSt}>{log.updatedStatus}</Text>
                </View>
                <Text style={styles.logReason}>📝 {log.reason}</Text>
              </View>
            ))}
          </>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <>
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Admin Account</Text>
              <View style={styles.profileRow}>
                <Text style={styles.profileLabel}>Username</Text>
                <Text style={styles.profileVal}>admin</Text>
              </View>
              <View style={styles.profileRow}>
                <Text style={styles.profileLabel}>Role</Text>
                <Text style={styles.profileVal}>Administrator</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.settingsBtn} onPress={() => setPwModal(true)} activeOpacity={0.85}>
              <View style={styles.settingsBtnLeft}>
                <View style={[styles.settingsIcon, { backgroundColor: '#e8f0fe' }]}>
                  <Ionicons name="key-outline" size={20} color="#1a73e8" />
                </View>
                <Text style={styles.settingsBtnText}>Change Admin Password</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ccc" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingsBtn} onPress={() => setTab('employees')} activeOpacity={0.85}>
              <View style={styles.settingsBtnLeft}>
                <View style={[styles.settingsIcon, { backgroundColor: '#f3e5f5' }]}>
                  <Ionicons name="people-outline" size={20} color="#9c27b0" />
                </View>
                <Text style={styles.settingsBtnText}>Manage Employees & Passwords</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ccc" />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.settingsBtn, { borderColor: '#fce8e6' }]} onPress={handleLogout} activeOpacity={0.85}>
              <View style={styles.settingsBtnLeft}>
                <View style={[styles.settingsIcon, { backgroundColor: '#fce8e6' }]}>
                  <Ionicons name="log-out-outline" size={20} color="#ea4335" />
                </View>
                <Text style={[styles.settingsBtnText, { color: '#ea4335' }]}>Logout</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ea4335" />
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Edit Attendance Modal */}
      <Modal visible={editModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Attendance</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}><Ionicons name="close" size={24} color="#666" /></TouchableOpacity>
            </View>
            {selectedAtt && <Text style={styles.modalSub}>{selectedAtt.employeeName} • {selectedAtt.date}</Text>}
            <Text style={styles.modalLabel}>New Status:</Text>
            <View style={styles.statusGrid}>
              {['Present', 'Absent', 'Late', 'Half Day', 'Leave'].map(s => (
                <TouchableOpacity key={s} onPress={() => setNewStatus(s)}
                  style={[styles.statusOpt, newStatus === s && { backgroundColor: STATUS_COLORS[s]?.bg, borderColor: STATUS_COLORS[s]?.text }]}>
                  <Text style={[styles.statusOptText, newStatus === s && { color: STATUS_COLORS[s]?.text, fontWeight: 'bold' }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.modalLabel}>Reason: *</Text>
            <TextInput style={styles.modalInput} placeholder="Enter reason..." value={reason} onChangeText={setReason} multiline numberOfLines={2} placeholderTextColor="#bbb" />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#f5f5f5' }]} onPress={() => setEditModal(false)}>
                <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#1a73e8' }]} onPress={() => {
                if (!reason.trim()) { Alert.alert('Required', 'Please enter reason'); return; }
                updateAttendanceStatus(selectedAtt.id, newStatus, reason);
                setEditModal(false); Alert.alert('✅ Updated', 'Attendance updated');
              }} activeOpacity={0.85}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Attendance Modal */}
      <Modal visible={addAttModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Attendance</Text>
              <TouchableOpacity onPress={() => setAddAttModal(false)}><Ionicons name="close" size={24} color="#666" /></TouchableOpacity>
            </View>
            <Text style={styles.modalLabel}>Employee ID:</Text>
            <TextInput style={styles.modalInput} placeholder="e.g. EMP001" value={newAtt.employeeId} onChangeText={v => setNewAtt({ ...newAtt, employeeId: v })} placeholderTextColor="#bbb" />
            <Text style={styles.modalLabel}>Date (YYYY-MM-DD):</Text>
            <TextInput style={styles.modalInput} placeholder="2025-06-14" value={newAtt.date} onChangeText={v => setNewAtt({ ...newAtt, date: v })} placeholderTextColor="#bbb" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Check-In:</Text>
                <TextInput style={styles.modalInput} placeholder="09:00" value={newAtt.checkIn} onChangeText={v => setNewAtt({ ...newAtt, checkIn: v })} placeholderTextColor="#bbb" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Check-Out:</Text>
                <TextInput style={styles.modalInput} placeholder="17:00" value={newAtt.checkOut} onChangeText={v => setNewAtt({ ...newAtt, checkOut: v })} placeholderTextColor="#bbb" />
              </View>
            </View>
            <Text style={styles.modalLabel}>Status:</Text>
            <View style={styles.statusGrid}>
              {['Present', 'Absent', 'Late', 'Half Day', 'Leave'].map(s => (
                <TouchableOpacity key={s} onPress={() => setNewAtt({ ...newAtt, status: s })}
                  style={[styles.statusOpt, newAtt.status === s && { backgroundColor: STATUS_COLORS[s]?.bg, borderColor: STATUS_COLORS[s]?.text }]}>
                  <Text style={[styles.statusOptText, newAtt.status === s && { color: STATUS_COLORS[s]?.text, fontWeight: 'bold' }]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#f5f5f5' }]} onPress={() => setAddAttModal(false)}>
                <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#34a853' }]} onPress={() => {
                if (!newAtt.employeeId || !newAtt.date) { Alert.alert('Required', 'Employee ID and date required'); return; }
                const emp = employees.find(e => e.id === newAtt.employeeId);
                if (!emp) { Alert.alert('Error', 'Employee not found'); return; }
                manualAddAttendance({ ...newAtt, employeeName: emp.name });
                setAddAttModal(false); setNewAtt({ employeeId: '', date: '', checkIn: '', checkOut: '', status: 'Present' });
                Alert.alert('✅ Added', 'Attendance added');
              }} activeOpacity={0.85}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Employee Modal (Add/Edit) */}
      <Modal visible={empModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView>
            <View style={[styles.modal, { marginTop: 60 }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingEmp ? 'Edit Employee' : 'New Employee'}</Text>
                <TouchableOpacity onPress={() => setEmpModal(false)}><Ionicons name="close" size={24} color="#666" /></TouchableOpacity>
              </View>
              {[
                { label: 'Full Name *', key: 'name', placeholder: 'Ahmed Khan' },
                { label: 'Department', key: 'department', placeholder: 'Sales, IT, HR...' },
                { label: 'Mobile Number', key: 'phone', placeholder: '0300-1234567' },
                { label: 'Salary', key: 'salary', placeholder: '25000' },
                { label: 'Join Date', key: 'joinDate', placeholder: '2024-01-01' },
                { label: 'Username *', key: 'username', placeholder: 'ahmed' },
                { label: 'Password *', key: 'password', placeholder: 'Min 4 characters' },
              ].map(f => (
                <View key={f.key} style={{ marginBottom: 12 }}>
                  <Text style={styles.modalLabel}>{f.label}</Text>
                  <TextInput style={styles.modalInput} placeholder={f.placeholder} value={empForm[f.key]} onChangeText={v => setEmpForm({ ...empForm, [f.key]: v })} placeholderTextColor="#bbb" autoCapitalize="none" />
                </View>
              ))}
              <View style={styles.modalBtns}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#f5f5f5' }]} onPress={() => setEmpModal(false)}>
                  <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#1a73e8' }]} onPress={saveEmployee} activeOpacity={0.85}>
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>{editingEmp ? 'Update' : 'Add'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Admin Change Password Modal */}
      <Modal visible={pwModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Admin Password</Text>
              <TouchableOpacity onPress={() => setPwModal(false)}><Ionicons name="close" size={24} color="#666" /></TouchableOpacity>
            </View>
            {[
              { label: 'Old Password', val: oldPw, set: setOldPw },
              { label: 'New Password', val: newPw, set: setNewPw },
              { label: 'Confirm Password', val: confirmPw, set: setConfirmPw },
            ].map(f => (
              <View key={f.label} style={{ marginBottom: 12 }}>
                <Text style={styles.modalLabel}>{f.label}</Text>
                <TextInput style={styles.modalInput} value={f.val} onChangeText={f.set} secureTextEntry={!showPw} placeholder={f.label} placeholderTextColor="#bbb" />
              </View>
            ))}
            <TouchableOpacity onPress={() => setShowPw(!showPw)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={16} color="#1a73e8" />
              <Text style={{ color: '#1a73e8', fontSize: 13, marginLeft: 6 }}>{showPw ? 'Hide' : 'Show'} passwords</Text>
            </TouchableOpacity>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#f5f5f5' }]} onPress={() => setPwModal(false)}>
                <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#1a73e8' }]} onPress={handleAdminChangePw} activeOpacity={0.85}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Employee Password Change Modal (Admin) */}
      <Modal visible={empPwModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Employee Password</Text>
              <TouchableOpacity onPress={() => setEmpPwModal(false)}><Ionicons name="close" size={24} color="#666" /></TouchableOpacity>
            </View>
            {selectedEmpForPw && <Text style={styles.modalSub}>{selectedEmpForPw.name} ({selectedEmpForPw.id})</Text>}
            <Text style={styles.modalLabel}>New Password</Text>
            <TextInput style={styles.modalInput} value={empNewPw} onChangeText={setEmpNewPw} placeholder="New password" secureTextEntry placeholderTextColor="#bbb" />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#f5f5f5' }]} onPress={() => setEmpPwModal(false)}>
                <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#9c27b0' }]} onPress={handleEmpPwChange} activeOpacity={0.85}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Change</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f7fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1a73e8', paddingHorizontal: 16, paddingVertical: 14 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pendingBadge: { backgroundColor: '#f57c00', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pendingBadgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  logoutBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10 },
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabItemActive: { borderBottomColor: '#1a73e8' },
  tabLabel: { fontSize: 10, color: '#aaa', marginTop: 2 },
  tabLabelActive: { color: '#1a73e8', fontWeight: '600' },
  content: { flex: 1 },
  dateCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: 14, padding: 18, backgroundColor: '#1a73e8', borderRadius: 18 },
  dateText: { fontSize: 13, color: 'rgba(255,255,255,0.9)', flex: 1 },
  pctCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  pctNum: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  pctSub: { fontSize: 9, color: 'rgba(255,255,255,0.8)' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, gap: 8, marginBottom: 4 },
  statCard: { width: '30%', borderRadius: 14, padding: 12, alignItems: 'center', marginHorizontal: 4 },
  statVal: { fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  statLbl: { fontSize: 10, color: '#666', marginTop: 2 },
  pendingAlert: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff3e0', marginHorizontal: 14, marginBottom: 10, padding: 14, borderRadius: 14, borderLeftWidth: 3, borderLeftColor: '#f57c00', gap: 8 },
  pendingAlertText: { flex: 1, fontSize: 13, color: '#e65100', fontWeight: '500' },
  sectionCard: { marginHorizontal: 14, marginBottom: 12, backgroundColor: '#fff', borderRadius: 16, padding: 16, elevation: 1, borderWidth: 1, borderColor: '#f0f0f0' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#222', marginBottom: 12 },
  actRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5', gap: 10 },
  actDot: { width: 8, height: 8, borderRadius: 4 },
  actName: { fontSize: 13, fontWeight: '600', color: '#222' },
  actDate: { fontSize: 11, color: '#888', marginTop: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  // Search
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 14, marginVertical: 10, borderRadius: 14, paddingHorizontal: 14, height: 48, elevation: 1, borderWidth: 1, borderColor: '#eee', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#222' },
  addSmBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a73e8', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, gap: 4 },
  addSmBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  // Employee cards
  empCard: { marginHorizontal: 14, marginBottom: 10, backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 1, borderWidth: 1, borderColor: '#f0f0f0' },
  empCardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  empAvatar: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#e8f0fe', justifyContent: 'center', alignItems: 'center' },
  empAvatarText: { fontSize: 15, fontWeight: 'bold', color: '#1a73e8' },
  empName: { fontSize: 15, fontWeight: 'bold', color: '#222' },
  empMeta: { fontSize: 12, color: '#888', marginTop: 1 },
  credBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f7ff', padding: 10, borderRadius: 10, marginBottom: 10, flexWrap: 'wrap', gap: 4 },
  credText: { fontSize: 12, color: '#666' },
  credVal: { fontWeight: 'bold', color: '#1a73e8' },
  credSep: { color: '#ccc', marginHorizontal: 6 },
  empActions: { flexDirection: 'row', gap: 8 },
  empActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e8f0fe', paddingVertical: 8, borderRadius: 10, gap: 4 },
  empActionText: { fontSize: 12, fontWeight: '600' },
  // Attendance cards
  filterRow: { marginVertical: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f0f0f0' },
  chipActive: { backgroundColor: '#1a73e8' },
  chipText: { fontSize: 12, color: '#666' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  countTxt: { fontSize: 12, color: '#888', marginHorizontal: 16, marginBottom: 4 },
  attCard: { marginHorizontal: 14, marginBottom: 10, backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 1, borderWidth: 1, borderColor: '#f0f0f0' },
  attCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  attName: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  attMeta: { fontSize: 12, color: '#888', marginTop: 2 },
  verifyBadges: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  vBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: '#f5f5f5' },
  vBadgeText: { fontSize: 11 },
  attActions: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  attActionBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, gap: 4 },
  attActionText: { fontSize: 12, fontWeight: '600' },
  // Audit Log
  logHeader: { flexDirection: 'row', alignItems: 'center', margin: 14, padding: 14, backgroundColor: '#e8f0fe', borderRadius: 14, gap: 8 },
  logHeaderTitle: { flex: 1, fontSize: 15, fontWeight: 'bold', color: '#1a73e8' },
  logCount: { fontSize: 12, color: '#1a73e8', fontWeight: '600' },
  logCard: { marginHorizontal: 14, marginBottom: 10, backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 1, borderLeftWidth: 4, borderLeftColor: '#1a73e8', borderWidth: 1, borderColor: '#f0f0f0' },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  logAdmin: { fontSize: 13, fontWeight: 'bold', color: '#222' },
  logTime: { fontSize: 11, color: '#888' },
  logEmp: { fontSize: 12, color: '#555', marginBottom: 6 },
  statusChange: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  oldSt: { fontSize: 12, color: '#ea4335', fontWeight: '600', backgroundColor: '#fce8e6', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  newSt: { fontSize: 12, color: '#34a853', fontWeight: '600', backgroundColor: '#e6f4ea', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  logReason: { fontSize: 12, color: '#666', fontStyle: 'italic' },
  emptyBox: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 13, color: '#aaa', marginTop: 10 },
  // Settings
  settingsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', marginHorizontal: 14, marginBottom: 10, padding: 16, borderRadius: 16, elevation: 1, borderWidth: 1, borderColor: '#f0f0f0' },
  settingsBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  settingsIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingsBtnText: { fontSize: 14, fontWeight: '600', color: '#222' },
  profileRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  profileLabel: { fontSize: 13, color: '#888' },
  profileVal: { fontSize: 13, fontWeight: '600', color: '#222' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#222' },
  modalSub: { fontSize: 13, color: '#888', marginBottom: 16 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8 },
  modalInput: { borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, padding: 12, fontSize: 14, color: '#222', backgroundColor: '#fafafa', marginBottom: 2 },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  statusOpt: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: '#e0e0e0', backgroundColor: '#f9f9f9' },
  statusOptText: { fontSize: 12, color: '#666' },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 16 },
  modalBtn: { flex: 1, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
});
