const Employee = require('../models/Employee');
const AuthService = require('../services/authService');

class EmployeeController {
  // Employee actions
  static async getProfile(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      res.json({
        success: true,
        data: employee
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const updatedEmployee = await Employee.update(employee.id, req.body);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedEmployee
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDashboard(req, res, next) {
    try {
      const employee = await Employee.findByUserId(req.user.id);
      
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee profile not found'
        });
      }

      const stats = await Employee.getDashboardStats(employee.id);

      res.json({
        success: true,
        data: {
          employee: {
            full_name: employee.full_name,
            department: employee.department,
            designation: employee.designation
          },
          stats
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Admin actions
  static async getAllEmployees(req, res, next) {
    try {
      const employees = await Employee.findAll();

      res.json({
        success: true,
        data: employees
      });
    } catch (error) {
      next(error);
    }
  }

  static async createEmployee(req, res, next) {
    try {
      const result = await AuthService.createEmployee(req.body);

      res.status(201).json({
        success: true,
        message: 'Employee created successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateEmployee(req, res, next) {
    try {
      const { id } = req.params;
      
      const employee = await Employee.findById(id);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee not found'
        });
      }

      const updatedEmployee = await Employee.update(id, req.body);

      res.json({
        success: true,
        message: 'Employee updated successfully',
        data: updatedEmployee
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteEmployee(req, res, next) {
    try {
      const { id } = req.params;
      
      const employee = await Employee.findById(id);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Employee not found'
        });
      }

      await Employee.delete(id);

      res.json({
        success: true,
        message: 'Employee deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = EmployeeController;