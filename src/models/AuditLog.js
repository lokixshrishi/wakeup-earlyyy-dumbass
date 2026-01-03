const pool = require('../config/database');

class AuditLog {
  static async create(auditData) {
    const {
      action, performed_by, entity_type, entity_id,
      old_values, new_values, ip_address, user_agent
    } = auditData;
    
    const query = `
      INSERT INTO audit_logs (
        action, performed_by, entity_type, entity_id,
        old_values, new_values, ip_address, user_agent
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      action, performed_by, entity_type, entity_id,
      old_values ? JSON.stringify(old_values) : null,
      new_values ? JSON.stringify(new_values) : null,
      ip_address, user_agent
    ]);
    
    return result.rows[0];
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT al.*, e.full_name as performed_by_name, u.employee_id as emp_code
      FROM audit_logs al
      LEFT JOIN users u ON al.performed_by = u.id
      LEFT JOIN employees e ON u.id = e.user_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;
    
    if (filters.entity_type) {
      query += ` AND al.entity_type = $${paramCount}`;
      params.push(filters.entity_type);
      paramCount++;
    }
    
    if (filters.entity_id) {
      query += ` AND al.entity_id = $${paramCount}`;
      params.push(filters.entity_id);
      paramCount++;
    }
    
    if (filters.performed_by) {
      query += ` AND al.performed_by = $${paramCount}`;
      params.push(filters.performed_by);
      paramCount++;
    }
    
    if (filters.action) {
      query += ` AND al.action ILIKE $${paramCount}`;
      params.push(`%${filters.action}%`);
      paramCount++;
    }
    
    if (filters.start_date) {
      query += ` AND al.timestamp >= $${paramCount}`;
      params.push(filters.start_date);
      paramCount++;
    }
    
    if (filters.end_date) {
      query += ` AND al.timestamp <= $${paramCount}`;
      params.push(filters.end_date);
      paramCount++;
    }
    
    const limit = filters.limit || 100;
    const offset = filters.offset || 0;
    
    query += ` ORDER BY al.timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async findByEntity(entityType, entityId) {
    const query = `
      SELECT al.*, e.full_name as performed_by_name, u.employee_id as emp_code
      FROM audit_logs al
      LEFT JOIN users u ON al.performed_by = u.id
      LEFT JOIN employees e ON u.id = e.user_id
      WHERE al.entity_type = $1 AND al.entity_id = $2
      ORDER BY al.timestamp DESC
    `;
    
    const result = await pool.query(query, [entityType, entityId]);
    return result.rows;
  }

  static async getStats(filters = {}) {
    let query = `
      SELECT 
        COUNT(*) as total_logs,
        COUNT(DISTINCT performed_by) as unique_users,
        COUNT(DISTINCT entity_type) as entity_types,
        DATE_TRUNC('day', timestamp) as log_date,
        COUNT(*) as daily_count
      FROM audit_logs
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;
    
    if (filters.start_date) {
      query += ` AND timestamp >= $${paramCount}`;
      params.push(filters.start_date);
      paramCount++;
    }
    
    if (filters.end_date) {
      query += ` AND timestamp <= $${paramCount}`;
      params.push(filters.end_date);
      paramCount++;
    }
    
    query += ` GROUP BY DATE_TRUNC('day', timestamp) ORDER BY log_date DESC LIMIT 30`;
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  // Helper methods for common audit actions
  static async logEmployeeUpdate(performedBy, employeeId, oldValues, newValues, req) {
    return this.create({
      action: 'EMPLOYEE_UPDATED',
      performed_by: performedBy,
      entity_type: 'EMPLOYEE',
      entity_id: employeeId,
      old_values: oldValues,
      new_values: newValues,
      ip_address: req?.ip,
      user_agent: req?.get('User-Agent')
    });
  }

  static async logLeaveAction(performedBy, leaveId, action, oldValues, newValues, req) {
    return this.create({
      action: `LEAVE_${action.toUpperCase()}`,
      performed_by: performedBy,
      entity_type: 'LEAVE_REQUEST',
      entity_id: leaveId,
      old_values: oldValues,
      new_values: newValues,
      ip_address: req?.ip,
      user_agent: req?.get('User-Agent')
    });
  }

  static async logPayrollGeneration(performedBy, payrollId, payrollData, req) {
    return this.create({
      action: 'PAYROLL_GENERATED',
      performed_by: performedBy,
      entity_type: 'PAYROLL',
      entity_id: payrollId,
      old_values: null,
      new_values: payrollData,
      ip_address: req?.ip,
      user_agent: req?.get('User-Agent')
    });
  }

  static async logDocumentUpload(performedBy, documentId, documentData, req) {
    return this.create({
      action: 'DOCUMENT_UPLOADED',
      performed_by: performedBy,
      entity_type: 'DOCUMENT',
      entity_id: documentId,
      old_values: null,
      new_values: documentData,
      ip_address: req?.ip,
      user_agent: req?.get('User-Agent')
    });
  }
}

module.exports = AuditLog;