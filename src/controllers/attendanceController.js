const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

class AttendanceController {
  // Employee actions
  static async checkIn(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const attendance = await Attendance.checkIn(employee.id);

      res.status(201).json({
        success: true,
        message: 'Checked in successfully',
        data: attendance
      });
    } catch (error) {
      if (error.message === 'Already checked in today') {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      next(error);
    }
  }

  static async checkOut(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const attendance = await Attendance.checkOut(employee.id);

      res.json({
        success: true,
        message: 'Checked out successfully',
        data: attendance
      });
    } catch (error) {
      if (error.message.includes('No check-in record') || error.message.includes('Already checked out')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      next(error);
    }
  }

  static async getMyRecords(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const limit = parseInt(req.query.limit) || 30;
      const records = await Attendance.findByEmployee(employee.id, limit);

      res.json({
        success: true,
        data: records
      });
    } catch (error) {
      next(error);
    }
  }

  // Admin actions
  static async getAllAttendance(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 100;
      const offset = parseInt(req.query.offset) || 0;
      
      const records = await Attendance.findAll(limit, offset);

      res.json({
        success: true,
        data: records,
        pagination: {
          limit,
          offset,
          total: records.length
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateAttendance(req, res, next) {
    try {
      const { id } = req.params;
      
      const updatedRecord = await Attendance.update(id, req.body);
      
      if (!updatedRecord) {
        return res.status(404).json({
          success: false,
          message: 'Attendance record not found'
        });
      }

      res.json({
        success: true,
        message: 'Attendance updated successfully',
        data: updatedRecord
      });
    } catch (error) {
      next(error);
    }
  }

  static async getTodayStatus(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const today = new Date().toISOString().split('T')[0];
      const todayRecord = await Attendance.findByEmployeeAndDate(employee.id, today);

      res.json({
        success: true,
        data: {
          hasCheckedIn: !!todayRecord,
          hasCheckedOut: !!(todayRecord && todayRecord.check_out),
          record: todayRecord
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AttendanceController;