const pool = require('../config/database');

// Create department
exports.createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Department name is required' });
    }

    const connection = await pool.getConnection();

    const query = 'INSERT INTO departments (name, description) VALUES (?, ?)';
    const [result] = await connection.execute(query, [name, description || null]);

    connection.release();

    res.status(201).json({
      message: 'Department created successfully',
      departmentId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get all departments
exports.getAllDepartments = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = 'SELECT id, name, description, created_at FROM departments';
    const [rows] = await connection.execute(query);

    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get department by ID
exports.getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = 'SELECT id, name, description, created_at FROM departments WHERE id = ?';
    const [rows] = await connection.execute(query, [id]);

    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update department
exports.updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const connection = await pool.getConnection();

    const query = `
      UPDATE departments
      SET name = COALESCE(?, name),
          description = COALESCE(?, description)
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, [name, description, id]);
    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    res.json({ message: 'Department updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Delete department
exports.deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = 'DELETE FROM departments WHERE id = ?';
    const [result] = await connection.execute(query, [id]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    res.json({ message: 'Department deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
