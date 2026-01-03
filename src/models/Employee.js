const pool = require('../config/database');

class Employee {
  static async create(employeeData) {
    const { user_id, full_name, phone, address, department, designation, joining_date } = employeeData;
    
    const query = `
      INSERT INTO employees (user_id, full_name, phone, address, department, designation, joining_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const result = await pool.query(query, [user_id, full_name, phone, address, department, designation, joining_date]);
    return result.rows[0];
  }

  static async findAll() {
    const query = `
      SELECT e.*, u.employee_id, u.email, u.role, u.is_active
      FROM employees e
      JOIN users u ON e.user_id = u.id
      ORDER BY e.created_at DESC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }

  static async findById(id) {
    const query = `
      SELECT e.*, u.employee_id, u.email, u.role, u.is_active
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE e.id = $1
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const query = `
      SELECT e.*, u.employee_id, u.email, u.role, u.is_active
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE e.user_id = $1
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);
    
    const query = `
      UPDATE employees 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = `
      DELETE FROM employees 
      WHERE id = $1
      RETURNING id
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getDashboardStats(employeeId) {
    const query = `
      SELECT 
        COUNT(CASE WHEN a.status = 'PRESENT' THEN 1 END) as present_days,
        COUNT(CASE WHEN a.status = 'ABSENT' THEN 1 END) as absent_days,
        COUNT(CASE WHEN lr.status = 'PENDING' THEN 1 END) as pending_leaves,
        COUNT(CASE WHEN lr.status = 'APPROVED' THEN 1 END) as approved_leaves
      FROM employees e
      LEFT JOIN attendance a ON e.id = a.employee_id AND EXTRACT(MONTH FROM a.date) = EXTRACT(MONTH FROM CURRENT_DATE)
      LEFT JOIN leave_requests lr ON e.id = lr.employee_id AND EXTRACT(MONTH FROM lr.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
      WHERE e.id = $1
      GROUP BY e.id
    `;
    
    const result = await pool.query(query, [employeeId]);
    return result.rows[0] || { present_days: 0, absent_days: 0, pending_leaves: 0, approved_leaves: 0 };
  }
}

module.exports = Employee;