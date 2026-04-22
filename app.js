/* ============================================================
   PIMS — Patient Information Management System
   app.js — Complete Application Logic
   ============================================================ */

'use strict';

/* ============================================================
   STORAGE MANAGER — Centralized localStorage wrapper
   All methods structured for future fetch() swap
   ============================================================ */
const StorageManager = {
  _read(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  },
  _write(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; }
    catch { return false; }
  },

  // Patients
  getPatients() { return this._read('pims_patients') || []; },
  savePatients(arr) { return this._write('pims_patients', arr); },
  getPatient(id) { return this.getPatients().find(p => p.id === id) || null; },
  savePatient(patient) {
    const all = this.getPatients();
    const idx = all.findIndex(p => p.id === patient.id);
    if (idx >= 0) all[idx] = patient; else all.push(patient);
    return this.savePatients(all);
  },
  deletePatient(id) {
    const all = this.getPatients().filter(p => p.id !== id);
    return this.savePatients(all);
  },

  // Doctors
  getDoctors() { return this._read('pims_doctors') || []; },
  saveDoctors(arr) { return this._write('pims_doctors', arr); },
  getDoctor(id) { return this.getDoctors().find(d => d.id === id) || null; },
  saveDoctor(doc) {
    const all = this.getDoctors();
    const idx = all.findIndex(d => d.id === doc.id);
    if (idx >= 0) all[idx] = doc; else all.push(doc);
    return this.saveDoctors(all);
  },

  // Appointments
  getAppointments() { return this._read('pims_appointments') || []; },
  saveAppointments(arr) { return this._write('pims_appointments', arr); },
  getAppointment(id) { return this.getAppointments().find(a => a.id === id) || null; },
  saveAppointment(appt) {
    const all = this.getAppointments();
    const idx = all.findIndex(a => a.id === appt.id);
    if (idx >= 0) all[idx] = appt; else all.push(appt);
    return this.saveAppointments(all);
  },
  deleteAppointment(id) {
    const all = this.getAppointments().filter(a => a.id !== id);
    return this.saveAppointments(all);
  },

  // Activity Log
  getActivityLog() { return this._read('pims_activity') || []; },
  logActivity(action, details, icon = '📋') {
    const log = this.getActivityLog();
    log.unshift({ id: Utils.uid(), action, details, icon, ts: new Date().toISOString() });
    if (log.length > 50) log.length = 50;
    return this._write('pims_activity', log);
  },

  // Session
  getSession() { return this._read('pims_session'); },
  setSession(data) { return this._write('pims_session', data); },
  clearSession() { localStorage.removeItem('pims_session'); },

  // Seeded flag
  isSeeded() { return this._read('pims_seeded') === true; },
  markSeeded() { this._write('pims_seeded', true); }
};

/* ============================================================
   UTILITIES
   ============================================================ */
const Utils = {
  uid(prefix = '') {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let r = '';
    for (let i = 0; i < 6; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return prefix + r;
  },
  patientId() { return 'PIMS-' + Math.random().toString(36).substr(2, 6).toUpperCase(); },
  doctorId() { return 'DR-' + Math.random().toString(36).substr(2, 6).toUpperCase(); },
  apptId() { return 'APT-' + Math.random().toString(36).substr(2, 6).toUpperCase(); },
  entryId() { return 'ENT-' + Math.random().toString(36).substr(2, 6).toUpperCase(); },

  formatDate(iso) {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  },
  formatDateTime(iso) {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' +
           d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  },
  formatTime(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  },
  timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  },
  today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  },
  calcAge(dob) {
    if (!dob) return 'N/A';
    const diff = new Date() - new Date(dob);
    return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
  },
  genderIcon(g) { return g === 'Male' ? '♂' : g === 'Female' ? '♀' : '⚧'; },
  bloodGroupColor(bg) {
    const map = {'A+':'#DC2626','A-':'#B91C1C','B+':'#D97706','B-':'#92400E',
                 'AB+':'#7C3AED','AB-':'#5B21B6','O+':'#059669','O-':'#065F46'};
    return map[bg] || '#475569';
  },
  deptIcon(dept) {
    const map = {'OPD':'🏥','Emergency':'🚨','General Medicine':'💊','Cardiology':'❤️',
                 'Pediatrics':'👶','Orthopedics':'🦴'};
    return map[dept] || '🏥';
  },
  debounce(fn, delay = 300) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  },
  el(id) { return document.getElementById(id); },
  escHtml(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  },
  copyToClipboard(text) {
    navigator.clipboard?.writeText(text).catch(() => {});
  }
};

/* ============================================================
   SEED DATA — Populate on first load
   ============================================================ */
const SeedData = {
  init() {
    if (StorageManager.isSeeded()) return;

    // Seed doctors
    const doctors = [
      { id: 'DR-DEMO01', name: 'Dr. Sarah Ahmed', degree: 'MBBS, FCPS', services: 'Cardiologist', dept: 'Cardiology', experience: 12, registeredAt: new Date('2024-01-10').toISOString() },
      { id: 'DR-DEMO02', name: 'Dr. James Wilson', degree: 'MBBS, MS', services: 'Surgeon', dept: 'General Medicine', experience: 8, registeredAt: new Date('2024-02-15').toISOString() },
      { id: 'DR-DEMO03', name: 'Dr. Ayesha Khan', degree: 'MBBS, DCH', services: 'Pediatrician', dept: 'Pediatrics', experience: 6, registeredAt: new Date('2024-03-01').toISOString() },
    ];
    doctors.forEach(d => StorageManager.saveDoctor(d));

    // Seed patients
    const today = new Date();
    const patients = [
      {
        id: 'PIMS-000001', name: 'Muhammad Ali Khan', dob: '1985-04-12', gender: 'Male', bloodGroup: 'B+',
        phone: '+92-300-1234567', email: 'ali.khan@email.com', address: 'House 12, Street 5, Abbottabad',
        emergencyName: 'Fatima Khan', emergencyPhone: '+92-300-9876543', dept: 'Cardiology',
        registeredAt: new Date('2025-11-20').toISOString(),
        history: [
          { id: 'ENT-001', diagnosis: 'Hypertension Stage 2', symptoms: 'Headaches, dizziness, high BP (160/100)', medications: 'Amlodipine 5mg, Losartan 50mg', notes: 'Regular monitoring required', severity: 'monitoring', addedBy: 'DR-DEMO01', addedByName: 'Dr. Sarah Ahmed', ts: new Date('2025-11-21').toISOString() },
          { id: 'ENT-002', diagnosis: 'Type 2 Diabetes', symptoms: 'Increased thirst, fatigue', medications: 'Metformin 500mg', notes: 'Diet control + exercise advised', severity: 'routine', addedBy: 'DR-DEMO01', addedByName: 'Dr. Sarah Ahmed', ts: new Date('2025-12-05').toISOString() }
        ]
      },
      {
        id: 'PIMS-000002', name: 'Fatima Zara Hussain', dob: '1992-07-22', gender: 'Female', bloodGroup: 'O+',
        phone: '+92-321-5678901', email: 'fatima.hussain@email.com', address: 'Flat 3B, Garden Town, Lahore',
        emergencyName: 'Ahmad Hussain', emergencyPhone: '+92-321-1234567', dept: 'OPD',
        registeredAt: new Date('2025-12-01').toISOString(),
        history: [
          { id: 'ENT-003', diagnosis: 'Acute Bronchitis', symptoms: 'Persistent cough, fever 101°F, chest tightness', medications: 'Amoxicillin 500mg, Salbutamol inhaler', notes: 'Follow up in 5 days', severity: 'attention', addedBy: 'DR-DEMO02', addedByName: 'Dr. James Wilson', ts: new Date('2025-12-02').toISOString() }
        ]
      },
      {
        id: 'PIMS-000003', name: 'Ahmed Raza Malik', dob: '1978-01-30', gender: 'Male', bloodGroup: 'A+',
        phone: '+92-333-2345678', email: 'ahmed.malik@email.com', address: 'Block C, DHA Phase 2, Islamabad',
        emergencyName: 'Sara Malik', emergencyPhone: '+92-333-8765432', dept: 'Emergency',
        registeredAt: new Date('2025-12-10').toISOString(),
        history: [
          { id: 'ENT-004', diagnosis: 'Myocardial Infarction (STEMI)', symptoms: 'Severe chest pain, shortness of breath, diaphoresis, left arm pain', medications: 'Aspirin 325mg, Nitroglycerin, Heparin IV, Atorvastatin 80mg', notes: 'CRITICAL — ICU admission required. Echocardiogram ordered.', severity: 'critical', addedBy: 'DR-DEMO01', addedByName: 'Dr. Sarah Ahmed', ts: new Date('2025-12-10').toISOString() }
        ]
      },
      {
        id: 'PIMS-000004', name: 'Sara Bibi Tanveer', dob: '2018-09-05', gender: 'Female', bloodGroup: 'AB+',
        phone: '+92-345-3456789', email: 'tanveer.parent@email.com', address: 'Village Havelian, Abbottabad',
        emergencyName: 'Tanveer Ahmad', emergencyPhone: '+92-345-9012345', dept: 'Pediatrics',
        registeredAt: new Date('2026-01-05').toISOString(),
        history: [
          { id: 'ENT-005', diagnosis: 'Acute Gastroenteritis', symptoms: 'Vomiting x4, loose stools, mild fever (99.8°F)', medications: 'ORS, Ondansetron 2mg, Zinc tablets', notes: 'IV fluids given. Monitor hydration. Parent educated on ORS', severity: 'attention', addedBy: 'DR-DEMO03', addedByName: 'Dr. Ayesha Khan', ts: new Date('2026-01-06').toISOString() }
        ]
      },
      {
        id: 'PIMS-000005', name: 'Khalid Mehmood Sheikh', dob: '1965-11-18', gender: 'Male', bloodGroup: 'O-',
        phone: '+92-312-4567890', email: 'khalid.sheikh@email.com', address: 'Sector F-7, Islamabad',
        emergencyName: 'Nadia Sheikh', emergencyPhone: '+92-312-0987654', dept: 'Orthopedics',
        registeredAt: new Date('2026-01-15').toISOString(),
        history: [
          { id: 'ENT-006', diagnosis: 'Right Hip Osteoarthritis (Grade III)', symptoms: 'Severe right hip pain, limited range of motion, difficulty walking', medications: 'Diclofenac 75mg, Glucosamine 1500mg, Calcium + Vit D', notes: 'Hip replacement surgery discussed. X-ray confirms Grade III OA. Surgery scheduled.', severity: 'monitoring', addedBy: 'DR-DEMO02', addedByName: 'Dr. James Wilson', ts: new Date('2026-01-16').toISOString() }
        ]
      },
      {
        id: 'PIMS-000006', name: 'Amna Tariq Butt', dob: '1995-03-14', gender: 'Female', bloodGroup: 'A-',
        phone: '+92-301-6789012', email: 'amna.butt@email.com', address: 'Model Town, Lahore',
        emergencyName: 'Tariq Butt', emergencyPhone: '+92-301-2109876', dept: 'General Medicine',
        registeredAt: new Date('2026-02-01').toISOString(),
        history: []
      },
      {
        id: 'PIMS-000007', name: 'Usman Farooq Chaudhry', dob: '2010-06-25', gender: 'Male', bloodGroup: 'B-',
        phone: '+92-315-7890123', email: 'farooq.parent@email.com', address: 'Cantt, Rawalpindi',
        emergencyName: 'Farooq Chaudhry', emergencyPhone: '+92-315-3210987', dept: 'Pediatrics',
        registeredAt: new Date('2026-02-20').toISOString(),
        history: []
      }
    ];
    patients.forEach(p => StorageManager.savePatient(p));

    // Seed appointments
    const todayStr = Utils.today();
    const [y, m, d] = todayStr.split('-').map(Number);
    const makeDate = (dayOffset, time) => {
      const dt = new Date(y, m-1, d + dayOffset);
      return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}T${time}`;
    };

    const appointments = [
      { id: 'APT-001', patientId: 'PIMS-000001', patientName: 'Muhammad Ali Khan', doctorId: 'DR-DEMO01', doctorName: 'Dr. Sarah Ahmed', dept: 'Cardiology', date: makeDate(0, '09:00'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-01').toISOString() },
      { id: 'APT-002', patientId: 'PIMS-000002', patientName: 'Fatima Zara Hussain', doctorId: 'DR-DEMO02', doctorName: 'Dr. James Wilson', dept: 'OPD', date: makeDate(0, '10:30'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-02').toISOString() },
      { id: 'APT-003', patientId: 'PIMS-000003', patientName: 'Ahmed Raza Malik', doctorId: 'DR-DEMO01', doctorName: 'Dr. Sarah Ahmed', dept: 'Emergency', date: makeDate(0, '14:00'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-03').toISOString() },
      { id: 'APT-004', patientId: 'PIMS-000004', patientName: 'Sara Bibi Tanveer', doctorId: 'DR-DEMO03', doctorName: 'Dr. Ayesha Khan', dept: 'Pediatrics', date: makeDate(1, '09:30'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-04').toISOString() },
      { id: 'APT-005', patientId: 'PIMS-000005', patientName: 'Khalid Mehmood Sheikh', doctorId: 'DR-DEMO02', doctorName: 'Dr. James Wilson', dept: 'Orthopedics', date: makeDate(-3, '11:00'), status: 'Completed', bookedBy: 'system', bookedAt: new Date('2026-03-01').toISOString() },
      { id: 'APT-006', patientId: 'PIMS-000006', patientName: 'Amna Tariq Butt', doctorId: 'DR-DEMO02', doctorName: 'Dr. James Wilson', dept: 'General Medicine', date: makeDate(-1, '10:00'), status: 'Completed', bookedBy: 'system', bookedAt: new Date('2026-03-05').toISOString() },
      { id: 'APT-007', patientId: 'PIMS-000007', patientName: 'Usman Farooq Chaudhry', doctorId: 'DR-DEMO03', doctorName: 'Dr. Ayesha Khan', dept: 'Pediatrics', date: makeDate(2, '15:30'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-06').toISOString() },
      { id: 'APT-008', patientId: 'PIMS-000001', patientName: 'Muhammad Ali Khan', doctorId: 'DR-DEMO01', doctorName: 'Dr. Sarah Ahmed', dept: 'Cardiology', date: makeDate(3, '11:00'), status: 'Scheduled', bookedBy: 'system', bookedAt: new Date('2026-03-07').toISOString() },
    ];
    appointments.forEach(a => StorageManager.saveAppointment(a));

    // Seed activity log
    const logs = [
      { id: 'L1', action: 'Patient Registered', details: 'Muhammad Ali Khan (PIMS-000001)', icon: '👤', ts: new Date('2025-11-20T09:15:00').toISOString() },
      { id: 'L2', action: 'EHR Updated', details: 'Hypertension record for Ali Khan', icon: '📋', ts: new Date('2025-11-21T10:30:00').toISOString() },
      { id: 'L3', action: 'Patient Registered', details: 'Fatima Zara Hussain (PIMS-000002)', icon: '👤', ts: new Date('2025-12-01T08:45:00').toISOString() },
      { id: 'L4', action: 'Critical Case Added', details: 'Ahmed Raza Malik — STEMI', icon: '🚨', ts: new Date('2025-12-10T16:00:00').toISOString() },
      { id: 'L5', action: 'Appointment Booked', details: 'Ali Khan with Dr. Sarah — Today 9:00 AM', icon: '📅', ts: new Date('2026-03-01T08:00:00').toISOString() },
    ];
    StorageManager._write('pims_activity', logs);

    StorageManager.markSeeded();
  }
};

/* ============================================================
   AUTH MODULE
   ============================================================ */
const Auth = {
  currentSession: null,

  init() {
    const session = StorageManager.getSession();
    if (session) {
      this.currentSession = session;
      return true; // already logged in
    }
    return false;
  },

  loginDoctor(id) {
    const doctor = StorageManager.getDoctor(id.trim().toUpperCase());
    if (!doctor) return { ok: false, msg: 'Doctor ID not found. Please check or register.' };
    this.currentSession = { role: 'doctor', id: doctor.id, name: doctor.name, data: doctor };
    StorageManager.setSession(this.currentSession);
    return { ok: true };
  },

  registerDoctor(data) {
    const id = Utils.doctorId();
    const doc = { id, ...data, registeredAt: new Date().toISOString() };
    StorageManager.saveDoctor(doc);
    StorageManager.logActivity('Doctor Registered', `${data.name} (${id})`, '👨‍⚕️');
    this.currentSession = { role: 'doctor', id: doc.id, name: doc.name, data: doc };
    StorageManager.setSession(this.currentSession);
    return { ok: true, doctor: doc };
  },

  loginPatient(id) {
    const patient = StorageManager.getPatient(id.trim().toUpperCase());
    if (!patient) return { ok: false, msg: 'Patient ID not found. Please register first.' };
    this.currentSession = { role: 'patient', id: patient.id, name: patient.name, data: patient };
    StorageManager.setSession(this.currentSession);
    return { ok: true };
  },

  registerPatient(data) {
    const id = Utils.patientId();
    const patient = { id, ...data, history: [], registeredAt: new Date().toISOString() };
    StorageManager.savePatient(patient);
    StorageManager.logActivity('Patient Registered', `${data.name} (${id})`, '👤');
    this.currentSession = { role: 'patient', id: patient.id, name: patient.name, data: patient };
    StorageManager.setSession(this.currentSession);
    return { ok: true, patient };
  },

  logout() {
    this.currentSession = null;
    StorageManager.clearSession();
  },

  isDoctor() { return this.currentSession?.role === 'doctor'; },
  isPatient() { return this.currentSession?.role === 'patient'; },
  getRole() { return this.currentSession?.role || null; },
  getName() { return this.currentSession?.name || 'User'; },
  getId() { return this.currentSession?.id || ''; }
};

/* ============================================================
   PATIENT MANAGER
   ============================================================ */
const PatientManager = {
  DEPARTMENTS: ['OPD', 'Emergency', 'General Medicine', 'Cardiology', 'Pediatrics', 'Orthopedics'],
  BLOOD_GROUPS: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  GENDERS: ['Male', 'Female', 'Other'],
  SEVERITY_LEVELS: [
    { val: 'routine', label: 'Routine', cls: 'routine' },
    { val: 'monitoring', label: 'Monitoring', cls: 'monitoring' },
    { val: 'attention', label: 'Needs Attention', cls: 'attention' },
    { val: 'critical', label: 'Critical', cls: 'critical' }
  ],

  getAll() { return StorageManager.getPatients(); },
  getById(id) { return StorageManager.getPatient(id); },

  search(query) {
    if (!query.trim()) return this.getAll();
    const q = query.toLowerCase();
    return this.getAll().filter(p =>
      p.id.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.dept && p.dept.toLowerCase().includes(q))
    );
  },

  filterByDept(dept) {
    if (!dept) return this.getAll();
    return this.getAll().filter(p => p.dept === dept);
  },

  buildRegistrationFormHTML(compact = false) {
    const deptOpts = this.DEPARTMENTS.map(d => `<option>${d}</option>`).join('');
    const bgOpts = this.BLOOD_GROUPS.map(b => `<option>${b}</option>`).join('');
    const gOpts = this.GENDERS.map(g => `<option>${g}</option>`).join('');

    return `
      <div class="form-section-title">👤 Personal Information</div>
      <div class="form-row-2">
        <div class="form-group"><label class="form-label">Full Name *</label>
          <input type="text" id="reg-name" class="form-ctrl" placeholder="Full legal name">
          <span class="ferr" id="ferr-name"></span></div>
        <div class="form-group"><label class="form-label">Date of Birth *</label>
          <input type="date" id="reg-dob" class="form-ctrl" max="${Utils.today()}">
          <span class="ferr" id="ferr-dob"></span></div>
      </div>
      <div class="form-row-3">
        <div class="form-group"><label class="form-label">Gender *</label>
          <select id="reg-gender" class="form-ctrl"><option value="">Select</option>${gOpts}</select>
          <span class="ferr" id="ferr-gender"></span></div>
        <div class="form-group"><label class="form-label">Blood Group *</label>
          <select id="reg-blood" class="form-ctrl"><option value="">Select</option>${bgOpts}</select>
          <span class="ferr" id="ferr-blood"></span></div>
        <div class="form-group"><label class="form-label">Department *</label>
          <select id="reg-dept" class="form-ctrl"><option value="">Select</option>${deptOpts}</select>
          <span class="ferr" id="ferr-dept"></span></div>
      </div>
      <div class="form-section-title">📞 Contact Information</div>
      <div class="form-row-2">
        <div class="form-group"><label class="form-label">Phone Number *</label>
          <input type="tel" id="reg-phone" class="form-ctrl" placeholder="+92-300-1234567">
          <span class="ferr" id="ferr-phone"></span></div>
        <div class="form-group"><label class="form-label">Email Address</label>
          <input type="email" id="reg-email" class="form-ctrl" placeholder="patient@email.com">
          <span class="ferr" id="ferr-email"></span></div>
      </div>
      <div class="form-group"><label class="form-label">Home Address *</label>
        <input type="text" id="reg-address" class="form-ctrl" placeholder="Street, City">
        <span class="ferr" id="ferr-address"></span></div>
      <div class="form-section-title">🆘 Emergency Contact</div>
      <div class="form-row-2">
        <div class="form-group"><label class="form-label">Emergency Contact Name *</label>
          <input type="text" id="reg-emg-name" class="form-ctrl" placeholder="Contact person name">
          <span class="ferr" id="ferr-emg-name"></span></div>
        <div class="form-group"><label class="form-label">Emergency Phone *</label>
          <input type="tel" id="reg-emg-phone" class="form-ctrl" placeholder="+92-300-9876543">
          <span class="ferr" id="ferr-emg-phone"></span></div>
      </div>`;
  },

  collectRegistrationForm() {
    const v = id => (Utils.el(id)?.value || '').trim();
    return {
      name: v('reg-name'), dob: v('reg-dob'), gender: v('reg-gender'),
      bloodGroup: v('reg-blood'), dept: v('reg-dept'), phone: v('reg-phone'),
      email: v('reg-email'), address: v('reg-address'),
      emergencyName: v('reg-emg-name'), emergencyPhone: v('reg-emg-phone')
    };
  },

  validateRegistrationForm(data) {
    const errors = {};
    const setErr = (id, msg) => { errors[id] = msg; };
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRx = /^[\+\d\s\-\(\)]{7,20}$/;

    if (!data.name || data.name.length < 2) setErr('ferr-name', 'Full name is required (min 2 chars)');
    if (!data.dob) setErr('ferr-dob', 'Date of birth is required');
    else if (new Date(data.dob) >= new Date()) setErr('ferr-dob', 'Date of birth must be in the past');
    if (!data.gender) setErr('ferr-gender', 'Please select a gender');
    if (!data.bloodGroup) setErr('ferr-blood', 'Blood group is required');
    if (!data.dept) setErr('ferr-dept', 'Please select a department');
    if (!data.phone || !phoneRx.test(data.phone)) setErr('ferr-phone', 'Valid phone number required');
    if (data.email && !emailRx.test(data.email)) setErr('ferr-email', 'Invalid email format');
    if (!data.address || data.address.length < 5) setErr('ferr-address', 'Address is required');
    if (!data.emergencyName || data.emergencyName.length < 2) setErr('ferr-emg-name', 'Emergency contact name required');
    if (!data.emergencyPhone || !phoneRx.test(data.emergencyPhone)) setErr('ferr-emg-phone', 'Valid emergency phone required');

    // Apply errors to DOM
    Object.entries(errors).forEach(([id, msg]) => {
      const el = Utils.el(id);
      if (el) el.textContent = msg;
      // Also add error class to input above
      const inputId = id.replace('ferr-', 'reg-');
      const inp = Utils.el(inputId);
      if (inp) { inp.classList.add('error'); inp.addEventListener('input', () => { inp.classList.remove('error'); if(el) el.textContent=''; }, {once:true}); }
    });

    return Object.keys(errors).length === 0;
  },

  addHistoryEntry(patientId, entry) {
    const patient = this.getById(patientId);
    if (!patient) return false;
    if (!Array.isArray(patient.history)) patient.history = [];
    const e = { id: Utils.entryId(), ts: new Date().toISOString(), ...entry };
    patient.history.unshift(e);
    StorageManager.savePatient(patient);
    StorageManager.logActivity('Medical Entry Added', `${entry.diagnosis || 'Entry'} for ${patient.name}`, '📋');
    return e;
  },

  updatePatient(id, updates) {
    const patient = this.getById(id);
    if (!patient) return false;
    Object.assign(patient, updates);
    StorageManager.savePatient(patient);
    StorageManager.logActivity('Patient Updated', `${patient.name} (${id})`, '✏️');
    return true;
  },

  deletePatient(id) {
    const patient = this.getById(id);
    if (!patient) return false;
    StorageManager.deletePatient(id);
    // Delete related appointments
    StorageManager.getAppointments().filter(a => a.patientId === id)
      .forEach(a => StorageManager.deleteAppointment(a.id));
    StorageManager.logActivity('Patient Deleted', `${patient.name} (${id})`, '🗑️');
    return true;
  },

  getCritical() {
    const all = this.getAll();
    return all.filter(p => p.history?.some(h => h.severity === 'critical'));
  },

  getDeptStats() {
    const all = this.getAll();
    const stats = {};
    this.DEPARTMENTS.forEach(d => { stats[d] = 0; });
    all.forEach(p => { if (p.dept && stats.hasOwnProperty(p.dept)) stats[p.dept]++; });
    return stats;
  },

  // Check if doctor has appointment with patient
  doctorCanViewPatient(doctorId, patientId) {
    return StorageManager.getAppointments().some(
      a => a.doctorId === doctorId && a.patientId === patientId
    );
  }
};

/* ============================================================
   APPOINTMENT MANAGER
   ============================================================ */
const AppointmentManager = {
  TIME_SLOTS: ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
               '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
               '16:00', '16:30', '17:00', '17:30'],

  DOCTORS_BY_DEPT: {
    'OPD': ['Dr. James Wilson', 'Dr. Robert Chen', 'Dr. Maria Garcia'],
    'Emergency': ['Dr. Sarah Ahmed', 'Dr. Kevin Patel', 'Dr. Laura Smith'],
    'General Medicine': ['Dr. James Wilson', 'Dr. Emily Brown', 'Dr. Hassan Raza'],
    'Cardiology': ['Dr. Sarah Ahmed', 'Dr. Imran Qureshi', 'Dr. Angela Davis'],
    'Pediatrics': ['Dr. Ayesha Khan', 'Dr. Michael Lee', 'Dr. Priya Sharma'],
    'Orthopedics': ['Dr. James Wilson', 'Dr. Carlos Mendez', 'Dr. Nadia Akhtar']
  },

  getAll() { return StorageManager.getAppointments(); },
  getById(id) { return StorageManager.getAppointment(id); },

  getForDate(dateStr) {
    return this.getAll().filter(a => a.date && a.date.startsWith(dateStr));
  },

  getForDoctor(doctorId) {
    return this.getAll().filter(a => a.doctorId === doctorId);
  },

  getForPatient(patientId) {
    return this.getAll().filter(a => a.patientId === patientId);
  },

  getTodayAppointments() { return this.getForDate(Utils.today()); },

  getAvailableSlots(dateStr, dept) {
    const booked = this.getForDate(dateStr).map(a => a.date?.split('T')[1]?.substring(0, 5));
    return this.TIME_SLOTS.map(slot => ({ slot, taken: booked.includes(slot) }));
  },

  book(data) {
    const id = Utils.apptId();
    const appt = {
      id,
      patientId: data.patientId,
      patientName: data.patientName,
      doctorId: data.doctorId || '',
      doctorName: data.doctorName,
      dept: data.dept,
      date: data.date,
      status: 'Scheduled',
      notes: data.notes || '',
      bookedBy: data.bookedBy || 'system',
      bookedAt: new Date().toISOString()
    };
    StorageManager.saveAppointment(appt);
    StorageManager.logActivity('Appointment Booked',
      `${data.patientName} with ${data.doctorName} on ${Utils.formatDateTime(data.date)}`, '📅');
    return appt;
  },

  updateStatus(id, status) {
    const appt = this.getById(id);
    if (!appt) return false;
    appt.status = status;
    StorageManager.saveAppointment(appt);
    StorageManager.logActivity('Appointment ' + status, `${appt.patientName} — ${status}`, '📅');
    return true;
  },

  cancel(id) { return this.updateStatus(id, 'Cancelled'); },
  complete(id) { return this.updateStatus(id, 'Completed'); },

  delete(id) {
    StorageManager.deleteAppointment(id);
    return true;
  },

  reschedule(id, newDate, newDoctorName) {
    const appt = this.getById(id);
    if (!appt) return false;
    appt.date = newDate;
    if (newDoctorName) appt.doctorName = newDoctorName;
    appt.status = 'Scheduled';
    StorageManager.saveAppointment(appt);
    StorageManager.logActivity('Appointment Rescheduled', `${appt.patientName} → ${Utils.formatDateTime(newDate)}`, '🔄');
    return true;
  },

  getDatesWithAppointments(year, month) {
    const all = this.getAll();
    const map = {};
    all.forEach(a => {
      if (!a.date) return;
      const d = new Date(a.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        map[day] = (map[day] || 0) + 1;
      }
    });
    return map;
  }
};

/* ============================================================
   EHR MANAGER
   ============================================================ */
const EHRManager = {
  currentPatientId: null,

  setCurrentPatient(id) { this.currentPatientId = id; },
  getCurrentPatient() {
    return this.currentPatientId ? PatientManager.getById(this.currentPatientId) : null;
  },

  renderOverview(patient) {
    const age = Utils.calcAge(patient.dob);
    return `
      <div class="ehr-overview-grid">
        <div class="ehr-info-card">
          <div class="ehr-info-card-title">👤 Demographics</div>
          ${[
            ['Full Name', patient.name],
            ['Patient ID', `<span style="font-family:monospace;font-weight:700;color:var(--primary)">${patient.id}</span>`],
            ['Date of Birth', Utils.formatDate(patient.dob)],
            ['Age', `${age} years`],
            ['Gender', `${Utils.genderIcon(patient.gender)} ${patient.gender}`],
            ['Blood Group', `<span style="color:${Utils.bloodGroupColor(patient.bloodGroup)};font-weight:700">${patient.bloodGroup}</span>`],
            ['Department', `${Utils.deptIcon(patient.dept)} ${patient.dept}`],
            ['Registered', Utils.formatDate(patient.registeredAt)]
          ].map(([k,v]) => `<div class="ehr-field-row"><span class="ehr-field-key">${k}</span><span class="ehr-field-val">${v}</span></div>`).join('')}
        </div>
        <div class="ehr-info-card">
          <div class="ehr-info-card-title">📞 Contact Information</div>
          ${[
            ['Phone', patient.phone],
            ['Email', patient.email || 'Not provided'],
            ['Address', patient.address],
            ['Emergency Contact', patient.emergencyName],
            ['Emergency Phone', patient.emergencyPhone],
          ].map(([k,v]) => `<div class="ehr-field-row"><span class="ehr-field-key">${k}</span><span class="ehr-field-val">${Utils.escHtml(v)}</span></div>`).join('')}
        </div>
        <div class="ehr-info-card" style="grid-column:1/-1">
          <div class="ehr-info-card-title">📊 Health Summary</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:1rem">
            <div style="text-align:center;background:var(--bg);padding:1rem;border-radius:var(--radius-sm)">
              <div style="font-size:2rem">📋</div>
              <div style="font-size:1.5rem;font-weight:800;color:var(--primary)">${(patient.history||[]).length}</div>
              <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase">Records</div>
            </div>
            <div style="text-align:center;background:var(--bg);padding:1rem;border-radius:var(--radius-sm)">
              <div style="font-size:2rem">📅</div>
              <div style="font-size:1.5rem;font-weight:800;color:var(--primary)">${AppointmentManager.getForPatient(patient.id).length}</div>
              <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase">Appointments</div>
            </div>
            <div style="text-align:center;background:var(--bg);padding:1rem;border-radius:var(--radius-sm)">
              <div style="font-size:2rem">🚨</div>
              <div style="font-size:1.5rem;font-weight:800;color:var(--danger)">${(patient.history||[]).filter(h=>h.severity==='critical').length}</div>
              <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase">Critical</div>
            </div>
            <div style="text-align:center;background:var(--bg);padding:1rem;border-radius:var(--radius-sm)">
              <div style="font-size:2rem">✅</div>
              <div style="font-size:1.5rem;font-weight:800;color:var(--success)">${AppointmentManager.getForPatient(patient.id).filter(a=>a.status==='Completed').length}</div>
              <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase">Completed</div>
            </div>
          </div>
        </div>
      </div>`;
  },

  renderHistory(patient, canEdit = true) {
    const history = patient.history || [];
    const addBtnHtml = canEdit ? `
      <div class="ehr-history-toolbar">
        <span style="font-size:0.85rem;color:var(--text-secondary)">${history.length} record${history.length!==1?'s':''}</span>
        <button class="btn-primary btn-sm" onclick="UIController.showAddHistoryModal('${patient.id}')">+ Add Entry</button>
      </div>` : '';

    if (!history.length) {
      return addBtnHtml + `<div class="empty-state"><span>📄</span><p>No medical history recorded yet</p></div>`;
    }

    return addBtnHtml + history.map(e => {
      const sevCls = `sev-${e.severity || 'routine'}`;
      return `
        <div class="history-entry">
          <div class="history-entry-sev-bar ${sevCls}"></div>
          <div class="he-top">
            <div>
              <div class="he-diagnosis">${Utils.escHtml(e.diagnosis || 'No diagnosis')}</div>
            </div>
            <div class="he-meta">
              <span class="sev-badge sev-badge-${e.severity || 'routine'}">${e.severity || 'routine'}</span>
            </div>
          </div>
          <div class="he-body">
            ${e.symptoms ? `<div class="he-row"><span class="he-row-label">🔍 Symptoms:</span><span class="he-row-val">${Utils.escHtml(e.symptoms)}</span></div>` : ''}
            ${e.medications ? `<div class="he-row"><span class="he-row-label">💊 Medications:</span><span class="he-row-val">${Utils.escHtml(e.medications)}</span></div>` : ''}
            ${e.notes ? `<div class="he-row"><span class="he-row-label">📝 Notes:</span><span class="he-row-val">${Utils.escHtml(e.notes)}</span></div>` : ''}
          </div>
          <div class="he-footer">
            <span class="he-added-by">Added by: ${Utils.escHtml(e.addedByName || e.addedBy || 'Unknown')}</span>
            <span class="he-timestamp">🕐 ${Utils.formatDateTime(e.ts)}</span>
          </div>
        </div>`;
    }).join('');
  },

  renderAppointments(patient) {
    const appts = AppointmentManager.getForPatient(patient.id);
    if (!appts.length) {
      return `<div class="empty-state"><span>📅</span><p>No appointments on record</p></div>`;
    }
    return `<div style="display:flex;flex-direction:column;gap:0.5rem">` +
      appts.sort((a,b) => new Date(b.date) - new Date(a.date)).map(a => {
        const isPast = new Date(a.date) < new Date();
        return `
          <div class="appt-full-row">
            <div class="atr-date">${Utils.formatDate(a.date)}</div>
            <div class="appt-time">${a.date?.split('T')[1]?.substring(0,5) || ''}</div>
            <div class="appt-info" style="flex:1">
              <div class="appt-patient">${Utils.escHtml(a.doctorName)}</div>
              <div class="appt-doctor">${a.dept}</div>
            </div>
            <span class="appt-status-badge status-${a.status?.toLowerCase()?.replace(' ','-')}">${a.status}</span>
            <div class="atr-actions">
              ${a.status === 'Scheduled' && !isPast ? `
                <button class="btn-mini btn-mini-success" onclick="AppointmentManager.complete('${a.id}');UIController.renderEHRAppointments()">✓ Done</button>
                <button class="btn-mini btn-mini-danger" onclick="AppointmentManager.cancel('${a.id}');UIController.renderEHRAppointments()">✕ Cancel</button>
              ` : ''}
            </div>
          </div>`;
      }).join('') + '</div>';
  }
};

/* ============================================================
   DASHBOARD MODULE
   ============================================================ */
const Dashboard = {
  refresh() {
    if (!Auth.isDoctor()) return;
    this.renderStats();
    this.renderActivityFeed();
    this.renderTodaySchedule();
    this.renderCriticalCases();
    this.renderDeptOverview();
    this.updateGreeting();
  },

  updateGreeting() {
    const el = Utils.el('dash-greeting');
    if (!el) return;
    const h = new Date().getHours();
    const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    el.textContent = `${g}, ${Auth.getName().split(' ').slice(0,2).join(' ')}`;
  },

  renderStats() {
    const el = Utils.el('stats-grid');
    if (!el) return;
    const patients = PatientManager.getAll();
    const appts = AppointmentManager.getAll();
    const today = Utils.today();
    const todayAppts = appts.filter(a => a.date?.startsWith(today));
    const scheduled = todayAppts.filter(a => a.status === 'Scheduled');
    const completed = todayAppts.filter(a => a.status === 'Completed');
    const critical = PatientManager.getCritical();
    const depts = PatientManager.getDeptStats();
    const activeDepts = Object.values(depts).filter(c => c > 0).length;

    const cards = [
      { icon: '👥', value: patients.length, label: 'Total Patients', color: '#2563EB', trend: '↑ Active' },
      { icon: '📅', value: todayAppts.length, label: "Today's Appointments", color: '#059669', trend: `${scheduled.length} pending` },
      { icon: '✅', value: completed.length, label: 'Completed Today', color: '#0891B2', trend: `${appts.filter(a=>a.status==='Completed').length} total` },
      { icon: '🚨', value: critical.length, label: 'Critical Cases', color: '#DC2626', trend: critical.length > 0 ? '⚠ Needs attention' : '✓ Under control' },
      { icon: '🏥', value: activeDepts, label: 'Active Departments', color: '#7C3AED', trend: `of ${PatientManager.DEPARTMENTS.length} total` },
      { icon: '📋', value: appts.filter(a=>a.status==='Scheduled').length, label: 'Scheduled Upcoming', color: '#D97706', trend: 'Across all doctors' },
    ];

    el.innerHTML = cards.map(c => `
      <div class="stat-card" style="border-top:3px solid ${c.color}">
        <span class="stat-icon">${c.icon}</span>
        <div class="stat-value" style="color:${c.color}">${c.value}</div>
        <div class="stat-label">${c.label}</div>
        <div class="stat-trend trend-neutral">${c.trend}</div>
      </div>`).join('');
  },

  renderActivityFeed() {
    const el = Utils.el('activity-feed');
    if (!el) return;
    const log = StorageManager.getActivityLog().slice(0, 10);
    if (!log.length) { el.innerHTML = '<div class="no-data-msg">No activity yet</div>'; return; }
    el.innerHTML = log.map(l => `
      <div class="activity-item">
        <div class="act-icon-wrap">${l.icon || '📋'}</div>
        <div class="act-content">
          <div class="act-action">${Utils.escHtml(l.action)}</div>
          <div class="act-details">${Utils.escHtml(l.details)}</div>
          <div class="act-time">${Utils.timeAgo(l.ts)}</div>
        </div>
      </div>`).join('');
  },

  renderTodaySchedule() {
    const el = Utils.el('today-schedule');
    if (!el) return;
    const today = Utils.today();
    const appts = AppointmentManager.getForDate(today)
      .filter(a => a.status !== 'Cancelled')
      .sort((a,b) => a.date.localeCompare(b.date));

    if (!appts.length) { el.innerHTML = '<div class="no-data-msg">No appointments scheduled for today</div>'; return; }
    el.innerHTML = appts.map(a => `
      <div class="schedule-item">
        <div class="sch-time">${a.date?.split('T')[1]?.substring(0,5) || ''}</div>
        <div class="sch-info">
          <div class="sch-patient">${Utils.escHtml(a.patientName)}</div>
          <div class="sch-dept">👨‍⚕️ ${Utils.escHtml(a.doctorName)} · ${a.dept}</div>
        </div>
        <span class="appt-status-badge status-${a.status?.toLowerCase()}">${a.status}</span>
      </div>`).join('');
  },

  renderCriticalCases() {
    const el = Utils.el('critical-cases');
    const countEl = Utils.el('critical-count');
    if (!el) return;
    const critical = PatientManager.getCritical();
    if (countEl) countEl.textContent = critical.length;
    if (!critical.length) {
      el.innerHTML = '<div class="no-data-msg" style="color:var(--success)">✓ No critical cases at this time</div>';
      return;
    }
    el.innerHTML = critical.map(p => {
      const critEntry = p.history.find(h => h.severity === 'critical');
      return `
        <div class="critical-item" onclick="UIController.openPatientEHR('${p.id}')" style="cursor:pointer">
          <div class="crit-icon">🚨</div>
          <div class="crit-info">
            <div class="crit-patient">${Utils.escHtml(p.name)} <span style="font-size:0.75rem;opacity:0.7">(${p.id})</span></div>
            <div class="crit-detail">Dx: ${Utils.escHtml(critEntry?.diagnosis || 'Critical condition')} · Dept: ${p.dept}</div>
            <div class="crit-time">Recorded: ${Utils.timeAgo(critEntry?.ts)}</div>
          </div>
          <button class="btn-primary btn-sm" onclick="event.stopPropagation();UIController.openPatientEHR('${p.id}')">View EHR →</button>
        </div>`;
    }).join('');
  },

  renderDeptOverview() {
    const el = Utils.el('dept-overview');
    if (!el) return;
    const stats = PatientManager.getDeptStats();
    const max = Math.max(...Object.values(stats), 1);
    el.innerHTML = Object.entries(stats).map(([dept, count]) => {
      const pct = Math.round((count / max) * 100);
      return `
        <div class="dept-bar-item">
          <div class="dept-bar-label">${Utils.deptIcon(dept)} ${dept}</div>
          <div class="dept-bar-track">
            <div class="dept-bar-fill" style="width:${pct}%"></div>
          </div>
          <div class="dept-bar-count">${count}</div>
        </div>`;
    }).join('');
  }
};

/* ============================================================
   UI CONTROLLER — Screens, Navigation, Rendering
   ============================================================ */
const UIController = {
  activePage: null,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  selectedCalDate: null,
  patientDeptFilter: '',
  searchDebounced: null,

  /* ---- Init & Screen Management ---- */
  init() {
    this.showRoleScreen();
    this.bindRoleButtons();
    this.bindAuthForms();
    this.initClock();
    this.renderDemoCredentials();
  },

  showRoleScreen() {
    this.hideAllScreens();
    Utils.el('screen-role').classList.remove('hidden');
  },

  hideAllScreens() {
    ['screen-role','screen-doctor-auth','screen-patient-auth','app-shell'].forEach(id => {
      Utils.el(id)?.classList.add('hidden');
    });
  },

  showDoctorAuth() {
    this.hideAllScreens();
    Utils.el('screen-doctor-auth').classList.remove('hidden');
  },

  showPatientAuth() {
    this.hideAllScreens();
    const container = Utils.el('pt-auth-reg-form');
    if (container) container.innerHTML = PatientManager.buildRegistrationFormHTML();
    Utils.el('screen-patient-auth').classList.remove('hidden');
  },

  launchApp() {
    this.hideAllScreens();
    Utils.el('app-shell').classList.remove('hidden');
    this.updateSidebarUser();
    this.buildSidebarNav();
    this.bindSidebarNav();
    this.bindTopbar();

    if (Auth.isDoctor()) {
      this.navigateTo('dashboard');
    } else {
      this.navigateTo('my-health');
    }
  },

  /* ---- Bind Role Selection ---- */
  bindRoleButtons() {
    Utils.el('btn-role-doctor')?.addEventListener('click', () => this.showDoctorAuth());
    Utils.el('btn-role-patient')?.addEventListener('click', () => this.showPatientAuth());
    Utils.el('dr-back-btn')?.addEventListener('click', () => this.showRoleScreen());
    Utils.el('pt-back-btn')?.addEventListener('click', () => this.showRoleScreen());

    // Demo credentials toggle
    Utils.el('demo-toggle')?.addEventListener('click', () => {
      Utils.el('demo-creds')?.classList.toggle('hidden');
    });

    // Auth tab switching
    document.querySelectorAll('[data-auth-target]').forEach(btn => {
      btn.addEventListener('click', () => {
        const panelId = btn.getAttribute('data-auth-target');
        const bar = btn.closest('.auth-tab-bar');
        bar?.querySelectorAll('.auth-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const card = btn.closest('.auth-card');
        card?.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
        Utils.el(panelId)?.classList.add('active');
      });
    });
  },

  /* ---- Bind Auth Forms ---- */
  bindAuthForms() {
    // Doctor Login
    Utils.el('btn-dr-login')?.addEventListener('click', () => {
      const id = Utils.el('inp-dr-login-id').value.trim();
      const errEl = Utils.el('ferr-dr-login');
      if (!id) { errEl.textContent = 'Please enter your Doctor ID'; return; }
      const res = Auth.loginDoctor(id);
      if (!res.ok) { errEl.textContent = res.msg; return; }
      this.launchApp();
    });

    // Doctor Register
    Utils.el('btn-dr-register')?.addEventListener('click', () => {
      const v = id => (Utils.el(id)?.value || '').trim();
      const data = {
        name: v('dr-reg-name'), degree: v('dr-reg-degree'),
        services: v('dr-reg-services'), experience: parseInt(v('dr-reg-exp')) || 0,
        dept: v('dr-reg-dept')
      };
      let valid = true;
      const check = (id, errId, msg) => { if (!data[id.replace('dr-reg-','')]) { Utils.el(errId).textContent = msg; valid = false; } else { Utils.el(errId).textContent=''; } };
      if (!data.name) { Utils.el('ferr-dr-name').textContent='Name is required'; valid=false; }
      if (!data.degree) { Utils.el('ferr-dr-degree').textContent='Degree is required'; valid=false; }
      if (!data.services) { Utils.el('ferr-dr-services').textContent='Please select specialization'; valid=false; }
      if (!data.experience && data.experience !== 0) { Utils.el('ferr-dr-exp').textContent='Experience required'; valid=false; }
      if (!data.dept) { Utils.el('ferr-dr-dept').textContent='Please select department'; valid=false; }
      if (!valid) return;
      const res = Auth.registerDoctor(data);
      if (res.ok) {
        this.showToast(`Welcome, ${res.doctor.name}! Your Doctor ID: ${res.doctor.id}`, 'success');
        setTimeout(() => this.launchApp(), 800);
      }
    });

    // Patient Login
    Utils.el('btn-pt-login')?.addEventListener('click', () => {
      const id = Utils.el('inp-pt-login-id').value.trim();
      const errEl = Utils.el('ferr-pt-login');
      if (!id) { errEl.textContent = 'Please enter your Patient ID'; return; }
      const res = Auth.loginPatient(id);
      if (!res.ok) { errEl.textContent = res.msg; return; }
      this.launchApp();
    });

    // Patient Register
    Utils.el('btn-pt-register')?.addEventListener('click', () => {
      const data = PatientManager.collectRegistrationForm();
      if (!PatientManager.validateRegistrationForm(data)) return;
      const res = Auth.registerPatient(data);
      if (res.ok) {
        this.showPatientIDModal(res.patient);
      }
    });
  },

  showPatientIDModal(patient) {
    const html = `
      <span class="modal-icon">🎉</span>
      <h2 class="modal-title">Registration Successful!</h2>
      <p class="modal-subtitle">Welcome to PIMS, <strong>${Utils.escHtml(patient.name)}</strong>. Your unique Patient ID has been generated.</p>
      <div class="patient-id-reveal">
        <div class="pid-label">Your Patient ID</div>
        <div class="pid-value">${patient.id}</div>
        <div class="pid-save-note">⚠ Please save this ID — you'll need it to log in</div>
      </div>
      <p style="text-align:center;font-size:0.82rem;color:var(--text-secondary);margin-top:0.75rem">
        Department: <strong>${patient.dept}</strong> &nbsp;|&nbsp; Blood Group: <strong>${patient.bloodGroup}</strong>
      </p>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="Utils.copyToClipboard('${patient.id}');UIController.showToast('Patient ID copied!','info')">📋 Copy ID</button>
        <button class="btn-primary" onclick="UIController.closeModal();UIController.launchApp()">Enter Patient Portal →</button>
      </div>`;
    this.openModal(html);
  },

  renderDemoCredentials() {
    const demoBox = Utils.el('demo-creds');
    if (!demoBox) return;
    const doctors = StorageManager.getDoctors().slice(0,3);
    const patients = StorageManager.getPatients().slice(0,3);
    let html = '';
    if (doctors.length) {
      html += `<div class="demo-creds-section"><h5>👨‍⚕️ Doctor IDs</h5>`;
      doctors.forEach(d => {
        html += `<div class="demo-cred-row"><span>${d.name}</span><span class="demo-cred-id">${d.id}</span></div>`;
      });
      html += '</div>';
    }
    if (patients.length) {
      html += `<div class="demo-creds-section"><h5>🧑‍🦽 Patient IDs</h5>`;
      patients.forEach(p => {
        html += `<div class="demo-cred-row"><span>${p.name}</span><span class="demo-cred-id">${p.id}</span></div>`;
      });
      html += '</div>';
    }

    // Doctor auth screen demo hint
    const drHint = Utils.el('dr-demo-hint');
    if (drHint && doctors.length) {
      drHint.innerHTML = `<b>Demo:</b> Try ID <code>${doctors[0].id}</code>`;
    }
    const ptHint = Utils.el('pt-demo-hint');
    if (ptHint && patients.length) {
      ptHint.innerHTML = `<b>Demo:</b> Try ID <code>${patients[0].id}</code>`;
    }
    demoBox.innerHTML = html;
  },

  /* ---- Sidebar ---- */
  updateSidebarUser() {
    const name = Auth.getName();
    const id = Auth.getId();
    const role = Auth.getRole();
    Utils.el('su-name').textContent = name;
    Utils.el('su-id').textContent = id;
    Utils.el('su-role-badge').textContent = role === 'doctor' ? '👨‍⚕️ Doctor' : '🧑‍🦽 Patient';
    Utils.el('su-avatar').textContent = role === 'doctor' ? '👨‍⚕️' : '🧑‍🦽';
    Utils.el('tuc-name').textContent = name.split(' ').slice(0,2).join(' ');
    Utils.el('tuc-avatar').textContent = role === 'doctor' ? '👨‍⚕️' : '🧑‍🦽';
  },

  buildSidebarNav() {
    const nav = Utils.el('sidebar-nav');
    if (!nav) return;
    const isDoc = Auth.isDoctor();
    const todayApptCount = AppointmentManager.getTodayAppointments().filter(a=>a.status==='Scheduled').length;

    const docItems = [
      { id: 'dashboard', icon: '📊', label: 'Dashboard' },
      { id: 'patients', icon: '👥', label: 'Patients', badge: PatientManager.getAll().length },
      { id: 'appointments', icon: '📅', label: 'Appointments', badge: todayApptCount || 0 },
      { id: 'profile', icon: '👤', label: 'My Profile' },
    ];

    const ptItems = [
      { id: 'my-health', icon: '💊', label: 'My Health' },
      { id: 'appointments', icon: '📅', label: 'Appointments' },
      { id: 'profile', icon: '👤', label: 'My Profile' },
    ];

    const items = isDoc ? docItems : ptItems;
    nav.innerHTML = items.map(item => `
      <button class="nav-item" data-page="${item.id}" onclick="UIController.navigateTo('${item.id}')">
        <span class="nav-item-icon">${item.icon}</span>
        <span class="nav-item-label">${item.label}</span>
        ${item.badge ? `<span class="nav-item-badge">${item.badge}</span>` : ''}
      </button>`).join('');
  },

  bindSidebarNav() {
    Utils.el('btn-logout')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to logout?')) {
        Auth.logout();
        location.reload();
      }
    });
  },

  bindTopbar() {
    Utils.el('btn-hamburger')?.addEventListener('click', () => this.toggleSidebar());
    Utils.el('sidebar-overlay')?.addEventListener('click', () => this.closeSidebar());
    Utils.el('btn-sidebar-close')?.addEventListener('click', () => this.closeSidebar());
  },

  toggleSidebar() {
    const sidebar = Utils.el('sidebar');
    const overlay = Utils.el('sidebar-overlay');
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('hidden');
  },

  closeSidebar() {
    Utils.el('sidebar')?.classList.remove('open');
    Utils.el('sidebar-overlay')?.classList.add('hidden');
  },

  /* ---- Navigation ---- */
  navigateTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const target = Utils.el(`page-${pageId}`);
    if (target) {
      target.classList.remove('hidden');
      const title = target.getAttribute('data-title') || pageId;
      Utils.el('topbar-page-title').textContent = title;
    }

    document.querySelectorAll(`.nav-item[data-page="${pageId}"]`)
      .forEach(n => n.classList.add('active'));

    this.activePage = pageId;
    this.closeSidebar();
    this.renderPage(pageId);
  },

  renderPage(pageId) {
    switch (pageId) {
      case 'dashboard': Dashboard.refresh(); break;
      case 'patients': this.renderPatientsList(); break;
      case 'appointments': this.renderAppointmentsPage(); break;
      case 'my-health': this.renderMyHealth(); break;
      case 'profile': this.renderProfile(); break;
    }
  },

  /* ---- Patients List Page ---- */
  renderPatientsList() {
    this.renderDeptFilterBar();
    this.renderPatientsGrid(PatientManager.getAll());
    this.bindPatientSearch();

    // New patient button
    Utils.el('btn-new-patient')?.addEventListener('click', () => {
      this.navigateTo('register');
    }, { once: true });
    this.bindRegistrationPage();
  },

  renderDeptFilterBar() {
    const bar = Utils.el('dept-filter-bar');
    if (!bar) return;
    const depts = ['All', ...PatientManager.DEPARTMENTS];
    bar.innerHTML = depts.map(d => `
      <button class="dept-filter-btn${(d==='All'&&!this.patientDeptFilter||d===this.patientDeptFilter)?'  active':''}"
        onclick="UIController.filterPatientsByDept('${d}')">${Utils.deptIcon(d!='All'?d:'')} ${d}</button>`).join('');
  },

  filterPatientsByDept(dept) {
    this.patientDeptFilter = dept === 'All' ? '' : dept;
    this.renderDeptFilterBar();
    const filtered = this.patientDeptFilter
      ? PatientManager.filterByDept(this.patientDeptFilter)
      : PatientManager.getAll();
    this.renderPatientsGrid(filtered);
  },

  renderPatientsGrid(patients) {
    const grid = Utils.el('patients-grid');
    const summary = Utils.el('pts-summary');
    if (!grid) return;
    if (summary) summary.textContent = `Showing ${patients.length} patient${patients.length!==1?'s':''}`;
    if (!patients.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><span>👥</span><p>No patients found</p></div>';
      return;
    }
    grid.innerHTML = patients.map(p => {
      const age = Utils.calcAge(p.dob);
      const critCount = (p.history||[]).filter(h=>h.severity==='critical').length;
      return `
        <div class="patient-card" onclick="UIController.openPatientEHR('${p.id}')">
          ${critCount > 0 ? `<div style="position:absolute;top:8px;right:8px;background:var(--danger);color:white;font-size:0.65rem;font-weight:700;padding:0.1rem 0.4rem;border-radius:var(--radius-full)">🚨 CRITICAL</div>` : ''}
          <div class="pc-top">
            <div class="pc-avatar">${p.gender === 'Female' ? '👩' : '👨'}</div>
            <div class="pc-info">
              <div class="pc-name">${Utils.escHtml(p.name)}</div>
              <div class="pc-id">${p.id}</div>
            </div>
          </div>
          <div class="pc-meta">
            <span class="pc-chip pc-dept">${Utils.deptIcon(p.dept)} ${p.dept}</span>
            <span class="pc-chip pc-blood">🩸 ${p.bloodGroup}</span>
            <span class="pc-chip">${Utils.genderIcon(p.gender)} ${p.gender}</span>
            <span class="pc-chip">📆 ${age} yrs</span>
          </div>
          <div class="pc-footer">
            <span class="pc-reg-date">Reg: ${Utils.formatDate(p.registeredAt)}</span>
            <span class="pc-view-btn">View EHR →</span>
          </div>
        </div>`;
    }).join('');
  },

  bindPatientSearch() {
    const inp = Utils.el('pts-search');
    if (!inp || inp._bound) return;
    inp._bound = true;
    this.searchDebounced = Utils.debounce(q => {
      const results = q ? PatientManager.search(q) : (this.patientDeptFilter ? PatientManager.filterByDept(this.patientDeptFilter) : PatientManager.getAll());
      this.renderPatientsGrid(results);
    }, 250);
    inp.addEventListener('input', e => this.searchDebounced(e.target.value));
  },

  /* ---- EHR Page ---- */
  openPatientEHR(patientId) {
    const patient = PatientManager.getById(patientId);
    if (!patient) { this.showToast('Patient not found', 'error'); return; }

    EHRManager.setCurrentPatient(patientId);
    this.navigateTo('records');

    Utils.el('ehr-pt-name').textContent = patient.name;
    Utils.el('ehr-pt-id').textContent = patient.id;
    Utils.el('ehr-pt-dept').textContent = `${Utils.deptIcon(patient.dept)} ${patient.dept}`;
    Utils.el('topbar-page-title').textContent = `EHR — ${patient.name}`;

    this.renderEHROverview();
    this.renderEHRHistory();
    this.renderEHRAppointments();
    this.bindEHRTabs();
    this.bindEHRActions(patient);
  },

  bindEHRTabs() {
    document.querySelectorAll('.ehr-tab').forEach(tab => {
      tab.onclick = () => {
        document.querySelectorAll('.ehr-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.ehr-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        Utils.el(tab.getAttribute('data-ehr-panel'))?.classList.add('active');
      };
    });
    // Activate first tab
    document.querySelector('.ehr-tab')?.click();
  },

  renderEHROverview() {
    const patient = EHRManager.getCurrentPatient();
    if (!patient) return;
    const panel = Utils.el('ehr-overview');
    if (panel) panel.innerHTML = EHRManager.renderOverview(patient);
  },

  renderEHRHistory() {
    const patient = EHRManager.getCurrentPatient();
    if (!patient) return;
    const panel = Utils.el('ehr-history');
    if (panel) panel.innerHTML = EHRManager.renderHistory(patient, Auth.isDoctor());
  },

  renderEHRAppointments() {
    const patient = EHRManager.getCurrentPatient();
    if (!patient) return;
    const panel = Utils.el('ehr-appointments');
    if (panel) panel.innerHTML = EHRManager.renderAppointments(patient);
  },

  bindEHRActions(patient) {
    // Edit patient
    const editBtn = Utils.el('btn-edit-patient');
    if (editBtn) {
      editBtn.onclick = () => this.showEditPatientModal(patient.id);
    }

    // Delete patient
    const delBtn = Utils.el('btn-delete-patient');
    if (delBtn) {
      delBtn.onclick = () => {
        const html = `
          <span class="modal-icon">⚠️</span>
          <h2 class="modal-title">Delete Patient?</h2>
          <p class="modal-subtitle">Are you sure you want to permanently delete <strong>${Utils.escHtml(patient.name)}</strong> (${patient.id}) and all their records? This cannot be undone.</p>
          <div class="modal-actions">
            <button class="btn-secondary" onclick="UIController.closeModal()">Cancel</button>
            <button class="btn-danger-outline" onclick="UIController.confirmDeletePatient('${patient.id}')">🗑️ Delete Permanently</button>
          </div>`;
        this.openModal(html);
      };
    }

    // Back button
    Utils.el('btn-ehr-back').onclick = () => this.navigateTo('patients');
  },

  confirmDeletePatient(id) {
    PatientManager.deletePatient(id);
    this.closeModal();
    this.showToast('Patient deleted', 'success');
    this.navigateTo('patients');
  },

  showEditPatientModal(patientId) {
    const p = PatientManager.getById(patientId);
    if (!p) return;
    const deptOpts = PatientManager.DEPARTMENTS.map(d => `<option${d===p.dept?' selected':''}>${d}</option>`).join('');
    const bgOpts = PatientManager.BLOOD_GROUPS.map(b => `<option${b===p.bloodGroup?' selected':''}>${b}</option>`).join('');
    const gOpts = PatientManager.GENDERS.map(g => `<option${g===p.gender?' selected':''}>${g}</option>`).join('');

    const html = `
      <h2 class="modal-title" style="text-align:left;margin-bottom:1.25rem">✏️ Edit Patient: ${Utils.escHtml(p.name)}</h2>
      <div class="edit-fields-grid">
        <div class="form-group"><label class="form-label">Full Name</label>
          <input type="text" id="edit-name" class="form-ctrl" value="${Utils.escHtml(p.name)}"></div>
        <div class="form-group"><label class="form-label">Date of Birth</label>
          <input type="date" id="edit-dob" class="form-ctrl" value="${p.dob || ''}"></div>
        <div class="form-group"><label class="form-label">Gender</label>
          <select id="edit-gender" class="form-ctrl">${gOpts}</select></div>
        <div class="form-group"><label class="form-label">Blood Group</label>
          <select id="edit-blood" class="form-ctrl">${bgOpts}</select></div>
        <div class="form-group"><label class="form-label">Department</label>
          <select id="edit-dept" class="form-ctrl">${deptOpts}</select></div>
        <div class="form-group"><label class="form-label">Phone</label>
          <input type="tel" id="edit-phone" class="form-ctrl" value="${Utils.escHtml(p.phone||'')}"></div>
        <div class="form-group" style="grid-column:1/-1"><label class="form-label">Email</label>
          <input type="email" id="edit-email" class="form-ctrl" value="${Utils.escHtml(p.email||'')}"></div>
        <div class="form-group" style="grid-column:1/-1"><label class="form-label">Address</label>
          <input type="text" id="edit-address" class="form-ctrl" value="${Utils.escHtml(p.address||'')}"></div>
        <div class="form-group"><label class="form-label">Emergency Contact</label>
          <input type="text" id="edit-emg-name" class="form-ctrl" value="${Utils.escHtml(p.emergencyName||'')}"></div>
        <div class="form-group"><label class="form-label">Emergency Phone</label>
          <input type="tel" id="edit-emg-phone" class="form-ctrl" value="${Utils.escHtml(p.emergencyPhone||'')}"></div>
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="UIController.closeModal()">Cancel</button>
        <button class="btn-primary" onclick="UIController.saveEditedPatient('${patientId}')">💾 Save Changes</button>
      </div>`;
    this.openModal(html, true);
  },

  saveEditedPatient(id) {
    const v = eid => (Utils.el(eid)?.value || '').trim();
    const updates = {
      name: v('edit-name'), dob: v('edit-dob'), gender: v('edit-gender'),
      bloodGroup: v('edit-blood'), dept: v('edit-dept'), phone: v('edit-phone'),
      email: v('edit-email'), address: v('edit-address'),
      emergencyName: v('edit-emg-name'), emergencyPhone: v('edit-emg-phone')
    };
    PatientManager.updatePatient(id, updates);
    this.closeModal();
    this.showToast('Patient details saved ✓', 'success');
    this.showSavedBadge();
    // Re-render EHR if viewing
    if (EHRManager.currentPatientId === id) {
      const p = PatientManager.getById(id);
      Utils.el('ehr-pt-name').textContent = p.name;
      Utils.el('ehr-pt-dept').textContent = `${Utils.deptIcon(p.dept)} ${p.dept}`;
      this.renderEHROverview();
    }
  },

  showAddHistoryModal(patientId) {
    const sevOpts = PatientManager.SEVERITY_LEVELS.map(s =>
      `<option value="${s.val}">${s.label}</option>`).join('');
    const isDoctor = Auth.isDoctor();
    const addedByName = Auth.getName();
    const addedBy = Auth.getId();

    const html = `
      <h2 class="modal-title" style="text-align:left;margin-bottom:1.25rem">📋 Add Medical Record</h2>
      <div class="form-group"><label class="form-label">Diagnosis *</label>
        <input type="text" id="hi-diagnosis" class="form-ctrl" placeholder="Primary diagnosis or condition">
        <span class="ferr" id="ferr-hi-diag"></span></div>
      <div class="form-group"><label class="form-label">Symptoms</label>
        <textarea id="hi-symptoms" class="form-ctrl" placeholder="Describe symptoms..."></textarea></div>
      <div class="form-group"><label class="form-label">Medications / Treatment</label>
        <textarea id="hi-medications" class="form-ctrl" placeholder="Prescribed medications, dosage..."></textarea></div>
      <div class="form-group"><label class="form-label">Clinical Notes</label>
        <textarea id="hi-notes" class="form-ctrl" placeholder="Additional notes, observations..."></textarea></div>
      <div class="form-group"><label class="form-label">Severity Level</label>
        <select id="hi-severity" class="form-ctrl">${sevOpts}</select></div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="UIController.closeModal()">Cancel</button>
        <button class="btn-primary" onclick="UIController.submitHistoryEntry('${patientId}','${addedBy}','${Utils.escHtml(addedByName)}')">✓ Add Record</button>
      </div>`;
    this.openModal(html);
  },

  submitHistoryEntry(patientId, addedBy, addedByName) {
    const v = id => (Utils.el(id)?.value || '').trim();
    const diagnosis = v('hi-diagnosis');
    if (!diagnosis) { Utils.el('ferr-hi-diag').textContent = 'Diagnosis is required'; return; }
    const entry = {
      diagnosis, symptoms: v('hi-symptoms'), medications: v('hi-medications'),
      notes: v('hi-notes'), severity: v('hi-severity') || 'routine',
      addedBy, addedByName
    };
    PatientManager.addHistoryEntry(patientId, entry);
    this.closeModal();
    this.showToast('Medical record added ✓', 'success');
    this.showSavedBadge();
    if (EHRManager.currentPatientId === patientId) this.renderEHRHistory();
  },

  /* ---- Registration Page ---- */
  bindRegistrationPage() {
    const container = Utils.el('reg-form-container');
    if (container && !container.innerHTML) {
      container.innerHTML = PatientManager.buildRegistrationFormHTML();
    }
    Utils.el('btn-submit-reg')?.addEventListener('click', () => {
      const data = PatientManager.collectRegistrationForm();
      if (!PatientManager.validateRegistrationForm(data)) return;
      const res = Auth.isDoctor()
        ? { ok: true, patient: (() => {
            const id = Utils.patientId();
            const patient = { id, ...data, history: [], registeredAt: new Date().toISOString() };
            StorageManager.savePatient(patient);
            StorageManager.logActivity('Patient Registered', `${data.name} (${id})`, '👤');
            this.buildSidebarNav(); // Update badge
            return patient;
          })() }
        : Auth.registerPatient(data);
      if (res.ok) {
        this.showPatientIDModal(res.patient);
        container.innerHTML = PatientManager.buildRegistrationFormHTML();
      }
    }, { once: true });
    Utils.el('btn-reg-back')?.addEventListener('click', () => {
      Auth.isDoctor() ? this.navigateTo('patients') : this.navigateTo('my-health');
    });
  },

  /* ---- Appointments Page ---- */
  renderAppointmentsPage() {
    this.renderCalendar();
    this.bindCalendarNav();
    this.renderAllAppointments();
    this.bindBookAppointmentBtn();
    this.bindApptFilters();
  },

  renderCalendar() {
    const grid = Utils.el('cal-grid');
    const title = Utils.el('cal-month-title');
    if (!grid) return;

    const y = this.calYear, m = this.calMonth;
    const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    title.textContent = `${monthNames[m]} ${y}`;

    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m+1, 0).getDate();
    const today = new Date();
    const todayStr = Utils.today();
    const apptMap = AppointmentManager.getDatesWithAppointments(y, m);

    let html = '';
    for (let i = 0; i < firstDay; i++) html += '<div class="cal-day cal-day-empty"></div>';

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const isToday = dateStr === todayStr;
      const isSelected = dateStr === this.selectedCalDate;
      const count = apptMap[day] || 0;
      let cls = 'cal-day';
      if (isToday && isSelected) cls += ' cal-day-today cal-day-selected';
      else if (isSelected) cls += ' cal-day-selected';
      else if (isToday) cls += ' cal-day-today';
      if (count > 0) cls += ' cal-day-has-appt';

      let dots = '';
      if (count > 0) {
        const dotColor = count >= 4 ? 'cal-dot-orange' : 'cal-dot-blue';
        dots = `<div class="cal-dots">${'<span class="cal-dot ' + dotColor + '"></span>'.repeat(Math.min(count, 3))}</div>`;
      }

      html += `<div class="${cls}" data-date="${dateStr}" onclick="UIController.selectCalDate('${dateStr}')">`
            + `<div class="cal-day-num">${day}</div>${dots}</div>`;
    }
    grid.innerHTML = html;
  },

  selectCalDate(dateStr) {
    this.selectedCalDate = dateStr;
    this.renderCalendar();
    this.renderDayPanel(dateStr);
  },

  renderDayPanel(dateStr) {
    const placeholder = Utils.el('day-placeholder');
    const content = Utils.el('day-content');
    if (!placeholder || !content) return;

    placeholder.classList.add('hidden');
    content.classList.remove('hidden');

    const d = new Date(dateStr + 'T12:00:00');
    const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    Utils.el('day-panel-date').textContent = d.toLocaleDateString('en-US', opts);

    // Appointments for this day
    const appts = AppointmentManager.getForDate(dateStr)
      .filter(a => a.status !== 'Cancelled')
      .sort((a,b) => a.date.localeCompare(b.date));

    const apptContainer = Utils.el('day-appointments');
    if (!appts.length) {
      apptContainer.innerHTML = '<div class="no-data-msg">No appointments scheduled</div>';
    } else {
      apptContainer.innerHTML = appts.map(a => `
        <div class="appt-item">
          <div class="appt-time">${a.date?.split('T')[1]?.substring(0,5)}</div>
          <div class="appt-info">
            <div class="appt-patient">${Utils.escHtml(a.patientName)}</div>
            <div class="appt-doctor">${Utils.escHtml(a.doctorName)} · ${a.dept}</div>
          </div>
          <span class="appt-status-badge status-${a.status?.toLowerCase()}">${a.status}</span>
        </div>`).join('');
    }

    // Available slots
    const slotsContainer = Utils.el('available-slots');
    const slots = AppointmentManager.getAvailableSlots(dateStr);
    slotsContainer.innerHTML = slots.map(s =>
      `<button class="slot-btn${s.taken?' slot-btn-taken':''}"
        onclick="${s.taken?'':(`UIController.quickBookFromSlot('${dateStr}','${s.slot}')`)}"
        ${s.taken?'disabled':''}>${s.slot}</button>`
    ).join('');
  },

  bindCalendarNav() {
    Utils.el('btn-cal-prev')?.addEventListener('click', () => {
      this.calMonth--;
      if (this.calMonth < 0) { this.calMonth = 11; this.calYear--; }
      this.renderCalendar();
    });
    Utils.el('btn-cal-next')?.addEventListener('click', () => {
      this.calMonth++;
      if (this.calMonth > 11) { this.calMonth = 0; this.calYear++; }
      this.renderCalendar();
    });
  },

  renderAllAppointments(filterStatus = '') {
    const container = Utils.el('all-appts-list');
    if (!container) return;
    let appts = AppointmentManager.getAll();

    // If patient role, only show their own
    if (Auth.isPatient()) appts = appts.filter(a => a.patientId === Auth.getId());
    // If doctor role, show their appointments
    if (Auth.isDoctor()) {
      const drId = Auth.getId();
      appts = appts.filter(a => a.doctorId === drId || a.doctorName === Auth.getName());
    }

    if (filterStatus) appts = appts.filter(a => a.status === filterStatus);
    appts.sort((a,b) => new Date(b.date) - new Date(a.date));

    if (!appts.length) {
      container.innerHTML = '<div class="empty-state"><span>📅</span><p>No appointments found</p></div>';
      return;
    }

    container.innerHTML = appts.map(a => {
      const isPast = new Date(a.date) < new Date();
      return `
        <div class="appt-full-row">
          <div class="atr-date">${Utils.formatDate(a.date)}</div>
          <div class="appt-time">${a.date?.split('T')[1]?.substring(0,5) || ''}</div>
          <div class="appt-info" style="flex:1;min-width:0">
            <div class="appt-patient">${Utils.escHtml(a.patientName)}</div>
            <div class="appt-doctor">👨‍⚕️ ${Utils.escHtml(a.doctorName)} · ${a.dept}</div>
          </div>
          <span class="appt-status-badge status-${a.status?.toLowerCase()?.replace(' ','-')}">${a.status}</span>
          <div class="atr-actions">
            ${a.status === 'Scheduled' ? `
              ${!isPast && Auth.isDoctor() ? `<button class="btn-mini btn-mini-success" onclick="AppointmentManager.complete('${a.id}');UIController.renderAllAppointments(UIController.currentApptFilter||'');UIController.renderCalendar()">✓ Done</button>` : ''}
              <button class="btn-mini btn-mini-danger" onclick="AppointmentManager.cancel('${a.id}');UIController.renderAllAppointments(UIController.currentApptFilter||'');UIController.renderCalendar()">✕ Cancel</button>
              <button class="btn-mini" onclick="UIController.showRescheduleModal('${a.id}')">🔄 Reschedule</button>
            ` : ''}
          </div>
        </div>`;
    }).join('');
  },

  currentApptFilter: '',

  bindApptFilters() {
    const sel = Utils.el('appt-status-filter');
    if (sel && !sel._bound) {
      sel._bound = true;
      sel.addEventListener('change', e => {
        this.currentApptFilter = e.target.value;
        this.renderAllAppointments(e.target.value);
      });
    }
  },

  bindBookAppointmentBtn() {
    Utils.el('btn-book-appt')?.addEventListener('click', () => {
      this.showBookAppointmentModal();
    }, { once: true });
  },

  quickBookFromSlot(dateStr, time) {
    this.showBookAppointmentModal(dateStr, time);
  },

  showBookAppointmentModal(prefDate = '', prefTime = '') {
    const isDoc = Auth.isDoctor();
    const deptOpts = PatientManager.DEPARTMENTS.map(d => `<option>${d}</option>`).join('');
    const todayStr = Utils.today();

    const html = `
      <h2 class="modal-title" style="text-align:left;margin-bottom:1.25rem">📅 Book Appointment</h2>
      ${!isDoc ? '' : `
        <div class="form-group"><label class="form-label">Patient *</label>
          <div style="position:relative">
            <input type="text" id="appt-pt-search" class="form-ctrl" placeholder="Search by name or Patient ID..." autocomplete="off">
            <div id="appt-pt-results" style="position:absolute;top:100%;left:0;right:0;background:var(--card);border:1px solid var(--border);border-radius:var(--radius-sm);z-index:10;max-height:150px;overflow-y:auto;display:none"></div>
          </div>
          <input type="hidden" id="appt-pt-id">
          <input type="hidden" id="appt-pt-name">
          <span class="ferr" id="ferr-appt-pt"></span>
        </div>`}
      <div class="form-row-2">
        <div class="form-group"><label class="form-label">Date *</label>
          <input type="date" id="appt-date" class="form-ctrl" min="${todayStr}" value="${prefDate}">
          <span class="ferr" id="ferr-appt-date"></span></div>
        <div class="form-group"><label class="form-label">Time *</label>
          <select id="appt-time" class="form-ctrl">
            ${AppointmentManager.TIME_SLOTS.map(t => `<option${t===prefTime?' selected':''}>${t}</option>`).join('')}
          </select></div>
      </div>
      <div class="form-group"><label class="form-label">Department *</label>
        <select id="appt-dept" class="form-ctrl" onchange="UIController.updateDoctorList()">
          <option value="">Select department</option>${deptOpts}
        </select>
        <span class="ferr" id="ferr-appt-dept"></span></div>
      <div class="form-group"><label class="form-label">Doctor *</label>
        <select id="appt-doctor" class="form-ctrl">
          <option value="">Select department first</option>
        </select>
        <span class="ferr" id="ferr-appt-doc"></span></div>
      <div class="form-group"><label class="form-label">Notes (Optional)</label>
        <textarea id="appt-notes" class="form-ctrl" placeholder="Chief complaint, special instructions..."></textarea></div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="UIController.closeModal()">Cancel</button>
        <button class="btn-primary" onclick="UIController.submitBookAppointment()">📅 Confirm Booking</button>
      </div>`;
    this.openModal(html, true);

    // Bind patient search for doctors
    if (isDoc) {
      const pSearch = Utils.el('appt-pt-search');
      const pResults = Utils.el('appt-pt-results');
      if (pSearch) {
        const srch = Utils.debounce(q => {
          if (!q.trim()) { pResults.style.display='none'; return; }
          const found = PatientManager.search(q).slice(0,6);
          pResults.style.display = found.length ? 'block' : 'none';
          pResults.innerHTML = found.map(p => `
            <div style="padding:0.5rem 0.75rem;cursor:pointer;font-size:0.82rem;border-bottom:1px solid var(--border)"
              onmousedown="event.preventDefault();UIController.selectApptPatient('${p.id}','${Utils.escHtml(p.name)}')">
              <b>${Utils.escHtml(p.name)}</b> <span style="color:var(--text-muted)">${p.id} · ${p.dept}</span>
            </div>`).join('');
        }, 200);
        pSearch.addEventListener('input', e => srch(e.target.value));
        pSearch.addEventListener('blur', () => setTimeout(() => pResults.style.display = 'none', 200));
      }
    }
  },

  selectApptPatient(id, name) {
    Utils.el('appt-pt-id').value = id;
    Utils.el('appt-pt-name').value = name;
    Utils.el('appt-pt-search').value = `${name} (${id})`;
    Utils.el('appt-pt-results').style.display = 'none';
  },

  updateDoctorList() {
    const dept = Utils.el('appt-dept')?.value;
    const drSel = Utils.el('appt-doctor');
    if (!drSel) return;
    const docs = AppointmentManager.DOCTORS_BY_DEPT[dept] || [];
    // Also include registered doctors for this dept
    const regDocs = StorageManager.getDoctors().filter(d => d.dept === dept).map(d => d.name);
    const allDocs = [...new Set([...regDocs, ...docs])];
    drSel.innerHTML = `<option value="">Select doctor</option>` + allDocs.map(d => `<option>${d}</option>`).join('');
  },

  submitBookAppointment() {
    const isDoc = Auth.isDoctor();
    const v = id => (Utils.el(id)?.value || '').trim();
    let valid = true;

    let patientId, patientName;
    if (isDoc) {
      patientId = v('appt-pt-id');
      patientName = v('appt-pt-name');
      if (!patientId) { Utils.el('ferr-appt-pt').textContent='Please select a patient'; valid=false; }
    } else {
      // Patient booking for themselves
      patientId = Auth.getId();
      patientName = Auth.getName();
    }

    const date = v('appt-date');
    const time = v('appt-time');
    const dept = v('appt-dept');
    const doctorName = v('appt-doctor');

    if (!date) { Utils.el('ferr-appt-date').textContent='Date is required'; valid=false; }
    if (!dept) { Utils.el('ferr-appt-dept').textContent='Department is required'; valid=false; }
    if (!doctorName) { Utils.el('ferr-appt-doc').textContent='Please select a doctor'; valid=false; }
    if (!valid) return;

    // Get doctor ID if registered
    const regDoc = StorageManager.getDoctors().find(d => d.name === doctorName);

    AppointmentManager.book({
      patientId, patientName,
      doctorId: regDoc?.id || '',
      doctorName,
      dept,
      date: `${date}T${time}`,
      notes: v('appt-notes'),
      bookedBy: Auth.getId()
    });

    this.closeModal();
    this.showToast('Appointment booked successfully! ✓', 'success');
    this.showSavedBadge();
    this.renderCalendar();
    this.renderAllAppointments();
    if (this.selectedCalDate && date === this.selectedCalDate) this.renderDayPanel(date);
    this.buildSidebarNav(); // Update badge
  },

  showRescheduleModal(apptId) {
    const appt = AppointmentManager.getById(apptId);
    if (!appt) return;
    const currDate = appt.date?.split('T')[0] || Utils.today();
    const currTime = appt.date?.split('T')[1]?.substring(0,5) || '09:00';
    const html = `
      <h2 class="modal-title" style="text-align:left;margin-bottom:1.25rem">🔄 Reschedule Appointment</h2>
      <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:1rem">
        Patient: <strong>${Utils.escHtml(appt.patientName)}</strong><br>
        Doctor: <strong>${Utils.escHtml(appt.doctorName)}</strong>
      </p>
      <div class="form-row-2">
        <div class="form-group"><label class="form-label">New Date *</label>
          <input type="date" id="re-date" class="form-ctrl" value="${currDate}" min="${Utils.today()}"></div>
        <div class="form-group"><label class="form-label">New Time *</label>
          <select id="re-time" class="form-ctrl">
            ${AppointmentManager.TIME_SLOTS.map(t => `<option${t===currTime?' selected':''}>${t}</option>`).join('')}
          </select></div>
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="UIController.closeModal()">Cancel</button>
        <button class="btn-primary" onclick="UIController.confirmReschedule('${apptId}')">✓ Confirm Reschedule</button>
      </div>`;
    this.openModal(html);
  },

  confirmReschedule(apptId) {
    const date = Utils.el('re-date')?.value;
    const time = Utils.el('re-time')?.value;
    if (!date || !time) return;
    AppointmentManager.reschedule(apptId, `${date}T${time}`);
    this.closeModal();
    this.showToast('Appointment rescheduled ✓', 'success');
    this.renderAllAppointments();
    this.renderCalendar();
  },

  /* ---- My Health Page (Patient) ---- */
  renderMyHealth() {
    const patientId = Auth.getId();
    const patient = PatientManager.getById(patientId);
    const sub = Utils.el('my-health-sub');
    const banner = Utils.el('pt-info-banner');
    const entries = Utils.el('my-health-entries');

    if (!patient) {
      if (banner) banner.innerHTML = '';
      if (entries) entries.innerHTML = '<div class="empty-state"><span>❓</span><p>Patient record not found. Please contact reception.</p></div>';
      return;
    }

    if (sub) sub.textContent = `Welcome back, ${patient.name}`;

    // Info banner
    if (banner) {
      banner.innerHTML = `
        <div class="pib-grid">
          <div class="pib-field">
            <label>Patient ID</label>
            <span class="pib-id">${patient.id}</span>
          </div>
          <div class="pib-field"><label>Blood Group</label><span>🩸 ${patient.bloodGroup}</span></div>
          <div class="pib-field"><label>Department</label><span>${Utils.deptIcon(patient.dept)} ${patient.dept}</span></div>
          <div class="pib-field"><label>Age</label><span>📆 ${Utils.calcAge(patient.dob)} years</span></div>
          <div class="pib-field"><label>Emergency Contact</label><span>🆘 ${Utils.escHtml(patient.emergencyName)}</span></div>
        </div>`;
    }

    // Health entries — patients can only see their own
    if (entries) {
      const history = patient.history || [];
      if (!history.length) {
        entries.innerHTML = `
          <div class="health-empty-state">
            <span>📋</span>
            <p>No health records yet. Add your first entry to keep track of your health.</p>
          </div>`;
      } else {
        entries.innerHTML = history.map(e => {
          const sevCls = `sev-${e.severity || 'routine'}`;
          return `
            <div class="history-entry">
              <div class="history-entry-sev-bar ${sevCls}"></div>
              <div class="he-top">
                <div><div class="he-diagnosis">${Utils.escHtml(e.diagnosis || 'Health Entry')}</div></div>
                <div class="he-meta"><span class="sev-badge sev-badge-${e.severity||'routine'}">${e.severity||'routine'}</span></div>
              </div>
              <div class="he-body">
                ${e.symptoms ? `<div class="he-row"><span class="he-row-label">🔍 Symptoms:</span><span class="he-row-val">${Utils.escHtml(e.symptoms)}</span></div>` : ''}
                ${e.medications ? `<div class="he-row"><span class="he-row-label">💊 Medications:</span><span class="he-row-val">${Utils.escHtml(e.medications)}</span></div>` : ''}
                ${e.notes ? `<div class="he-row"><span class="he-row-label">📝 Notes:</span><span class="he-row-val">${Utils.escHtml(e.notes)}</span></div>` : ''}
              </div>
              <div class="he-footer">
                <span class="he-added-by">Added by: ${Utils.escHtml(e.addedByName || e.addedBy || 'Self')}</span>
                <span class="he-timestamp">🕐 ${Utils.formatDateTime(e.ts)}</span>
              </div>
            </div>`;
        }).join('');
      }
    }

    // Add health entry button
    Utils.el('btn-add-health')?.addEventListener('click', () => {
      this.showAddHistoryModal(patientId);
    }, { once: true });
  },

  /* ---- Profile Page ---- */
  renderProfile() {
    const el = Utils.el('profile-content');
    if (!el) return;
    const isDoc = Auth.isDoctor();
    const id = Auth.getId();

    if (isDoc) {
      const doc = StorageManager.getDoctor(id);
      if (!doc) return;
      const myAppts = AppointmentManager.getForDoctor(id);
      el.innerHTML = `
        <div class="profile-grid">
          <div class="profile-card">
            <div class="profile-avatar">👨‍⚕️</div>
            <div class="profile-name">${Utils.escHtml(doc.name)}</div>
            <div class="profile-role-badge">👨‍⚕️ Doctor</div>
            <div class="profile-id">${doc.id}</div>
            <div class="profile-stats">
              <div class="ps-item"><div class="ps-num">${PatientManager.getAll().length}</div><div class="ps-label">Patients</div></div>
              <div class="ps-item"><div class="ps-num">${myAppts.length}</div><div class="ps-label">Appointments</div></div>
              <div class="ps-item"><div class="ps-num">${myAppts.filter(a=>a.status==='Completed').length}</div><div class="ps-label">Completed</div></div>
            </div>
          </div>
          <div class="profile-details-card">
            <div class="form-section-title">👨‍⚕️ Professional Information</div>
            ${[
              ['Full Name', doc.name], ['Doctor ID', doc.id], ['Degree', doc.degree],
              ['Specialization', doc.services], ['Department', doc.dept],
              ['Experience', `${doc.experience} years`],
              ['Registered', Utils.formatDate(doc.registeredAt)]
            ].map(([k,v]) => `
              <div class="ehr-field-row"><span class="ehr-field-key">${k}</span><span class="ehr-field-val">${Utils.escHtml(String(v||''))}</span></div>`).join('')}
          </div>
        </div>`;
    } else {
      const patient = PatientManager.getById(id);
      if (!patient) return;
      const myAppts = AppointmentManager.getForPatient(id);
      el.innerHTML = `
        <div class="profile-grid">
          <div class="profile-card">
            <div class="profile-avatar">${patient.gender === 'Female' ? '👩' : '👨'}</div>
            <div class="profile-name">${Utils.escHtml(patient.name)}</div>
            <div class="profile-role-badge">🧑‍🦽 Patient</div>
            <div class="profile-id">${patient.id}</div>
            <div class="profile-stats">
              <div class="ps-item"><div class="ps-num">${(patient.history||[]).length}</div><div class="ps-label">Records</div></div>
              <div class="ps-item"><div class="ps-num">${myAppts.length}</div><div class="ps-label">Appointments</div></div>
              <div class="ps-item"><div class="ps-num">${myAppts.filter(a=>a.status==='Completed').length}</div><div class="ps-label">Completed</div></div>
            </div>
          </div>
          <div class="profile-details-card">
            <div class="form-section-title">👤 Personal Details</div>
            ${[
              ['Full Name', patient.name], ['Patient ID', patient.id],
              ['Date of Birth', Utils.formatDate(patient.dob)],
              ['Age', `${Utils.calcAge(patient.dob)} years`],
              ['Gender', patient.gender], ['Blood Group', patient.bloodGroup],
              ['Department', patient.dept], ['Phone', patient.phone],
              ['Email', patient.email || 'Not provided'], ['Address', patient.address],
              ['Emergency Contact', patient.emergencyName], ['Emergency Phone', patient.emergencyPhone],
              ['Registered', Utils.formatDate(patient.registeredAt)]
            ].map(([k,v]) => `
              <div class="ehr-field-row"><span class="ehr-field-key">${k}</span><span class="ehr-field-val">${Utils.escHtml(String(v||''))}</span></div>`).join('')}
          </div>
        </div>`;
    }
  },

  /* ---- Modal ---- */
  openModal(html, wide = false) {
    Utils.el('modal-body').innerHTML = html;
    Utils.el('modal-box').className = 'modal-box' + (wide ? ' modal-box-wide' : '');
    Utils.el('modal-backdrop').classList.remove('hidden');
    Utils.el('modal-x-btn').onclick = () => this.closeModal();
    Utils.el('modal-backdrop').onclick = e => {
      if (e.target === Utils.el('modal-backdrop')) this.closeModal();
    };
  },

  closeModal() {
    Utils.el('modal-backdrop').classList.add('hidden');
    Utils.el('modal-body').innerHTML = '';
  },

  /* ---- Toast Notifications ---- */
  showToast(msg, type = 'info') {
    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
    const tc = Utils.el('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${Utils.escHtml(msg)}</span>`;
    tc.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },

  /* ---- Saved Badge ---- */
  showSavedBadge() {
    const badge = Utils.el('saved-badge');
    if (!badge) return;
    badge.classList.remove('hidden');
    setTimeout(() => badge.classList.add('hidden'), 2500);
  },

  /* ---- Clock ---- */
  initClock() {
    const update = () => {
      const now = new Date();
      const el = Utils.el('topbar-clock');
      if (el) el.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    update();
    setInterval(update, 1000);
  }
};

/* ============================================================
   APP INITIALIZATION
   ============================================================ */
(function initApp() {
  // Seed data first
  SeedData.init();

  // Try restoring session
  const hasSession = Auth.init();
  UIController.init();

  if (hasSession) {
    // Rebuild demo credentials for display
    UIController.renderDemoCredentials();
    UIController.launchApp();
  }
})();
