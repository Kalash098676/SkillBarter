import mongoose from 'mongoose';
import { Review, Session, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export async function createReview(req, res) {
  const session = await Session.findOne({ _id: req.params.id, $or: [{ teacher: req.user._id }, { student: req.user._id }] });
  if (!session) throw new AppError(404, 'Class not found');
  if (!session.student.equals(req.user._id)) throw new AppError(403, 'Only the student can review a class');
  if (session.status !== 'completed') throw new AppError(409, 'You can review a class after it is completed');

  try {
    await mongoose.connection.transaction(async (dbSession) => {
      // Lock the teacher first, so two reviews arriving together are averaged
      // one after the other and neither is missed.
      const { matchedCount } = await User.updateOne(
        { _id: session.teacher, isDeleted: { $ne: true } },
        { $inc: { __v: 1 } },
        { session: dbSession },
      );
      if (!matchedCount) throw new AppError(409, 'This member has deleted their account');
      await Review.create(
        [{ session: session._id, reviewer: req.user._id, reviewee: session.teacher, ...req.body }],
        { session: dbSession },
      );
      const [{ average }] = await Review.aggregate([
        { $match: { reviewee: session.teacher } },
        { $group: { _id: null, average: { $avg: '$rating' } } },
      ]).session(dbSession);
      await User.updateOne({ _id: session.teacher }, { $set: { avgRating: average } }, { session: dbSession });
    });
  } catch (err) {
    // The unique index on `session` allows one review per class.
    if (err.code === 11000) throw new AppError(409, 'You have already reviewed this class');
    throw err;
  }
  res.status(201).json({ rating: req.body.rating, comment: req.body.comment });
}

export async function listReviews(req, res) {
  const reviews = await Review.find({ reviewee: req.params.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate([
      { path: 'reviewer', select: 'name' },
      { path: 'session', select: 'skill', populate: { path: 'skill', select: 'name' } },
    ])
    .lean();
  res.json({
    reviews: reviews.map((review) => ({
      id: String(review._id),
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      reviewer: review.reviewer?.name ?? 'Former member',
      skill: review.session?.skill?.name ?? 'Removed skill',
    })),
  });
}
