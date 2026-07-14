const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
} = require('../controllers/task.controller');
const {
  getComments,
  addComment,
  deleteComment,
} = require('../controllers/comment.controller');
const {
  createTaskValidator,
  updateTaskValidator,
  updateStatusValidator,
} = require('../validators/task.validator');
const {
  createCommentValidator,
} = require('../validators/comment.validator');
const authMiddleware = require('../middlewares/auth.middleware');
const roleMiddleware = require('../middlewares/role.middleware');

// All routes require authentication
router.use(authMiddleware);

// ========================
// TASK ROUTES
// ========================

/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: Get all tasks
 *     description: |
 *       Retrieve tasks with optional filtering and search.
 *       - **Admin**: sees all tasks
 *       - **User**: sees only tasks assigned to them
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [todo, doing, done]
 *         description: Filter by task status
 *         example: doing
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *         description: Filter by assigned user ID
 *         example: 60d0fe4f5311236168a109ca
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         description: Filter by tag
 *         example: urgent
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in title and description
 *         example: profile
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: List of tasks with pagination
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 tasks:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Task'
 *                 total:
 *                   type: number
 *                   example: 5
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Task'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *                   example:
 *                     page: 1
 *                     limit: 10
 *                     total: 100
 *                     pages: 10
 *             example:
 *               success: true
 *               tasks:
 *                 - _id: "60d0fe4f5311236168a109cb"
 *                   title: "Build Profile Page"
 *                   description: "Create the profile editing page"
 *                   status: "doing"
 *                   priority: "high"
 *                   dueDate: "2026-06-20T00:00:00.000Z"
 *                   assignedTo:
 *                     _id: "60d0fe4f5311236168a109ca"
 *                     name: "Ahmed"
 *                     email: "ahmed@test.com"
 *                   createdBy:
 *                     _id: "60d0fe4f5311236168a109c9"
 *                     name: "Admin"
 *                     email: "admin@test.com"
 *                   tags: ["backend", "urgent"]
 *                   comments: []
 *                   createdAt: "2026-05-10T12:00:00.000Z"
 *                   updatedAt: "2026-05-10T12:00:00.000Z"
 *               total: 1
 *               data:
 *                 - _id: "60d0fe4f5311236168a109cb"
 *                   title: "Build Profile Page"
 *                   description: "Create the profile editing page"
 *                   status: "doing"
 *                   priority: "high"
 *                   dueDate: "2026-06-20T00:00:00.000Z"
 *                   assignedTo:
 *                     _id: "60d0fe4f5311236168a109ca"
 *                     name: "Ahmed"
 *                     email: "ahmed@test.com"
 *                   createdBy:
 *                     _id: "60d0fe4f5311236168a109c9"
 *                     name: "Admin"
 *                     email: "admin@test.com"
 *                   tags: ["backend", "urgent"]
 *                   comments: []
 *                   createdAt: "2026-05-10T12:00:00.000Z"
 *                   updatedAt: "2026-05-10T12:00:00.000Z"
 *               pagination:
 *                 page: 1
 *                 limit: 10
 *                 total: 1
 *                 pages: 1
 *       400:
 *         description: Invalid filter value
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: "INVALID_STATUS"
 *               code: VALIDATION_ERROR
 *               details: { field: "status", allowed: ["todo", "doing", "done"] }
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: "RATE_LIMIT_EXCEEDED"
 *               code: "RATE_LIMIT_EXCEEDED"
 *               details: { message: "Too many requests from this IP" }
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', getTasks);

/**
 * @swagger
 * /api/tasks/{id}:
 *   get:
 *     summary: Get task by ID
 *     description: |
 *       Retrieve a single task by its ID.
 *       - **Admin**: can view any task
 *       - **User**: can only view tasks assigned to them
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID (MongoDB ObjectId)
 *         example: 60d0fe4f5311236168a109cb
 *     responses:
 *       200:
 *         description: Task found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 task:
 *                   $ref: '#/components/schemas/Task'
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - not assigned to this task
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: FORBIDDEN
 *               code: FORBIDDEN
 *               details: { message: "You can only view tasks assigned to you" }
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: TASK_NOT_FOUND
 *               code: NOT_FOUND
 *               details: { resourceId: "60d0fe4f5311236168a109cb" }
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', getTaskById);

/**
 * @swagger
 * /api/tasks:
 *   post:
 *     summary: Create a new task
 *     description: Create a new task. **Admin only.** Validates that assigned user exists and is active.
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Build Profile Page"
 *               description:
 *                 type: string
 *                 example: "Create the profile editing page"
 *               status:
 *                 type: string
 *                 enum: [todo, doing, done]
 *                 default: todo
 *                 example: "todo"
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 default: medium
 *                 example: "high"
 *               dueDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-06-20"
 *               assignedTo:
 *                 type: string
 *                 description: User ID to assign the task to
 *                 example: "60d0fe4f5311236168a109ca"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["backend", "urgent"]
 *     responses:
 *       201:
 *         description: Task created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 task:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: "Task created successfully"
 *       400:
 *         description: Validation error or inactive user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               validation:
 *                 summary: Missing title
 *                 value:
 *                   success: false
 *                   error: "Title is required"
 *                   code: VALIDATION_ERROR
 *                   details: {}
 *               inactiveUser:
 *                 summary: Assigned user is inactive
 *                 value:
 *                   success: false
 *                   error: ASSIGNED_USER_INACTIVE
 *                   code: VALIDATION_ERROR
 *                   details: { field: "assignedTo", userId: "60d0fe4f5311236168a109ca" }
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - Admin only
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Assigned user not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: ASSIGNED_USER_NOT_FOUND
 *               code: NOT_FOUND
 *               details: { field: "assignedTo", userId: "60d0fe4f5311236168a109ca" }
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', roleMiddleware('admin'), createTaskValidator, createTask);

/**
 * @swagger
 * /api/tasks/{id}:
 *   put:
 *     summary: Update a task
 *     description: Update task details. **Admin only.** Validates assigned user if changed.
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Updated Task Title"
 *               description:
 *                 type: string
 *                 example: "Updated description"
 *               status:
 *                 type: string
 *                 enum: [todo, doing, done]
 *                 example: "doing"
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 example: "medium"
 *               dueDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-07-01"
 *               assignedTo:
 *                 type: string
 *                 example: "60d0fe4f5311236168a109ca"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["frontend"]
 *     responses:
 *       200:
 *         description: Task updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 task:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: "Task updated successfully"
 *       400:
 *         description: Validation error or inactive user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - Admin only
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/:id', updateTaskValidator, updateTask);

/**
 * @swagger
 * /api/tasks/{id}:
 *   delete:
 *     summary: Delete a task
 *     description: |
 *       Delete a task. **Admin only.**
 *       Cannot delete a task that has comments.
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Task deleted successfully"
 *       400:
 *         description: Task has comments and cannot be deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: TASK_HAS_COMMENTS
 *               code: BAD_REQUEST
 *               details: { commentsCount: 3, message: "Cannot delete a task that has comments" }
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - Admin only
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:id', deleteTask);

/**
 * @swagger
 * /api/tasks/{id}/status:
 *   patch:
 *     summary: Update task status
 *     description: |
 *       Update the status of a task.
 *       - **Admin**: can update any task status
 *       - **User**: can only update status of tasks assigned to them
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [todo, doing, done]
 *                 example: "done"
 *     responses:
 *       200:
 *         description: Task status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 task:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: "Task status updated successfully"
 *       400:
 *         description: Invalid status value
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: "Status must be todo, doing, or done"
 *               code: VALIDATION_ERROR
 *               details: {}
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - Not assigned to this task
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: FORBIDDEN
 *               code: FORBIDDEN
 *               details: { message: "You can only update status of tasks assigned to you" }
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch('/:id/status', updateStatusValidator, updateTaskStatus);

// ========================
// COMMENT ROUTES (nested under tasks)
// ========================

/**
 * @swagger
 * /api/tasks/{taskId}/comments:
 *   get:
 *     summary: Get task comments
 *     description: |
 *       Get all comments for a specific task.
 *       - **Admin**: can view comments on any task
 *       - **User**: can only view comments on tasks assigned to them
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *     responses:
 *       200:
 *         description: List of comments
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 comments:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Comment'
 *             example:
 *               success: true
 *               comments:
 *                 - _id: "60d0fe4f5311236168a109cc"
 *                   userId: "60d0fe4f5311236168a109ca"
 *                   userName: "Ahmed"
 *                   text: "Finished first stage"
 *                   createdAt: "2026-05-10T14:30:00.000Z"
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:taskId/comments', getComments);

/**
 * @swagger
 * /api/tasks/{taskId}/comments:
 *   post:
 *     summary: Add comment to task
 *     description: |
 *       Add a comment to a task. Comments are immutable (cannot be edited after creation).
 *       - **Admin**: can comment on any task
 *       - **User**: can only comment on tasks assigned to them
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 2
 *                 example: "Finished first stage"
 *     responses:
 *       201:
 *         description: Comment added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 comment:
 *                   $ref: '#/components/schemas/Comment'
 *                 message:
 *                   type: string
 *                   example: "Comment added successfully"
 *             example:
 *               success: true
 *               comment:
 *                 _id: "60d0fe4f5311236168a109cc"
 *                 userId: "60d0fe4f5311236168a109ca"
 *                 userName: "Ahmed"
 *                 text: "Finished first stage"
 *                 createdAt: "2026-05-10T14:30:00.000Z"
 *               message: "Comment added successfully"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: "Comment must be more than 1 character"
 *               code: VALIDATION_ERROR
 *               details: {}
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - not assigned to this task
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/:taskId/comments', createCommentValidator, addComment);

/**
 * @swagger
 * /api/tasks/{taskId}/comments/{commentId}:
 *   delete:
 *     summary: Delete a comment
 *     description: |
 *       Delete a comment from a task.
 *       - **Admin**: can delete any comment
 *       - **User**: can only delete their own comments
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *         example: 60d0fe4f5311236168a109cb
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *         example: 60d0fe4f5311236168a109cc
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Comment deleted successfully"
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - not the comment owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: FORBIDDEN
 *               code: FORBIDDEN
 *               details: { message: "You can only delete your own comments" }
 *       404:
 *         description: Task or comment not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               taskNotFound:
 *                 summary: Task not found
 *                 value:
 *                   success: false
 *                   error: TASK_NOT_FOUND
 *                   code: NOT_FOUND
 *                   details: { resourceId: "60d0fe4f5311236168a109cb" }
 *               commentNotFound:
 *                 summary: Comment not found
 *                 value:
 *                   success: false
 *                   error: COMMENT_NOT_FOUND
 *                   code: NOT_FOUND
 *                   details: { resourceId: "60d0fe4f5311236168a109cc" }
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:taskId/comments/:commentId', deleteComment);

module.exports = router;
