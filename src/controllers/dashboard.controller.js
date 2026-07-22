const Task = require('../models/Task');
const { calculateCompletionRate } = require('../utils/dashboard.utils');

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
// @access  Admin
const getDashboardStats = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    }

    const totalTasks = await Task.countDocuments(filter);
    const todoCount = await Task.countDocuments({ ...filter, status: 'todo' });
    const doingCount = await Task.countDocuments({ ...filter, status: 'doing' });
    const doneCount = await Task.countDocuments({ ...filter, status: 'done' });
    
    // Overdue: dueDate < today AND status != done
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Beginning of the day

    const overdueCount = await Task.countDocuments({
      ...filter,
      dueDate: { $lt: today, $ne: null },
      status: { $ne: 'done' }
    });

    const completionRate = calculateCompletionRate(doneCount, totalTasks);

    res.status(200).json({
      success: true,
      totalTasks,
      todoCount,
      doingCount,
      doneCount,
      completionRate,
      overdueCount
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
};
