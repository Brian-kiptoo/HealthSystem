const pool = require('../config/database');

// Get all nurses
exports.getAllNurses = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        n.id,
        n.user_id,
        n.license_number,
        n.specialization,
        n.qualification,
        n.experience_years,
        n.availability_status,
        n.bio,
          u.full_name,
          u.email,
          u.phone,
          u.address,
          u.is_approved,
        dp.name as department_name,
        n.department_id
      FROM nurses n
      JOIN users u ON n.user_id = u.id
      JOIN departments dp ON n.department_id = dp.id
      ORDER BY u.full_name
    `;

    const [rows] = await connection.execute(query);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get nurse by ID
exports.getNurseById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        n.id,
        n.user_id,
        n.license_number,
        n.specialization,
        n.qualification,
        n.experience_years,
        n.availability_status,
        n.bio,
        u.full_name,
        u.email,
        u.phone,
        u.address,
        dp.name as department_name,
        n.department_id
      FROM nurses n
      JOIN users u ON n.user_id = u.id
      JOIN departments dp ON n.department_id = dp.id
      WHERE n.id = ?
    `;

    const [rows] = await connection.execute(query, [id]);
    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Nurse not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get nurses by department
exports.getNursesByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const connection = await pool.getConnection();

    const query = `
      SELECT 
        n.id,
        n.user_id,
        n.license_number,
        n.specialization,
        n.qualification,
        n.experience_years,
        n.availability_status,
        u.full_name,
        u.email,
        u.phone,
        dp.name as department_name
      FROM nurses n
      JOIN users u ON n.user_id = u.id
      JOIN departments dp ON n.department_id = dp.id
      WHERE n.department_id = ?
      ORDER BY u.full_name
    `;

    const [rows] = await connection.execute(query, [departmentId]);
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update nurse
exports.updateNurse = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, address,
            department_id, specialization, qualification,
            experience_years, bio, availability_status } = req.body;

    const connection = await pool.getConnection();

    // Update user info if provided
    if (full_name || phone || address) {
      const userQuery = `
        UPDATE users
        SET full_name = COALESCE(?, full_name),
            phone = COALESCE(?, phone),
            address = COALESCE(?, address)
        WHERE id = (SELECT user_id FROM nurses WHERE id = ?)
      `;

      await connection.execute(userQuery, [full_name || null, phone || null, address || null, id]);
    }

    const query = `
      UPDATE nurses
      SET department_id = COALESCE(?, department_id),
          specialization = COALESCE(?, specialization),
          qualification = COALESCE(?, qualification),
          experience_years = COALESCE(?, experience_years),
          bio = COALESCE(?, bio),
          availability_status = COALESCE(?, availability_status)
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, [
      department_id || null,
      specialization,
      qualification,
      experience_years,
      bio,
      availability_status,
      id
    ]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Nurse not found' });
    }

    res.json({ message: 'Nurse updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Delete nurse
exports.deleteNurse = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Get user_id
      const [nurseRows] = await connection.execute(
        'SELECT user_id FROM nurses WHERE id = ?',
        [id]
      );

      if (nurseRows.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ error: 'Nurse not found' });
      }

      const userId = nurseRows[0].user_id;

      // Delete nurse record
      await connection.execute('DELETE FROM nurses WHERE id = ?', [id]);

      // Delete user record
      await connection.execute('DELETE FROM users WHERE id = ?', [userId]);

      await connection.commit();

      res.json({ message: 'Nurse deleted successfully' });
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

