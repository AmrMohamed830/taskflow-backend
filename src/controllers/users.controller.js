const { validationResult } = require('express-validator');
const User = require('../models/User');
const { getPagination } = require('../utils/pagination');

// @desc    Get all users
// @route   GET /api/users
// @access  Admin
const getUsers = async (req, res, next) => {
  try {
    const { page, limit, search, role } = req.query;
    
    // Pagination defaults and calculation
    const currentPage = parseInt(page, 10) || 1;
    const currentLimit = parseInt(limit, 10) || 10;
    const skip = (currentPage - 1) * currentLimit;

    // Build MongoDB query
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role && role !== 'all') {
      query.role = role;
    }

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(currentLimit);

    res.status(200).json({
      success: true,
      users: users, // backward compatibility
      total: total, // backward compatibility
      data: users,
      pagination: getPagination(currentPage, currentLimit, total),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user by ID
// @route   GET /api/users/:id
// @access  Admin
const getUserById = async (req, res, next) => {
  try {
    // Check authorization: Admin or the user themselves
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You do not have permission to access this user',
        code: 'FORBIDDEN',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new user (by admin)
// @route   POST /api/users
// @access  Admin
const createUser = async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg,
        code: 'VALIDATION_ERROR',
        details: { errors: errors.array() },
      });
    }

    const { name, email, password, role } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        error: 'Email already registered',
        code: 'DUPLICATE_ERROR',
        details: { field: 'email' },
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
    });

    res.status(201).json({
      success: true,
      user,
      message: 'User created successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Admin
const updateUser = async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg,
        code: 'VALIDATION_ERROR',
        details: { errors: errors.array() },
      });
    }

    // Check authorization: Admin or the user themselves
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You do not have permission to update this user',
        code: 'FORBIDDEN',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    const { name, email, role, department, avatar, notificationSettings } = req.body;

    // Standard user cannot change their own role
    if (role && role !== user.role && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Standard users cannot change roles',
        code: 'FORBIDDEN',
      });
    }

    // If email is being changed, check it's not taken
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          error: 'Email already in use',
          code: 'DUPLICATE_ERROR',
          details: { field: 'email' },
        });
      }
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (department !== undefined) user.department = department;
    if (avatar !== undefined) user.avatar = avatar;
    if (notificationSettings !== undefined) {
      user.notificationSettings = {
        ...user.notificationSettings,
        ...notificationSettings,
      };
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      user,
      message: 'User updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete your own account',
        code: 'BAD_REQUEST',
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role
// @route   PATCH /api/users/:id/role
// @access  Admin
const updateUserRole = async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg,
        code: 'VALIDATION_ERROR',
        details: { errors: errors.array() },
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // Prevent admin from changing their own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot change your own role',
        code: 'BAD_REQUEST',
      });
    }

    user.role = req.body.role;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      user,
      message: 'User role updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserRole,
};
