const pool = require('../config/database');

class Attendance {
  static async checkIn(employeeId, checkInTime = new Date()) {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if already checked in today
    const existingRecord = await this.findByEmployeeAndDate(employeeId, today);
    if (existingRecord) {
      throw new Error('Already checked in today');
    }

    const time = checkInTime.toTimeString().split(' ')[0];
    const status = this.calculateStatus(time, null);
    
    const query = `
      INSERT INTO attendance (employee_id, date, check_in, status)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await pool.query(query, [employeeId, today, time, status]);
    return result.rows[0];
  }

  static async checkOut(employeeId, checkOutTime = new Date()) {
    const today = new Date().toISOString().split('T')[0];
    
    const existingRecord = await this.findByEmployeeAndDate(employeeId, today);
    if (!existingRecord) {
      throw new Error('No check-in record found for today');
    }

    if (existingRecord.check_out) {
      throw new Error('Already checked out today');
    }

    const time = checkOutTime.toTimeString().split(' ')[0];
    const status = this.calculateStatus(existingRecord.check_in, time);
    
    const query = `
      UPDATE attendance 
      SET check_out = $1, status = $2
      WHERE employee_id = $3 AND date = $4
      RETURNING *
    `;
    
    const result = await pool.query(query, [time, status, employeeId, today]);
    return result.rows[0];
  }

  static async findByEmployeeAndDate(employeeId, date) {
    const query = `
      SELECT * FROM attendance 
      WHERE employee_id = $1 AND date = $2
    `;
    
    const result = await pool.query(query, [employeeId, date]);
    return result.rows[0];
  }

  static async findByEmployee(employeeId, limit = 30) {
    const query = `
      SELECT * FROM attendance 
      WHERE employee_id = $1 
      ORDER BY date DESC 
      LIMIT $2
    `;
    
    const result = await pool.query(query, [employeeId, limit]);
    return result.rows;
  }

  static async findAll(limit = 100, offset = 0) {
    const query = `
      SELECT a.*, e.full_name, u.employee_id
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      JOIN users u ON e.user_id = u.id
      ORDER BY a.date DESC, a.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  static async update(id, updateData) {
    const { check_in, check_out, status } = updateData;
    
    const query = `
      UPDATE attendance 
      SET check_in = COALESCE($1, check_in),
          check_out = COALESCE($2, check_out),
          status = COALESCE($3, status)
      WHERE id = $4
      RETURNING *
    `;
    
    const result = await pool.query(query, [check_in, check_out, status, id]);
    return result.rows[0];
  }

  static calculateStatus(checkIn, checkOut) {
    if (!checkIn) return 'ABSENT';
    
    const checkInTime = new Date(`1970-01-01T${checkIn}`);
    const nineAM = new Date(`1970-01-01T09:00:00`);
    
    if (checkInTime > nineAM) {
      return 'LATE';
    }
    
    if (checkOut) {
      const checkOutTime = new Date(`1970-01-01T${checkOut}`);
      const fivePM = new Date(`1970-01-01T17:00:00`);
      const workHours = (checkOutTime - checkInTime) / (1000 * 60 * 60);
      
      if (workHours < 4) {
        return 'HALF_DAY';
      }
    }
    
    return 'PRESENT';
  }
}

module.exports = Attendance;