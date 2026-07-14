const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const Task = require('../models/Task');

// Load env vars
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectDB = require('../config/db');

const seedData = async () => {
  try {
    await connectDB();
    console.log('✅ Connected to database. Starting seed...');

    // 1. Create Admin
    const adminEmail = 'admin@taskflow.com';
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: 'Super Admin',
        email: adminEmail,
        password: 'password123',
        role: 'admin',
        department: 'Management',
      });
      console.log('✅ Admin created');
    } else {
      console.log('ℹ️ Admin already exists');
    }

    // 2. Create 5 Users
    const users = [];
    for (let i = 1; i <= 5; i++) {
      const email = `user${i}@taskflow.com`;
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: `Test User ${i}`,
          email,
          password: 'password123',
          role: 'user',
          department: ['Development', 'Design', 'Marketing', 'Sales', 'HR'][i - 1],
        });
        console.log(`✅ User ${i} created`);
      } else {
        console.log(`ℹ️ User ${i} already exists`);
      }
      users.push(user);
    }

    // 3. Create 20 Tasks
    const existingTasksCount = await Task.countDocuments();
    if (existingTasksCount >= 20) {
      console.log('ℹ️ Tasks already seeded');
    } else {
      const statuses = ['todo', 'doing', 'done'];
      const priorities = ['low', 'medium', 'high'];
      const tagsPool = ['urgent', 'frontend', 'backend', 'design', 'bug', 'feature'];
      
      const tasksToCreate = 20 - existingTasksCount;

      for (let i = 0; i < tasksToCreate; i++) {
        // Randomly assign to a user or admin
        const allUsers = [admin, ...users];
        const randomUser = allUsers[Math.floor(Math.random() * allUsers.length)];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        const randomPriority = priorities[Math.floor(Math.random() * priorities.length)];
        
        // Random due date between -5 days and +15 days from now
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + (Math.floor(Math.random() * 20) - 5));

        // Random tags
        const shuffledTags = tagsPool.sort(() => 0.5 - Math.random());
        const selectedTags = shuffledTags.slice(0, Math.floor(Math.random() * 3) + 1);

        await Task.create({
          title: `Sample Task ${existingTasksCount + i + 1}`,
          description: `This is an auto-generated description for task ${existingTasksCount + i + 1}`,
          status: randomStatus,
          priority: randomPriority,
          dueDate,
          assignedTo: randomUser._id,
          createdBy: admin._id,
          tags: selectedTags,
          comments: [
            {
              userId: admin._id,
              userName: admin.name,
              text: 'Auto-generated comment for this task'
            }
          ]
        });
      }
      console.log(`✅ ${tasksToCreate} tasks created`);
    }

    console.log('🚀 Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
