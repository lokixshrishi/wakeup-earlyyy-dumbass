const LeaveRequest = require('../models/LeaveRequest');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

class LeaveController {
  // Employee actions
  static async applyLeave(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const { leave_type, start_date, end_date, reason } = req.body;

      // Validate date range
      await LeaveRequest.validateDateRange(start_date, end_date);

      // Check for overlapping leave requests
      const hasOverlapping = await LeaveRequest.checkOverlapping(employee.id, start_date, end_date);
      if (hasOverlapping) {
        return res.status(400).json({
          success: false,
          message: 'You have overlapping leave requests for the selected dates'
        });
      }

      const leaveRequest = await LeaveRequest.create({
        employee_id: employee.id,
        leave_type,
        start_date,
        end_date,
        reason
      });

      res.status(201).json({
        success: true,
        message: 'Leave request submitted successfully',
        data: leaveRequest
      });
    } catch (error) {
      if (error.message.includes('date')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      next(error);
    }
  }

  static async getMyRequests(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const requests = await LeaveRequest.findByEmployee(employee.id);

      res.json({
        success: true,
        data: requests
      });
    } catch (error) {
      next(error);
    }
  }

  // Admin actions
  static async getAllRequests(req, res, next) {
    try {
      const { status } = req.query;
      const requests = await LeaveRequest.findAll(status);

      res.json({
        success: true,
        data: requests
      });
    } catch (error) {
      next(error);
    }
  }

  static async approveLeave(req, res, next) {
    try {
      const { id } = req.params;
      const { admin_comment } = req.body;

      const leaveRequest = await LeaveRequest.findById(id);
      if (!leaveRequest) {
        return res.status(404).json({
          success: false,
          message: 'Leave request not found'
        });
      }

      if (leaveRequest.status !== 'PENDING') {
        return res.status(400).json({
          success: false,
          message: 'Leave request has already been processed'
        });
      }

      const updatedRequest = await LeaveRequest.approve(id, admin_comment);

      // Create audit log
      await AuditLog.logLeaveAction(
        req.user.id,
        id,
        'APPROVED',
        { status: leaveRequest.status },
        { status: 'APPROVED', admin_comment },
        req
      );

      // Create notification for employee
      const employee = await Employee.findById(leaveRequest.employee_id);
      if (employee) {
        await Notification.notifyLeaveApproved(employee.user_id, {
          leave_type: leaveRequest.leave_type,
          start_date: leaveRequest.start_date,
          end_date: leaveRequest.end_date
        });
      }

      res.json({
        success: true,
        message: 'Leave request approved successfully',
        data: updatedRequest
      });
    } catch (error) {
      next(error);
    }
  }

  static async rejectLeave(req, res, next) {
    try {
      const { id } = req.params;
      const { admin_comment } = req.body;

      if (!admin_comment) {
        return res.status(400).json({
          success: false,
          message: 'Admin comment is required for rejection'
        });
      }

      const leaveRequest = await LeaveRequest.findById(id);
      if (!leaveRequest) {
        return res.status(404).json({
          success: false,
          message: 'Leave request not found'
        });
      }

      if (leaveRequest.status !== 'PENDING') {
        return res.status(400).json({
          success: false,
          message: 'Leave request has already been processed'
        });
      }

      const updatedRequest = await LeaveRequest.reject(id, admin_comment);

      // Create audit log
      await AuditLog.logLeaveAction(
        req.user.id,
        id,
        'REJECTED',
        { status: leaveRequest.status },
        { status: 'REJECTED', admin_comment },
        req
      );

      // Create notification for employee
      const employee = await Employee.findById(leaveRequest.employee_id);
      if (employee) {
        await Notification.notifyLeaveRejected(employee.user_id, {
          leave_type: leaveRequest.leave_type,
          start_date: leaveRequest.start_date,
          end_date: leaveRequest.end_date
        }, admin_comment);
      }

      res.json({
        success: true,
        message: 'Leave request rejected successfully',
        data: updatedRequest
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = LeaveController;