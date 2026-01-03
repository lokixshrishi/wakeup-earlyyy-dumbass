const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');

class AuthService {
  static generateToken(user) {
    return jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
  }

  static async login(email, password) {
    const user = await User.findByEmail(email);
    
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await User.validatePassword(password, user.password_hash);
    
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const token = this.generateToken(user);
    
    // Remove sensitive data
    const { password_hash, ...userWithoutPassword } = user;
    
    return {
      user: userWithoutPassword,
      token
    };
  }

  static async signup(userData) {
    const { employee_id, email, password, full_name, phone, address, department, designation, joining_date } = userData;
    
    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Create user
    const user = await User.create({
      employee_id,
      email,
      password,
      role: 'EMPLOYEE'
    });

    // Create employee profile
    await Employee.create({
      user_id: user.id,
      full_name,
      phone,
      address,
      department,
      designation,
      joining_date
    });

    const token = this.generateToken(user);
    
    return {
      user,
      token
    };
  }

  static async createEmployee(userData) {
    const { employee_id, email, password, full_name, phone, address, department, designation, joining_date, role } = userData;
    
    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Create user
    const user = await User.create({
      employee_id,
      email,
      password,
      role: role || 'EMPLOYEE'
    });

    // Create employee profile
    const employee = await Employee.create({
      user_id: user.id,
      full_name,
      phone,
      address,
      department,
      designation,
      joining_date
    });

    return {
      user: {
        id: user.id,
        employee_id: user.employee_id,
        email: user.email,
        role: user.role,
        is_active: user.is_active
      },
      employee
    };
  }
}

module.exports = AuthService;