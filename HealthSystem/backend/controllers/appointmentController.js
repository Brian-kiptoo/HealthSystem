const pool = require('../config/database');

// Create appointment
exports.createAppointment = async (req, res) => {
  try {
    let { patient_id, doctor_id, appointment_date, appointment_time, reason_for_visit } = req.body;

    // If the requester is a patient, ensure they can only create appointments for themselves.
    if (req.user && req.user.role === 'patient') {
        const connectionCheck = await pool.getConnection();
        const tokenUserId = req.user.id || req.user.user_id;

        // Ensure a matching user exists in users table before creating a patients row
        const [userRows] = await connectionCheck.execute('SELECT id FROM users WHERE id = ?', [tokenUserId]);
        if (!userRows || userRows.length === 0) {
          connectionCheck.release();
          return res.status(400).json({ error: 'User record not found. Please register or re-login.' });
        }

        const [patientRows] = await connectionCheck.execute('SELECT id FROM patients WHERE user_id = ?', [tokenUserId]);
        if (!patientRows || patientRows.length === 0) {
          // create a minimal patient profile for this existing user so they can book appointments
          const [ins] = await connectionCheck.execute('INSERT INTO patients (user_id) VALUES (?)', [tokenUserId]);
          patient_id = ins.insertId;
        } else {
          patient_id = patientRows[0].id;
        }
        connectionCheck.release();
    }
    if (!patient_id || !doctor_id || !appointment_date || !appointment_time) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const connection = await pool.getConnection();

    const query = `
      INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason_for_visit, status)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `;

    const [result] = await connection.execute(query, [
      patient_id,
      doctor_id,
      appointment_date,
      appointment_time,
      reason_for_visit || null
    ]);

    connection.release();

    res.status(201).json({
      message: 'Appointment created successfully',
      appointmentId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get all appointments
exports.getAllAppointments = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        p.id as patient_id,
        u1.full_name as patient_name,
        u1.phone as patient_phone,
        d.id as doctor_id,
        u2.full_name as doctor_name,
        dp.name as department_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u2 ON d.user_id = u2.id
      JOIN departments dp ON d.department_id = dp.id
      ORDER BY a.appointment_date DESC
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments by patient
exports.getAppointmentsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        d.id as doctor_id,
        u.full_name as doctor_name,
        u.email,
        u.phone,
        dp.name as department_name
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u ON d.user_id = u.id
      JOIN departments dp ON d.department_id = dp.id
      WHERE a.patient_id = ?
      ORDER BY a.appointment_date DESC
    `;

    const [rows] = await connection.execute(query, [patientId]);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments by doctor
exports.getAppointmentsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        p.id as patient_id,
        u.full_name as patient_name,
        u.email,
        u.phone
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.doctor_id = ?
      ORDER BY a.appointment_date DESC
    `;

    const [rows] = await connection.execute(query, [doctorId]);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments for nurse based on patient assignments (patients assigned to this nurse)
exports.getAppointmentsByNurse = async (req, res) => {
  try {
    const { nurseId } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        p.id as patient_id,
        u.full_name as patient_name,
        u.email,
        u.phone,
        d.id as doctor_id,
        u2.full_name as doctor_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      JOIN patient_assignments pa ON p.id = pa.patient_id
      LEFT JOIN doctors d ON a.doctor_id = d.id
      LEFT JOIN users u2 ON d.user_id = u2.id
      WHERE pa.nurse_id = ?
      ORDER BY a.appointment_date DESC
    `;

    const [rows] = await connection.execute(query, [nurseId]);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const connection = await pool.getConnection();

    const query = 'UPDATE appointments SET status = ? WHERE id = ?';
    const [result] = await connection.execute(query, [status, id]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ message: 'Appointment status updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Delete appointment
exports.deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = 'DELETE FROM appointments WHERE id = ?';
    const [result] = await connection.execute(query, [id]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
