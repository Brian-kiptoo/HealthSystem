const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Registration
exports.register = async (req, res) => {
  try {
    const { username, email, password, full_name, role, phone, address, admin_key } = req.body;

    if (!username || !email || !password || !full_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Disallow public registration for doctor/nurse - admin must create them
    if (role === 'doctor' || role === 'nurse') {
      return res.status(403).json({ error: 'Doctors and nurses must be registered by an administrator' });
    }

    // Check if trying to register as admin
    if (role === 'admin') {
      // Admin key required for security - change this to your preferred key
      const ADMIN_REGISTRATION_KEY = process.env.ADMIN_KEY || 'admin123';
      if (!admin_key || admin_key !== ADMIN_REGISTRATION_KEY) {
        return res.status(403).json({ error: 'Invalid or missing admin registration key' });
      }
    }


    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await pool.getConnection();

    // Patients are auto-approved; other roles (doctor/nurse/admin) require admin approval
    const isApproved = (role || 'patient') === 'patient' ? 1 : 0;

    const query = `
      INSERT INTO users (username, email, password, full_name, role, phone, address, is_approved)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(query, [
      username,
      email,
      hashedPassword,
      full_name,
      role || 'patient',
      phone || null,
      address || null,
      isApproved
    ]);

    connection.release();

    res.status(201).json({
      message: 'User registered successfully',
      userId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    const connection = await pool.getConnection();

    const query = 'SELECT * FROM users WHERE email = ?';
    const [rows] = await connection.execute(query, [email]);

    connection.release();

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    // If user is doctor or nurse and not approved, block login
    if ((user.role === 'doctor' || user.role === 'nurse') && user.is_approved === 0) {
      return res.status(403).json({ error: 'Account pending admin approval' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: user.full_name
      },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Login successful',
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get user by ID
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = 'SELECT id, username, email, role, full_name, phone, address, created_at FROM users WHERE id = ?';
    const [rows] = await connection.execute(query, [id]);

    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Update user
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, phone, address } = req.body;

    const connection = await pool.getConnection();

    const query = `
      UPDATE users
      SET full_name = COALESCE(?, full_name),
          phone = COALESCE(?, phone),
          address = COALESCE(?, address)
      WHERE id = ?
    `;

    const [result] = await connection.execute(query, [full_name, phone, address, id]);
    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get all users (admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const query = 'SELECT id, username, email, role, full_name, phone, created_at FROM users';
    const [rows] = await connection.execute(query);

    connection.release();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
// Register Doctor
exports.registerDoctor = async (req, res) => {
  try {
    const { 
      username, email, password, full_name, phone, address,
      license_number, department_id, department_name, specialization, qualification,
      experience_years, consultancy_fee, bio 
    } = req.body;

    if (!username || !email || !password || !full_name || !license_number) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!department_id && !department_name) {
      return res.status(400).json({ error: 'Either department_id or department_name is required' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await pool.getConnection();

    try {
      // Start transaction
      await connection.beginTransaction();

      let finalDepartmentId = department_id;

      // If department_name is provided, create the department
      if (department_name && !department_id) {
        const deptQuery = `
          INSERT INTO departments (name, description)
          VALUES (?, ?)
        `;

        const [deptResult] = await connection.execute(deptQuery, [
          department_name,
          null
        ]);

        finalDepartmentId = deptResult.insertId;
      }

      // Create user (auto-approve if created by admin)
      const isApproved = req.user && req.user.role === 'admin' ? 1 : 0;
      const userQuery = `
        INSERT INTO users (username, email, password, full_name, role, phone, address, is_approved)
        VALUES (?, ?, ?, ?, 'doctor', ?, ?, ?)
      `;

      const [userResult] = await connection.execute(userQuery, [
        username,
        email,
        hashedPassword,
        full_name,
        phone || null,
        address || null,
        isApproved
      ]);

      const userId = userResult.insertId;

      // Create doctor record
      const doctorQuery = `
        INSERT INTO doctors (user_id, department_id, license_number, specialization, qualification, experience_years, consultancy_fee, bio)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await connection.execute(doctorQuery, [
        userId,
        finalDepartmentId,
        license_number,
        specialization || null,
        qualification || null,
        experience_years || null,
        consultancy_fee || null,
        bio || null
      ]);

      // Commit transaction
      await connection.commit();

      res.status(201).json({
        message: 'Doctor registered successfully',
        userId: userId
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Username, email, license number, or department name already exists' });
    }
    res.status(500).json({ error: error.message });
  }
};

// Register Nurse
exports.registerNurse = async (req, res) => {
  try {
    const { 
      username, email, password, full_name, phone, address,
      license_number, department_id, department_name, specialization, qualification,
      experience_years, bio 
    } = req.body;

    if (!username || !email || !password || !full_name || !license_number) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!department_id && !department_name) {
      return res.status(400).json({ error: 'Either department_id or department_name is required' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await pool.getConnection();

    try {
      // Start transaction
      await connection.beginTransaction();

      let finalDepartmentId = department_id;

      // If department_name is provided, create the department
      if (department_name && !department_id) {
        const deptQuery = `
          INSERT INTO departments (name, description)
          VALUES (?, ?)
        `;

        const [deptResult] = await connection.execute(deptQuery, [
          department_name,
          null
        ]);

        finalDepartmentId = deptResult.insertId;
      }

      // Create user (auto-approve if created by admin)
      const isApproved = req.user && req.user.role === 'admin' ? 1 : 0;
      const userQuery = `
        INSERT INTO users (username, email, password, full_name, role, phone, address, is_approved)
        VALUES (?, ?, ?, ?, 'nurse', ?, ?, ?)
      `;
      
      const [userResult] = await connection.execute(userQuery, [
        username,
        email,
        hashedPassword,
        full_name,
        phone || null,
        address || null,
        isApproved
      ]);

      const userId = userResult.insertId;

      // Create nurse record
      const nurseQuery = `
        INSERT INTO nurses (user_id, department_id, license_number, specialization, qualification, experience_years, bio)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      await connection.execute(nurseQuery, [
        userId,
        finalDepartmentId,
        license_number,
        specialization || null,
        qualification || null,
        experience_years || null,
        bio || null
      ]);

      // Commit transaction
      await connection.commit();

      res.status(201).json({
        message: 'Nurse registered successfully',
        userId: userId
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Username, email, license number, or department name already exists' });
    }
    res.status(500).json({ error: error.message });
  }
};

// Approve user (admin only)
exports.approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const query = 'UPDATE users SET is_approved = 1 WHERE id = ?';
    const [result] = await connection.execute(query, [id]);

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User approved successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// Get users with role 'patient' (admin only)
exports.getPatientUsers = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const query = 'SELECT id, username, email, full_name, role, phone, created_at FROM users WHERE role = ?';
    const [rows] = await connection.execute(query, ['patient']);
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};