const { body } = require('express-validator');

const createCommentValidator = [
  body('text')
    .notEmpty()
    .withMessage('Comment text is required')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Comment must be more than 1 character'),
];

module.exports = {
  createCommentValidator,
};
