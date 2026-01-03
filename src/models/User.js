const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  static async create(userData) {
    const { employee_id, email, password, role = 'EMPLOYEE' } = userData;
    
    const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 12);
    
    const query = `
      INSERT INTO users (employee_id, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, employee_id, email, role, is_active, created_at
    `;
    
    const result = await pool.query(query, [employee_id, email, hashedPassword, role]);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = `
      SELECT u.*, e.full_name, e.department, e.designation
      FROM users u
      LEFT JOIN employees e ON u.id = e.user_id
      WHERE u.email = $1 AND u.is_active = true
    `;
    
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT u.*, e.full_name, e.department, e.designation
      FROM users u
      LEFT JOIN employees e ON u.id = e.user_id
      WHERE u.id = $1 AND u.is_active = true
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async updatePassword(userId, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, parseInt(process.env.BCRYPT_ROUNDS) || 12);
    
    const query = `
      UPDATE users 
      SET password_hash = $1 
      WHERE id = $2
      RETURNING id
    `;
    
    const result = await pool.query(query, [hashedPassword, userId]);
    return result.rows[0];
  }

  static async deactivate(userId) {
    const query = `
      UPDATE users 
      SET is_active = false 
      WHERE id = $1
      RETURNING id
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }
}

module.exports = User;