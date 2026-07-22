const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    unread: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.statics.createNotification = async function (data) {
  try {
    const User = mongoose.model('User');
    const userDoc = await User.findById(data.user);
    if (userDoc && userDoc.notificationSettings) {
      const settings = userDoc.notificationSettings;
      const title = data.title || '';
      
      // If 'New Comment' and email notifications preference is disabled
      if (title === 'New Comment' && !settings.email) {
        return null;
      }
      
      // If reminder/deadline alerts and reminders preference is disabled
      if ((title.toLowerCase().includes('reminder') || title.toLowerCase().includes('deadline') || title.toLowerCase().includes('due')) && !settings.reminders) {
        return null;
      }
    }
    
    return await this.create(data);
  } catch (error) {
    console.error('Failed to create notification inside helper:', error);
    throw error;
  }
};

module.exports = mongoose.model('Notification', notificationSchema);
