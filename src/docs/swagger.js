const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TaskFlow API',
      version: '2.0.0',
      description:
        'TaskFlow - SaaS Task Management Platform API Documentation. Part 1: Authentication & User Management. Part 2: Tasks & Comments.',
      contact: {
        name: 'TaskFlow Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token. Get it from /api/auth/login or /api/auth/register',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '60d0fe4f5311236168a109ca',
            },
            name: {
              type: 'string',
              example: 'Ahmed',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'ahmed@test.com',
            },
            role: {
              type: 'string',
              enum: ['admin', 'user'],
              example: 'user',
            },
            avatar: {
              type: 'string',
              example: '',
            },
            department: {
              type: 'string',
              example: 'Development',
            },
            isActive: {
              type: 'boolean',
              example: true,
            },
            lastLogin: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T15:00:00.000Z',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-01-15T00:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T15:00:00.000Z',
            },
          },
        },
        UserResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: '60d0fe4f5311236168a109ca',
            },
            name: {
              type: 'string',
              example: 'Ahmed',
            },
            email: {
              type: 'string',
              example: 'ahmed@test.com',
            },
            role: {
              type: 'string',
              example: 'user',
            },
          },
        },
        Task: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '60d0fe4f5311236168a109cb',
            },
            title: {
              type: 'string',
              example: 'Build Profile Page',
            },
            description: {
              type: 'string',
              example: 'Create the profile editing page',
            },
            status: {
              type: 'string',
              enum: ['todo', 'doing', 'done'],
              example: 'todo',
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              example: 'high',
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
              example: '2026-06-20T00:00:00.000Z',
            },
            assignedTo: {
              type: 'object',
              properties: {
                _id: { type: 'string', example: '60d0fe4f5311236168a109ca' },
                name: { type: 'string', example: 'Ahmed' },
                email: { type: 'string', example: 'ahmed@test.com' },
                avatar: { type: 'string', example: '' },
              },
            },
            createdBy: {
              type: 'object',
              properties: {
                _id: { type: 'string', example: '60d0fe4f5311236168a109c9' },
                name: { type: 'string', example: 'Admin' },
                email: { type: 'string', example: 'admin@test.com' },
              },
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              example: ['backend', 'urgent'],
            },
            comments: {
              type: 'array',
              items: { $ref: '#/components/schemas/Comment' },
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T12:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T12:00:00.000Z',
            },
          },
        },
        Comment: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '60d0fe4f5311236168a109cc',
            },
            userId: {
              type: 'string',
              example: '60d0fe4f5311236168a109ca',
            },
            userName: {
              type: 'string',
              example: 'Ahmed',
            },
            text: {
              type: 'string',
              example: 'Finished first stage',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T14:30:00.000Z',
            },
          },
        },
        Notification: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '60d0fe4f5311236168a109cd',
            },
            user: {
              type: 'string',
              example: '60d0fe4f5311236168a109ca',
            },
            title: {
              type: 'string',
              example: 'New Task Assigned',
            },
            description: {
              type: 'string',
              example: "You have been assigned to task 'Build Profile Page'",
            },
            unread: {
              type: 'boolean',
              example: true,
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T14:30:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-05-10T14:30:00.000Z',
            },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            error: {
              type: 'string',
              example: 'Error message',
            },
            code: {
              type: 'string',
              example: 'ERROR_CODE',
            },
            details: {
              type: 'object',
              example: {},
            },
          },
        },
      },
    },
    tags: [
      {
        name: 'Auth',
        description: 'Authentication endpoints (Register, Login, Logout)',
      },
      {
        name: 'Users',
        description: 'User management endpoints (Admin only)',
      },
      {
        name: 'Tasks',
        description: 'Task management endpoints (CRUD, filtering, status updates)',
      },
      {
        name: 'Comments',
        description: 'Task comments endpoints (embedded in tasks)',
      },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

const setupSwagger = (app) => {
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'TaskFlow API Docs',
    })
  );

  // Serve swagger spec as JSON
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
};

module.exports = setupSwagger;
