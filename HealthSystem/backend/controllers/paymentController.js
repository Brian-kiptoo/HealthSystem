const pool = require('../config/database');

// Record a payment for a patient. If payments table does not exist, attempt to create it.
exports.recordPayment = async (req, res) => {
  try {
    const { patient_id, amount } = req.body;
    if (!patient_id || !amount) return res.status(400).json({ error: 'patient_id and amount are required' });

    const connection = await pool.getConnection();

    // ensure payments table exists (best-effort)
    try {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS payments (
          id INT PRIMARY KEY AUTO_INCREMENT,
          patient_id INT NOT NULL,
          amount DECIMAL(10,2) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
        )
      `);
    } catch (err) {
      // ignore table creation errors
    }

    const insert = 'INSERT INTO payments (patient_id, amount) VALUES (?, ?)';
    const [result] = await connection.execute(insert, [patient_id, amount]);
    connection.release();

    res.status(201).json({ message: 'Payment recorded', paymentId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get payment status for current patient (convenience)
exports.getMyPaymentStatus = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.user_id);
    if (!userId) return res.status(400).json({ error: 'Invalid user' });

    const connection = await pool.getConnection();
    const [patients] = await connection.execute('SELECT id FROM patients WHERE user_id = ?', [userId]);
    if (patients.length === 0) { connection.release(); return res.json({ paid: false }); }
    const patientId = patients[0].id;

    // Check payments table, may not exist
    try {
      const [rows] = await connection.execute('SELECT COUNT(*) as count, SUM(amount) as total FROM payments WHERE patient_id = ?', [patientId]);
      connection.release();
      const paid = rows[0].count > 0;
      res.json({ paid, total: rows[0].total || 0 });
    } catch (err) {
      connection.release();
      res.json({ paid: false, total: 0 });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
