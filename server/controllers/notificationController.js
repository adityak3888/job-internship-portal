const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorMiddleware');

const list = async (req, res) => {
  const [notifications, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ notifications, unread });
};

const markRead = async (req, res) => {
  // Filtering by user stops anyone marking another person's notification.
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { returnDocument: 'after' }
  );
  if (!notification) throw new AppError(404, 'Notification not found');
  res.json({ notification });
};

const markAllRead = async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: 'All notifications marked as read' });
};

module.exports = { list, markRead, markAllRead };
