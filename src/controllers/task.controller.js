const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const User = require('../models/User');
const { getPagination } = require('../utils/pagination');
const Notification = require('../models/Notification');

// @desc    Get all tasks (with filtering & search)
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { status, assignedTo, tag, search, page, limit } = req.query;
    const filter = {};

    // Admin sees all tasks, User sees only assigned tasks
    if (req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    }

    // Apply filters
    if (status) {
      if (!['todo', 'doing', 'done'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'INVALID_STATUS',
          code: 'VALIDATION_ERROR',
          details: { field: 'status', allowed: ['todo', 'doing', 'done'] },
        });
      }
      filter.status = status;
    }

    if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (tag) {
      filter.tags = tag.toLowerCase();
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Pagination defaults and calculation
    const currentPage = parseInt(page, 10) || 1;
    const currentLimit = parseInt(limit, 10) || 10;
    const skip = (currentPage - 1) * currentLimit;

    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(currentLimit);

    res.status(200).json({
      success: true,
      tasks: tasks, // backward compatibility
      total: total, // backward compatibility
      data: tasks,
      pagination: getPagination(currentPage, currentLimit, total),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task by ID
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // User can only view tasks assigned to them
    if (
      req.user.role !== 'admin' &&
      task.assignedTo &&
      task.assignedTo._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only view tasks assigned to you' },
      });
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private (Admin only)
const createTask = async (req, res, next) => {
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

    let { title, description, status, priority, dueDate, assignedTo, tags, subtasks } =
      req.body;

    // Enforce standard user auto-assign to themselves
    if (req.user.role !== 'admin') {
      assignedTo = req.user._id.toString();
    }

    // If assignedTo is provided, check user exists and is active
    if (assignedTo) {
      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          error: 'ASSIGNED_USER_NOT_FOUND',
          code: 'NOT_FOUND',
          details: { field: 'assignedTo', userId: assignedTo },
        });
      }
      if (!assignedUser.isActive) {
        return res.status(400).json({
          success: false,
          error: 'ASSIGNED_USER_INACTIVE',
          code: 'VALIDATION_ERROR',
          details: { field: 'assignedTo', userId: assignedTo },
        });
      }
    }

    const task = await Task.create({
      title,
      description: description || '',
      status: status || 'todo',
      priority: priority || 'medium',
      dueDate: dueDate || null,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      tags: tags || [],
      subtasks: subtasks || [],
    });

    // Send Notification to assignee
    try {
      if (task.assignedTo) {
        await Notification.createNotification({
          user: task.assignedTo,
          title: 'New Task Assigned',
          description: `You have been assigned to task '${task.title}'`,
        });
      }
    } catch (err) {
      console.error('Error triggering task creation notification:', err);
    }

    // Populate for response
    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      task: populatedTask,
      message: 'Task created successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (Admin only)
const updateTask = async (req, res, next) => {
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

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // Standard user can only update tasks they created themselves
    if (req.user.role !== 'admin' && task.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only update tasks created by you' },
      });
    }

    const { title, description, status, priority, dueDate, assignedTo, tags, subtasks } =
      req.body;

    // Standard user cannot change assignee
    let finalAssignedTo = assignedTo;
    if (req.user.role !== 'admin') {
      finalAssignedTo = task.assignedTo ? task.assignedTo.toString() : null;
    }

    // If assignedTo is being changed, validate the new user
    if (finalAssignedTo && finalAssignedTo !== (task.assignedTo ? task.assignedTo.toString() : null)) {
      const assignedUser = await User.findById(finalAssignedTo);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          error: 'ASSIGNED_USER_NOT_FOUND',
          code: 'NOT_FOUND',
          details: { field: 'assignedTo', userId: assignedTo },
        });
      }
      if (!assignedUser.isActive) {
        return res.status(400).json({
          success: false,
          error: 'ASSIGNED_USER_INACTIVE',
          code: 'VALIDATION_ERROR',
          details: { field: 'assignedTo', userId: assignedTo },
        });
      }
    }

    // Update fields
    // Check if assignee is changing
    const previousAssignee = task.assignedTo ? task.assignedTo.toString() : null;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (finalAssignedTo !== undefined) task.assignedTo = finalAssignedTo;
    if (tags !== undefined) task.tags = tags;
    if (subtasks !== undefined) task.subtasks = subtasks;

    await task.save();

    // Notify new assignee if assignee changed
    try {
      const newAssignee = task.assignedTo ? task.assignedTo.toString() : null;
      if (newAssignee && newAssignee !== previousAssignee) {
        await Notification.createNotification({
          user: newAssignee,
          title: 'New Task Assigned',
          description: `You have been assigned to task '${task.title}'`,
        });
      }
    } catch (err) {
      console.error('Error triggering task update notification:', err);
    }

    // Populate for response
    const updatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      task: updatedTask,
      message: 'Task updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin only)
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // Standard user can only delete tasks they created themselves
    if (req.user.role !== 'admin' && task.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only delete tasks created by you' },
      });
    }

    // Cannot delete task with comments
    if (task.comments && task.comments.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'TASK_HAS_COMMENTS',
        code: 'BAD_REQUEST',
        details: {
          commentsCount: task.comments.length,
          message: 'Cannot delete a task that has comments',
        },
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status
// @route   PATCH /api/tasks/:id/status
// @access  Private (Admin or Assigned User)
const updateTaskStatus = async (req, res, next) => {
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

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.id },
      });
    }

    // Admin can update any task status
    // User can only update status of tasks assigned to them
    if (
      req.user.role !== 'admin' &&
      (!task.assignedTo || task.assignedTo.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only update status of tasks assigned to you' },
      });
    }

    const previousStatus = task.status;
    task.status = req.body.status;
    await task.save();

    // Send Notification to assignee or task creator
    try {
      if (req.body.status !== previousStatus) {
        // If admin changed it, notify assignee (if they are not the admin)
        if (req.user.role === 'admin' && task.assignedTo && task.assignedTo.toString() !== req.user._id.toString()) {
          await Notification.createNotification({
            user: task.assignedTo,
            title: 'Task Status Updated',
            description: `Admin updated status of task '${task.title}' to '${req.body.status}'`,
          });
        }
        // If assignee changed it, notify task creator (if they are not the assignee)
        if (task.assignedTo && task.assignedTo.toString() === req.user._id.toString() && task.createdBy.toString() !== req.user._id.toString()) {
          await Notification.createNotification({
            user: task.createdBy,
            title: 'Task Status Updated',
            description: `${req.user.name} updated status of task '${task.title}' to '${req.body.status}'`,
          });
        }
      }
    } catch (err) {
      console.error('Error triggering task status notification:', err);
    }

    // Populate for response
    const updatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      task: updatedTask,
      message: 'Task status updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
};
