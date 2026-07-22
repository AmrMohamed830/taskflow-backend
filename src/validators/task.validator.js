const { body } = require('express-validator');

const createTaskValidator = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Title must be at least 2 characters'),

  body('description')
    .optional()
    .trim(),

  body('status')
    .optional()
    .isIn(['todo', 'doing', 'done'])
    .withMessage('Status must be todo, doing, or done'),

  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),

  body('dueDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Due date must be a valid date'),

  body('assignedTo')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Assigned user must be a valid ID'),

  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),

  body('subtasks')
    .optional()
    .isArray()
    .withMessage('Subtasks must be an array'),
  body('subtasks.*.title')
    .optional()
    .notEmpty()
    .withMessage('Subtask title is required')
    .trim(),
  body('subtasks.*.isCompleted')
    .optional()
    .isBoolean()
    .withMessage('Subtask completion status must be a boolean'),
];

const updateTaskValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Title must be at least 2 characters'),

  body('description')
    .optional()
    .trim(),

  body('status')
    .optional()
    .isIn(['todo', 'doing', 'done'])
    .withMessage('Status must be todo, doing, or done'),

  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),

  body('dueDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Due date must be a valid date'),

  body('assignedTo')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Assigned user must be a valid ID'),

  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),

  body('tags.*')
    .optional()
    .isString()
    .withMessage('Each tag must be a string')
    .trim(),
  body('subtasks')
    .optional()
    .isArray()
    .withMessage('Subtasks must be an array'),
  body('subtasks.*.title')
    .optional()
    .notEmpty()
    .withMessage('Subtask title is required')
    .trim(),
  body('subtasks.*.isCompleted')
    .optional()
    .isBoolean()
    .withMessage('Subtask completion status must be a boolean'),
];

const updateStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['todo', 'doing', 'done'])
    .withMessage('Status must be todo, doing, or done'),
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateStatusValidator,
};
