const pool = require('../config/database');

// Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    // Total doctors
    const [doctorCount] = await connection.execute('SELECT COUNT(*) as count FROM doctors');

    // Total patients
    const [patientCount] = await connection.execute('SELECT COUNT(*) as count FROM patients');

    // Total appointments
    const [appointmentCount] = await connection.execute('SELECT COUNT(*) as count FROM appointments');

    // Today's appointments
    const [todayAppointments] = await connection.execute(`
      SELECT COUNT(*) as count FROM appointments 
      WHERE appointment_date = CURDATE()
    `);

    // Pending appointments
    const [pendingAppointments] = await connection.execute(`
      SELECT COUNT(*) as count FROM appointments 
      WHERE status = 'pending'
    `);

    // Departments count
    const [departmentCount] = await connection.execute('SELECT COUNT(*) as count FROM departments');

    connection.release();

    res.json({
      totalDoctors: doctorCount[0].count,
      totalPatients: patientCount[0].count,
      totalAppointments: appointmentCount[0].count,
      todayAppointments: todayAppointments[0].count,
      pendingAppointments: pendingAppointments[0].count,
      totalDepartments: departmentCount[0].count
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get recent appointments
exports.getRecentAppointments = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        u1.full_name as patient_name,
        u2.full_name as doctor_name,
        dp.name as department_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u2 ON d.user_id = u2.id
      JOIN departments dp ON d.department_id = dp.id
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 10
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get doctors by department summary
exports.getDoctorsByDepartmentSummary = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        dp.id,
        dp.name,
        COUNT(d.id) as doctor_count,
        COUNT(DISTINCT a.id) as total_appointments
      FROM departments dp
      LEFT JOIN doctors d ON dp.id = d.department_id
      LEFT JOIN appointments a ON d.id = a.doctor_id
      GROUP BY dp.id, dp.name
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get detailed reports for admin (patients, assignments, medical records, staff availability, payments)
exports.getReports = async (req, res) => {
  try {
    console.log('getReports called by', req.user?.email || req.user?.id || 'unknown user', 'role=', req.user?.role);
    const connection = await pool.getConnection();

    const [totalPatients] = await connection.execute('SELECT COUNT(*) as count FROM patients');
    const [totalAssigned] = await connection.execute("SELECT COUNT(*) as count FROM patient_assignments WHERE doctor_id IS NOT NULL OR nurse_id IS NOT NULL");
    const [totalMedicalRecords] = await connection.execute('SELECT COUNT(*) as count FROM medical_records');

    const [doctors] = await connection.execute(`
      SELECT d.id, u.full_name, d.availability_status
      FROM doctors d
      JOIN users u ON d.user_id = u.id
    `);

    const [nurses] = await connection.execute(`
      SELECT n.id, u.full_name, n.availability_status
      FROM nurses n
      JOIN users u ON n.user_id = u.id
    `);

    // payments may or may not exist; attempt to fetch and fall back to empty
    let payments = [];
    try {
      const [pRows] = await connection.execute(`
        SELECT pay.id, pay.patient_id, pay.amount, pay.created_at, u.full_name as patient_name
        FROM payments pay
        JOIN patients pa ON pay.patient_id = pa.id
        JOIN users u ON pa.user_id = u.id
        ORDER BY pay.created_at DESC
        LIMIT 100
      `);
      payments = pRows;
    } catch (err) {
      // payments table may not exist; ignore
      payments = [];
    }

    connection.release();

    res.json({
      totalPatients: totalPatients[0].count,
      totalAssigned: totalAssigned[0].count,
      totalMedicalRecords: totalMedicalRecords[0].count,
      doctors,
      nurses,
      payments
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
