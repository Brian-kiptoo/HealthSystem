const pool = require('../config/database');

// Create doctor
exports.createDoctor = async (req, res) => {
  try {
    const { user_id, department_id, license_number, specialization, qualification, experience_years, consultancy_fee } = req.body;

    if (!user_id || !department_id || !license_number) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const connection = await pool.getConnection();

    const query = `
      INSERT INTO doctors (user_id, department_id, license_number, specialization, qualification, experience_years, consultancy_fee)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(query, [
      user_id,
      department_id,
      license_number,
      specialization || null,
      qualification || null,
      experience_years || 0,
      consultancy_fee || 0
    ]);

    connection.release();

    res.status(201).json({
      message: 'Doctor created successfully',
      doctorId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get all doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        d.id,
        d.user_id,
        d.license_number,
        d.specialization,
        d.qualification,
        d.experience_years,
        d.consultancy_fee,
        d.availability_status,
           u.full_name,
           d.bio,
        u.email,
        u.phone,
        u.is_approved,
        dp.name as department_name
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      JOIN departments dp ON d.department_id = dp.id
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get doctor by ID
exports.getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        d.id,
        d.user_id,
        d.license_number,
        d.specialization,
        d.qualification,
        d.experience_years,
        d.consultancy_fee,
        d.availability_status,
        d.bio,
        u.full_name,
        u.email,
        u.phone,
        u.address,
        dp.name as department_name
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      JOIN departments dp ON d.department_id = dp.id
      WHERE d.id = ?
    `;

    const [rows] = await connection.execute(query, [id]);
    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get doctors by department
exports.getDoctorsByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        d.id,
        d.user_id,
        d.specialization,
        d.experience_years,
        d.consultancy_fee,
        d.availability_status,
        u.full_name,
        u.email,
        u.phone
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      WHERE d.department_id = ?
    `;

    const [rows] = await connection.execute(query, [departmentId]);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update doctor
exports.updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, address, 
            department_id, specialization, qualification, 
            experience_years, consultancy_fee, bio, availability_status } = req.body;

    const connection = await pool.getConnection();

    // Update user info if provided
    if (full_name || phone || address) {
      const userQuery = `
        UPDATE users
        SET full_name = COALESCE(?, full_name),
            phone = COALESCE(?, phone),
            address = COALESCE(?, address)
        WHERE id = (SELECT user_id FROM doctors WHERE id = ?)
      `;

      await connection.execute(userQuery, [full_name || null, phone || null, address || null, id]);
    }

    const query = `
      UPDATE doctors
      SET department_id = COALESCE(?, department_id),
          specialization = COALESCE(?, specialization),
          qualification = COALESCE(?, qualification),
          experience_years = COALESCE(?, experience_years),
          consultancy_fee = COALESCE(?, consultancy_fee),
          bio = COALESCE(?, bio),
          availability_status = COALESCE(?, availability_status)
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, [
      department_id || null,
      specialization,
      qualification,
      experience_years,
      consultancy_fee,
      bio,
      availability_status,
      id
    ]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json({ message: 'Doctor updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Delete doctor
exports.deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Get user_id
      const [doctorRows] = await connection.execute(
        'SELECT user_id FROM doctors WHERE id = ?',
        [id]
      );

      if (doctorRows.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ error: 'Doctor not found' });
      }

      const userId = doctorRows[0].user_id;

      // Delete doctor record
      await connection.execute('DELETE FROM doctors WHERE id = ?', [id]);

      // Delete user record
      await connection.execute('DELETE FROM users WHERE id = ?', [userId]);

      await connection.commit();

      res.json({ message: 'Doctor deleted successfully' });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
