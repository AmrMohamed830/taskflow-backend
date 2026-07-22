const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
const getComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.taskId },
      });
    }

    // User can only view comments on tasks assigned to them
    if (
      req.user.role !== 'admin' &&
      task.assignedTo &&
      task.assignedTo.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only view comments on tasks assigned to you' },
      });
    }

    res.status(200).json({
      success: true,
      comments: task.comments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to a task
// @route   POST /api/tasks/:taskId/comments
// @access  Private (Admin or Assigned User)
const addComment = async (req, res, next) => {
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

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.taskId },
      });
    }

    // Admin can comment on any task
    // User can only comment on tasks assigned to them
    if (
      req.user.role !== 'admin' &&
      (!task.assignedTo || task.assignedTo.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only comment on tasks assigned to you' },
      });
    }

    const comment = {
      userId: req.user._id,
      userName: req.user.name,
      text: req.body.text,
    };

    task.comments.push(comment);
    await task.save();

    // Send Notification to assignee or task creator
    try {
      // Notify assignee if comments were added by someone else
      if (task.assignedTo && task.assignedTo.toString() !== req.user._id.toString()) {
        await Notification.createNotification({
          user: task.assignedTo,
          title: 'New Comment',
          description: `${req.user.name} commented on task '${task.title}': "${req.body.text.substring(0, 30)}..."`,
        });
      }
      // Notify creator if comments were added by assignee (and creator is not the assignee/author)
      if (task.createdBy && task.createdBy.toString() !== req.user._id.toString() && (!task.assignedTo || task.assignedTo.toString() !== task.createdBy.toString())) {
        await Notification.createNotification({
          user: task.createdBy,
          title: 'New Comment',
          description: `${req.user.name} commented on task '${task.title}': "${req.body.text.substring(0, 30)}..."`,
        });
      }
    } catch (err) {
      console.error('Error triggering comment notification:', err);
    }

    // Get the newly added comment (last one)
    const newComment = task.comments[task.comments.length - 1];

    res.status(201).json({
      success: true,
      comment: newComment,
      message: 'Comment added successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete comment from a task
// @route   DELETE /api/tasks/:taskId/comments/:commentId
// @access  Private (Admin or Comment Owner)
const deleteComment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'TASK_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.taskId },
      });
    }

    const comment = task.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: 'COMMENT_NOT_FOUND',
        code: 'NOT_FOUND',
        details: { resourceId: req.params.commentId },
      });
    }

    // Admin can delete any comment, user can only delete their own
    if (
      req.user.role !== 'admin' &&
      comment.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        code: 'FORBIDDEN',
        details: { message: 'You can only delete your own comments' },
      });
    }

    task.comments.pull({ _id: req.params.commentId });
    await task.save();

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  addComment,
  deleteComment,
};
