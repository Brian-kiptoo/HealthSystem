const pool = require('../config/database');

// Helper: resolve a parameter that may be a patients.id or a users.id (user_id)
const resolvePatientId = async (connection, idParam) => {
  // try patients.id
  const [byPatient] = await connection.execute('SELECT id FROM patients WHERE id = ?', [idParam]);
  if (byPatient.length > 0) return byPatient[0].id;
  // try user id -> patients.user_id
  const [byUser] = await connection.execute('SELECT id FROM patients WHERE user_id = ?', [idParam]);
  if (byUser.length > 0) return byUser[0].id;
  return null;
};

// Create patient
exports.createPatient = async (req, res) => {
  try {
    const { user_id, date_of_birth, gender, blood_type, allergies, medical_history, emergency_contact, emergency_contact_name } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const connection = await pool.getConnection();

    const query = `
      INSERT INTO patients (user_id, date_of_birth, gender, blood_type, allergies, medical_history, emergency_contact, emergency_contact_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(query, [
      user_id,
      date_of_birth || null,
      gender || null,
      blood_type || null,
      allergies || null,
      medical_history || null,
      emergency_contact || null,
      emergency_contact_name || null
    ]);

    connection.release();

    res.status(201).json({
      message: 'Patient created successfully',
      patientId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get all patients
exports.getAllPatients = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        p.id,
        p.user_id,
        p.date_of_birth,
        p.gender,
        p.blood_type,
        u.full_name,
        u.email,
        u.phone,
        u.address
      FROM patients p
      JOIN users u ON p.user_id = u.id
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get patient by ID
exports.getPatientById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    // allow id to be either patients.id or users.id (user_id)
    let patientId = await resolvePatientId(connection, id);
    if (!patientId) {
      connection.release();
      return res.status(404).json({ error: 'Patient not found' });
    }

    const query = `
      SELECT 
        p.id,
        p.user_id,
        p.date_of_birth,
        p.gender,
        p.blood_type,
        p.allergies,
        p.medical_history,
        p.emergency_contact,
        p.emergency_contact_name,
        u.full_name,
        u.email,
        u.phone,
        u.address
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `;

    const [rows] = await connection.execute(query, [patientId]);
    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get patient profile for the authenticated user
exports.getMyPatientProfile = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.user_id);
    if (!userId) return res.status(400).json({ error: 'Invalid user' });

    const connection = await pool.getConnection();
    const query = `
      SELECT p.id, p.user_id, p.date_of_birth, p.gender, p.blood_type, p.allergies, p.medical_history, p.emergency_contact, p.emergency_contact_name,
             u.full_name, u.email, u.phone, u.address
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
    `;

    const [rows] = await connection.execute(query, [userId]);
    connection.release();

    if (rows.length === 0) return res.status(404).json({ error: 'Patient profile not found' });

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update patient
exports.updatePatient = async (req, res) => {
  try {
    const { id } = req.params;
    const { date_of_birth, gender, blood_type, allergies, medical_history, emergency_contact, emergency_contact_name } = req.body;

    const connection = await pool.getConnection();

    const query = `
      UPDATE patients
      SET date_of_birth = COALESCE(?, date_of_birth),
          gender = COALESCE(?, gender),
          blood_type = COALESCE(?, blood_type),
          allergies = COALESCE(?, allergies),
          medical_history = COALESCE(?, medical_history),
          emergency_contact = COALESCE(?, emergency_contact),
          emergency_contact_name = COALESCE(?, emergency_contact_name)
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, [
      date_of_birth,
      gender,
      blood_type,
      allergies,
      medical_history,
      emergency_contact,
      emergency_contact_name,
      id
    ]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({ message: 'Patient updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get unassigned / unattended patients (no doctor or nurse assignment)
exports.getUnassignedPatients = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT p.id, p.user_id, u.full_name, u.email, u.phone
      FROM patients p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN patient_assignments pa ON p.id = pa.patient_id
      WHERE pa.patient_id IS NULL OR (pa.doctor_id IS NULL AND pa.nurse_id IS NULL)
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get users with role 'patient' who do not yet have a patients row
exports.getUsersMissingPatientProfile = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT u.id as user_id, u.full_name, u.email, u.phone
      FROM users u
      WHERE u.role = 'patient' AND u.id NOT IN (SELECT user_id FROM patients)
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get patients assigned to the logged-in doctor or nurse
exports.getAssignedPatients = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const userId = req.user && (req.user.id || req.user.user_id);
    if (!userId) return res.status(400).json({ error: 'Invalid user' });

    let assignedQuery = '';
    let params = [];

    if (req.user.role === 'doctor') {
      // resolve doctor id
      const [docs] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
      if (docs.length === 0) return res.json([]);
      const doctorId = docs[0].id;
      assignedQuery = `
        SELECT p.id, p.user_id, u.full_name, u.email, u.phone, pa.doctor_id, pa.nurse_id
        FROM patient_assignments pa
        JOIN patients p ON pa.patient_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE pa.doctor_id = ?
      `;
      params = [doctorId];
    } else if (req.user.role === 'nurse') {
      const [nurses] = await connection.execute('SELECT id FROM nurses WHERE user_id = ?', [userId]);
      if (nurses.length === 0) return res.json([]);
      const nurseId = nurses[0].id;
      assignedQuery = `
        SELECT p.id, p.user_id, u.full_name, u.email, u.phone, pa.doctor_id, pa.nurse_id
        FROM patient_assignments pa
        JOIN patients p ON pa.patient_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE pa.nurse_id = ?
      `;
      params = [nurseId];
    } else {
      connection.release();
      return res.status(403).json({ error: 'Only doctors or nurses can access their assigned patients' });
    }

    const [rows] = await connection.execute(assignedQuery, params);
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Assign doctor and/or nurse to a patient (admin only)
exports.assignStaffToPatient = async (req, res) => {
  try {
    const { id } = req.params; // patient id
    const { doctor_id, nurse_id } = req.body;

    const connection = await pool.getConnection();

    // Upsert into patient_assignments
    const [existing] = await connection.execute('SELECT id FROM patient_assignments WHERE patient_id = ?', [id]);

    if (existing.length === 0) {
      const insertQuery = 'INSERT INTO patient_assignments (patient_id, doctor_id, nurse_id) VALUES (?, ?, ?)';
      await connection.execute(insertQuery, [id, doctor_id || null, nurse_id || null]);
    } else {
      const updateQuery = 'UPDATE patient_assignments SET doctor_id = COALESCE(?, doctor_id), nurse_id = COALESCE(?, nurse_id), updated_at = CURRENT_TIMESTAMP WHERE patient_id = ?';
      await connection.execute(updateQuery, [doctor_id || null, nurse_id || null, id]);
    }

    connection.release();

    res.json({ message: 'Patient assignment updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get assignment for a specific patient (doctor_id, nurse_id + their user info)
exports.getAssignmentByPatient = async (req, res) => {
  try {
    const { id } = req.params; // patient id
    const connection = await pool.getConnection();

    const query = `
      SELECT pa.patient_id, pa.doctor_id, pa.nurse_id,
             d.user_id AS doctor_user_id, udoc.full_name AS doctor_name,
             n.user_id AS nurse_user_id, unur.full_name AS nurse_name
      FROM patient_assignments pa
      LEFT JOIN doctors d ON pa.doctor_id = d.id
      LEFT JOIN users udoc ON d.user_id = udoc.id
      LEFT JOIN nurses n ON pa.nurse_id = n.id
      LEFT JOIN users unur ON n.user_id = unur.id
      WHERE pa.patient_id = ?
    `;

    const [rows] = await connection.execute(query, [id]);
    connection.release();

    if (rows.length === 0) {
      return res.json({ patient_id: id, doctor: null, nurse: null });
    }

    const r = rows[0];
    res.json({
      patient_id: r.patient_id,
      doctor: r.doctor_id ? { id: r.doctor_id, user_id: r.doctor_user_id, name: r.doctor_name } : null,
      nurse: r.nurse_id ? { id: r.nurse_id, user_id: r.nurse_user_id, name: r.nurse_name } : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get assignment for the currently authenticated patient (convenience endpoint)
exports.getAssignmentForCurrentPatient = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.user_id);
    if (!userId) return res.status(400).json({ error: 'Invalid user' });

    const connection = await pool.getConnection();
    // find patient id by user_id
    const [patients] = await connection.execute('SELECT id FROM patients WHERE user_id = ?', [userId]);
    if (patients.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Patient profile not found for this user' });
    }
    const patientId = patients[0].id;

    const query = `
      SELECT pa.patient_id, pa.doctor_id, pa.nurse_id,
             d.user_id AS doctor_user_id, udoc.full_name AS doctor_name,
             n.user_id AS nurse_user_id, unur.full_name AS nurse_name
      FROM patient_assignments pa
      LEFT JOIN doctors d ON pa.doctor_id = d.id
      LEFT JOIN users udoc ON d.user_id = udoc.id
      LEFT JOIN nurses n ON pa.nurse_id = n.id
      LEFT JOIN users unur ON n.user_id = unur.id
      WHERE pa.patient_id = ?
    `;

    const [rows] = await connection.execute(query, [patientId]);
    connection.release();

    if (rows.length === 0) {
      return res.json({ patient_id: patientId, doctor: null, nurse: null });
    }

    const r = rows[0];
    res.json({
      patient_id: r.patient_id,
      doctor: r.doctor_id ? { id: r.doctor_id, user_id: r.doctor_user_id, name: r.doctor_name } : null,
      nurse: r.nurse_id ? { id: r.nurse_id, user_id: r.nurse_user_id, name: r.nurse_name } : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Create a medical record for a patient (doctor or nurse can create)
exports.createMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params; // patient id or user id
    // accept alternative frontend field names: notes -> treatment_plan, attachments -> test_results, medications may be provided
    const {
      diagnosis,
      treatment_plan: _treatment_plan,
      medications: _medications,
      test_results: _test_results,
      appointment_id
    } = req.body || {};
    const treatment_plan = _treatment_plan ?? req.body?.notes ?? null;
    const medications = _medications ?? req.body?.medications ?? null;
    const test_results = _test_results ?? req.body?.attachments ?? null;

    const connection = await pool.getConnection();
    const userId = req.user && (req.user.id || req.user.user_id);

    // resolve patient id if a user id was passed
    const patientId = await resolvePatientId(connection, id);
    if (!patientId) { connection.release(); return res.status(404).json({ error: 'Patient not found' }); }

    // Verify assignment: doctors/nurses can only create records for patients assigned to them
    if (req.user.role === 'doctor') {
      // ensure this patient is assigned to this doctor
      const [docsCheck] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
      if (docsCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Doctor profile not found for user' }); }
      const doctorIdCheck = docsCheck[0].id;
      const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND doctor_id = ?', [patientId, doctorIdCheck]);
      if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
    } else if (req.user.role === 'nurse') {
      // ensure nurse is assigned to this patient
      const [nursesCheck] = await connection.execute('SELECT id FROM nurses WHERE user_id = ?', [userId]);
      if (nursesCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Nurse profile not found for user' }); }
      const nurseIdCheck = nursesCheck[0].id;
      const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND nurse_id = ?', [patientId, nurseIdCheck]);
      if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
    }

    // Resolve doctor id: if requester is doctor, use their doctor id; if nurse, find assigned doctor for patient
    let doctorId = null;

    if (req.user.role === 'doctor') {
      const [docs] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
      doctorId = docs[0].id;
    } else if (req.user.role === 'nurse') {
      const [assign] = await connection.execute('SELECT doctor_id FROM patient_assignments WHERE patient_id = ?', [patientId]);
      if (assign.length === 0 || !assign[0].doctor_id) {
        connection.release();
        return res.status(400).json({ error: 'No assigned doctor for patient; nurse cannot create record' });
      }
      doctorId = assign[0].doctor_id;
    } else {
      connection.release();
      return res.status(403).json({ error: 'Only doctors or nurses can create medical records' });
    }
    const insertQuery = `
      INSERT INTO medical_records (patient_id, appointment_id, doctor_id, diagnosis, treatment_plan, medications, test_results)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(insertQuery, [
      patientId,
      appointment_id ?? null,
      doctorId,
      diagnosis ?? null,
      treatment_plan ?? null,
      medications ?? null,
      test_results ?? null
    ]);

    connection.release();
    res.status(201).json({ message: 'Medical record created', medical_record_id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Create a prescription for a patient (doctor only)
exports.createPrescription = async (req, res) => {
  try {
    const { id } = req.params; // patient id or user id
    // accept alternative frontend field names: medication or medication_name, notes -> instructions, duration -> duration_days
    const {
      medication_name: _med_name,
      medication: _med_alt,
      dosage: _dosage,
      frequency: _frequency,
      duration_days: _duration_days,
      duration: _duration_alt,
      instructions: _instructions
    } = req.body || {};
    const medication_name = _med_name ?? _med_alt ?? null;
    const dosage = _dosage ?? null;
    const frequency = _frequency ?? null;
    const duration_days = _duration_days ?? _duration_alt ?? null;
    const instructions = _instructions ?? req.body?.notes ?? null;

    const connection = await pool.getConnection();
    const userId = req.user && (req.user.id || req.user.user_id);

    if (req.user.role !== 'doctor') {
      connection.release();
      return res.status(403).json({ error: 'Only doctors can create prescriptions' });
    }

    // validate required medication name
    if (!medication_name) { connection.release(); return res.status(400).json({ error: 'Medication name is required' }); }

    // resolve patient id (accept user id as well)
    const patientId = await resolvePatientId(connection, id);
    if (!patientId) { connection.release(); return res.status(404).json({ error: 'Patient not found' }); }

    // resolve doctor id
    const [docs] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
    if (docs.length === 0) {
      connection.release();
      return res.status(400).json({ error: 'Doctor profile not found for user' });
    }
    const doctorId = docs[0].id;

    // Ensure this doctor is assigned to the patient
    const [assigned] = await connection.execute('SELECT doctor_id FROM patient_assignments WHERE patient_id = ?', [patientId]);
    if (!assigned.length || assigned[0].doctor_id !== doctorId) {
      connection.release();
      return res.status(403).json({ error: 'You are not assigned to this patient' });
    }

    // Find latest medical record for patient
    const [records] = await connection.execute('SELECT id FROM medical_records WHERE patient_id = ? ORDER BY created_at DESC LIMIT 1', [patientId]);
    let medicalRecordId = null;
    if (records.length > 0) {
      medicalRecordId = records[0].id;
    } else {
      // create a minimal medical record to attach prescription
      const [ins] = await connection.execute(
        'INSERT INTO medical_records (patient_id, doctor_id, diagnosis) VALUES (?, ?, ?)',
        [id, doctorId, 'Prescription created']
      );
      medicalRecordId = ins.insertId;
    }

    const insertPres = `
      INSERT INTO prescriptions (medical_record_id, medication_name, dosage, frequency, duration_days, instructions)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [resPres] = await connection.execute(insertPres, [medicalRecordId, medication_name, dosage ?? null, frequency ?? null, duration_days ?? null, instructions ?? null]);

    connection.release();
    res.status(201).json({ message: 'Prescription created', prescription_id: resPres.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get medical records for a patient
exports.getMedicalRecordsByPatient = async (req, res) => {
  try {
    const { id } = req.params; // patient id or user id
    const connection = await pool.getConnection();
    const userId = req.user && (req.user.id || req.user.user_id);

    // resolve patient id (accept user id as well)
    const patientId = await resolvePatientId(connection, id);
    if (!patientId) { connection.release(); return res.status(404).json({ error: 'Patient not found' }); }

    // If requester is doctor or nurse, ensure they are assigned to the patient
    if (req.user && (req.user.role === 'doctor' || req.user.role === 'nurse')) {
      if (req.user.role === 'doctor') {
        const [docsCheck] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
        if (docsCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Doctor profile not found' }); }
        const did = docsCheck[0].id;
        const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND doctor_id = ?', [patientId, did]);
        if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
      } else {
        const [nursesCheck] = await connection.execute('SELECT id FROM nurses WHERE user_id = ?', [userId]);
        if (nursesCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Nurse profile not found' }); }
        const nid = nursesCheck[0].id;
        const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND nurse_id = ?', [patientId, nid]);
        if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
      }
    }
    const query = `SELECT mr.id, mr.patient_id, mr.appointment_id, mr.doctor_id, mr.diagnosis, mr.treatment_plan, mr.medications, mr.test_results, mr.record_date, mr.created_at, u.full_name as doctor_name
      FROM medical_records mr
      JOIN doctors d ON mr.doctor_id = d.id
      JOIN users u ON d.user_id = u.id
      WHERE mr.patient_id = ?
      ORDER BY mr.created_at DESC`;
    const [rows] = await connection.execute(query, [patientId]);
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get prescriptions for a patient
exports.getPrescriptionsByPatient = async (req, res) => {
  try {
    const { id } = req.params; // patient id or user id
    const connection = await pool.getConnection();
    const userId = req.user && (req.user.id || req.user.user_id);

    // resolve patient id (accept user id as well)
    const patientId = await resolvePatientId(connection, id);
    if (!patientId) { connection.release(); return res.status(404).json({ error: 'Patient not found' }); }

    if (req.user && (req.user.role === 'doctor' || req.user.role === 'nurse')) {
      if (req.user.role === 'doctor') {
        const [docsCheck] = await connection.execute('SELECT id FROM doctors WHERE user_id = ?', [userId]);
        if (docsCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Doctor profile not found' }); }
        const did = docsCheck[0].id;
        const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND doctor_id = ?', [patientId, did]);
        if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
      } else {
        const [nursesCheck] = await connection.execute('SELECT id FROM nurses WHERE user_id = ?', [userId]);
        if (nursesCheck.length === 0) { connection.release(); return res.status(400).json({ error: 'Nurse profile not found' }); }
        const nid = nursesCheck[0].id;
        const [assigned] = await connection.execute('SELECT * FROM patient_assignments WHERE patient_id = ? AND nurse_id = ?', [patientId, nid]);
        if (!assigned.length) { connection.release(); return res.status(403).json({ error: 'You are not assigned to this patient' }); }
      }
    }
    const query = `SELECT p.id, p.medical_record_id, p.medication_name, p.dosage, p.frequency, p.duration_days, p.instructions, p.created_at, mr.doctor_id, u.full_name as doctor_name
      FROM prescriptions p
      JOIN medical_records mr ON p.medical_record_id = mr.id
      JOIN doctors d ON mr.doctor_id = d.id
      JOIN users u ON d.user_id = u.id
      WHERE mr.patient_id = ?
      ORDER BY p.created_at DESC`;
    const [rows] = await connection.execute(query, [patientId]);
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
