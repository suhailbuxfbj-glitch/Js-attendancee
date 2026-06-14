import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AppContext = createContext();

const INITIAL_EMPLOYEES = [
  { id: 'EMP001', name: 'Ahmed Khan', department: 'Sales', phone: '0300-1234567', salary: 25000, joinDate: '2024-01-01', username: 'ahmed', password: '1234', role: 'employee' },
  { id: 'EMP002', name: 'Sara Ali', department: 'Accounts', phone: '0301-2345678', salary: 22000, joinDate: '2024-02-15', username: 'sara', password: '1234', role: 'employee' },
  { id: 'EMP003', name: 'Usman Malik', department: 'Warehouse', phone: '0302-3456789', salary: 18000, joinDate: '2024-03-01', username: 'usman', password: '1234', role: 'employee' },
  { id: 'EMP004', name: 'Fatima Raza', department: 'HR', phone: '0303-4567890', salary: 28000, joinDate: '2023-12-01', username: 'fatima', password: '1234', role: 'employee' },
  { id: 'EMP005', name: 'Bilal Sheikh', department: 'IT', phone: '0304-5678901', salary: 35000, joinDate: '2023-11-01', username: 'bilal', password: '1234', role: 'employee' },
];

const ADMIN_USER = { id: 'ADMIN001', username: 'admin', password: 'admin123', name: 'Admin', role: 'admin', phone: '0300-0000000' };

const INITIAL_ATTENDANCE = [
  { id: 'ATT001', employeeId: 'EMP001', employeeName: 'Ahmed Khan', date: '2025-06-10', checkIn: '09:00', checkOut: '17:00', status: 'Present', gpsVerified: true, selfieVerified: true, adminRemarks: '', approved: true },
  { id: 'ATT002', employeeId: 'EMP002', employeeName: 'Sara Ali', date: '2025-06-10', checkIn: '09:30', checkOut: '17:00', status: 'Late', gpsVerified: true, selfieVerified: true, adminRemarks: 'Traffic issue', approved: true },
  { id: 'ATT003', employeeId: 'EMP003', employeeName: 'Usman Malik', date: '2025-06-10', checkIn: '', checkOut: '', status: 'Absent', gpsVerified: false, selfieVerified: false, adminRemarks: '', approved: false },
  { id: 'ATT004', employeeId: 'EMP004', employeeName: 'Fatima Raza', date: '2025-06-10', checkIn: '09:00', checkOut: '13:00', status: 'Half Day', gpsVerified: true, selfieVerified: true, adminRemarks: 'Medical appointment', approved: true },
  { id: 'ATT005', employeeId: 'EMP005', employeeName: 'Bilal Sheikh', date: '2025-06-10', checkIn: '09:00', checkOut: '17:30', status: 'Present', gpsVerified: true, selfieVerified: true, adminRemarks: '', approved: true },
];

const INITIAL_AUDIT_LOGS = [
  { id: 'LOG001', adminName: 'Admin', timestamp: '2025-06-10 10:30:00', employeeName: 'Sara Ali', employeeId: 'EMP002', date: '2025-06-10', originalStatus: 'Present', updatedStatus: 'Late', reason: 'Arrived at 09:30' },
];

export function AppProvider({ children }) {
  const [employees, setEmployees] = useState(INITIAL_EMPLOYEES);
  const [adminUser, setAdminUser] = useState(ADMIN_USER);
  const [attendance, setAttendance] = useState(INITIAL_ATTENDANCE);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const empData = await AsyncStorage.getItem('employees');
      const attData = await AsyncStorage.getItem('attendance');
      const logData = await AsyncStorage.getItem('auditLogs');
      const adminData = await AsyncStorage.getItem('adminUser');
      if (empData) setEmployees(JSON.parse(empData));
      if (attData) setAttendance(JSON.parse(attData));
      if (logData) setAuditLogs(JSON.parse(logData));
      if (adminData) setAdminUser(JSON.parse(adminData));
    } catch (e) { console.log('Load error', e); }
  };

  const save = async (key, data) => {
    try { await AsyncStorage.setItem(key, JSON.stringify(data)); } catch (e) { }
  };

  // AUTH
  const login = (username, password) => {
    // Check admin
    if (username.toLowerCase() === adminUser.username && password === adminUser.password) {
      return { ...adminUser };
    }
    // Check employees
    const emp = employees.find(e => e.username.toLowerCase() === username.toLowerCase() && e.password === password);
    if (emp) return { ...emp };
    return null;
  };

  // CHANGE PASSWORD
  const changePasswordWithOld = (userId, isAdmin, oldPassword, newPassword) => {
    if (isAdmin) {
      if (adminUser.password !== oldPassword) return { success: false, message: 'Old password is incorrect' };
      const updated = { ...adminUser, password: newPassword };
      setAdminUser(updated);
      save('adminUser', updated);
      return { success: true };
    } else {
      const emp = employees.find(e => e.id === userId);
      if (!emp) return { success: false, message: 'Employee not found' };
      if (emp.password !== oldPassword) return { success: false, message: 'Old password is incorrect' };
      const updated = employees.map(e => e.id === userId ? { ...e, password: newPassword } : e);
      setEmployees(updated);
      save('employees', updated);
      return { success: true };
    }
  };

  // FORGOT PASSWORD via phone
  const forgotPasswordByPhone = (phone, newPassword, isAdmin) => {
    if (isAdmin) {
      if (adminUser.phone !== phone) return { success: false, message: 'Mobile number not found' };
      const updated = { ...adminUser, password: newPassword };
      setAdminUser(updated);
      save('adminUser', updated);
      return { success: true };
    } else {
      const emp = employees.find(e => e.phone === phone);
      if (!emp) return { success: false, message: 'Mobile number not found' };
      const updated = employees.map(e => e.phone === phone ? { ...e, password: newPassword } : e);
      setEmployees(updated);
      save('employees', updated);
      return { success: true, empName: emp.name };
    }
  };

  // EMPLOYEE CRUD
  const addEmployee = (emp) => {
    const newId = `EMP${String(employees.length + 1).padStart(3, '0')}`;
    const newEmp = { ...emp, id: newId, role: 'employee' };
    const updated = [...employees, newEmp];
    setEmployees(updated);
    save('employees', updated);
    return newEmp;
  };

  const updateEmployee = (id, data) => {
    const updated = employees.map(e => e.id === id ? { ...e, ...data } : e);
    setEmployees(updated);
    save('employees', updated);
  };

  const deleteEmployee = (id) => {
    const updated = employees.filter(e => e.id !== id);
    setEmployees(updated);
    save('employees', updated);
  };

  // Admin change employee password directly
  const adminChangeEmployeePassword = (empId, newPassword) => {
    const updated = employees.map(e => e.id === empId ? { ...e, password: newPassword } : e);
    setEmployees(updated);
    save('employees', updated);
  };

  // ATTENDANCE
  const addAttendance = (record) => {
    const newRecord = { ...record, id: `ATT${String(attendance.length + 1).padStart(3, '0')}`, approved: false };
    const updated = [...attendance, newRecord];
    setAttendance(updated);
    save('attendance', updated);
    return newRecord;
  };

  const updateAttendanceStatus = (attId, newStatus, reason, adminName = 'Admin') => {
    const record = attendance.find(a => a.id === attId);
    if (!record) return;
    const originalStatus = record.status;
    const updated = attendance.map(a => a.id === attId ? { ...a, status: newStatus, adminRemarks: reason, approved: true } : a);
    setAttendance(updated);
    save('attendance', updated);
    const log = {
      id: `LOG${String(auditLogs.length + 1).padStart(3, '0')}`,
      adminName, timestamp: new Date().toLocaleString('en-PK'),
      employeeName: record.employeeName, employeeId: record.employeeId,
      date: record.date, originalStatus, updatedStatus: newStatus, reason,
    };
    const updatedLogs = [log, ...auditLogs];
    setAuditLogs(updatedLogs);
    save('auditLogs', updatedLogs);
  };

  const approveAttendance = (attId, approved, adminName = 'Admin') => {
    const record = attendance.find(a => a.id === attId);
    if (!record) return;
    const updated = attendance.map(a => a.id === attId ? { ...a, approved } : a);
    setAttendance(updated);
    save('attendance', updated);
    const log = {
      id: `LOG${String(auditLogs.length + 1).padStart(3, '0')}`,
      adminName, timestamp: new Date().toLocaleString('en-PK'),
      employeeName: record.employeeName, employeeId: record.employeeId,
      date: record.date, originalStatus: record.status, updatedStatus: record.status,
      reason: approved ? 'Attendance Approved' : 'Attendance Rejected',
    };
    const updatedLogs = [log, ...auditLogs];
    setAuditLogs(updatedLogs);
    save('auditLogs', updatedLogs);
  };

  const manualAddAttendance = (record, adminName = 'Admin') => {
    const newRecord = { ...record, id: `ATT${String(attendance.length + 1).padStart(3, '0')}`, approved: true, gpsVerified: false, selfieVerified: false, adminRemarks: `Manually added by ${adminName}` };
    const updated = [...attendance, newRecord];
    setAttendance(updated);
    save('attendance', updated);
    const log = {
      id: `LOG${String(auditLogs.length + 1).padStart(3, '0')}`,
      adminName, timestamp: new Date().toLocaleString('en-PK'),
      employeeName: record.employeeName, employeeId: record.employeeId,
      date: record.date, originalStatus: 'N/A', updatedStatus: record.status, reason: 'Manually added by Admin',
    };
    const updatedLogs = [log, ...auditLogs];
    setAuditLogs(updatedLogs);
    save('auditLogs', updatedLogs);
  };

  const deleteAttendance = (id) => {
    const updated = attendance.filter(a => a.id !== id);
    setAttendance(updated);
    save('attendance', updated);
  };

  const getTodayStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayAtt = attendance.filter(a => a.date === today);
    return {
      total: employees.length,
      present: todayAtt.filter(a => a.status === 'Present').length,
      absent: todayAtt.filter(a => a.status === 'Absent').length,
      late: todayAtt.filter(a => a.status === 'Late').length,
      halfDay: todayAtt.filter(a => a.status === 'Half Day').length,
      onLeave: todayAtt.filter(a => a.status === 'Leave').length,
      percentage: employees.length > 0
        ? Math.round((todayAtt.filter(a => ['Present', 'Late', 'Half Day'].includes(a.status)).length / employees.length) * 100) : 0,
    };
  };

  return (
    <AppContext.Provider value={{
      employees, adminUser, attendance, auditLogs,
      login, changePasswordWithOld, forgotPasswordByPhone,
      addEmployee, updateEmployee, deleteEmployee, adminChangeEmployeePassword,
      addAttendance, updateAttendanceStatus, approveAttendance,
      manualAddAttendance, deleteAttendance, getTodayStats,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
