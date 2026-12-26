import mongoose from 'mongoose';
import { EmailToken, Message, Review, Session, Skill, Swap, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { cancelFutureClasses } from './classes.js';

export const DELETED_NAME = 'Deleted member';

// Removes everything personal but keeps an empty account under the same id,
// because other members' classes, credits and Ripple Trees point to it.
// isBlocked stays on, so every rule that keeps blocked people out of matches,
// swaps and chats covers deleted accounts too.
export async function deleteAccount(userId) {
  await mongoose.connection.transaction(async (dbSession) => {
    const options = { session: dbSession };
    // Written first, which locks the account: a class booked at the same moment
    // makes MongoDB run one of the two again.
    const { matchedCount } = await User.updateOne(
      { _id: userId, role: { $ne: 'admin' }, isDeleted: { $ne: true } },
      { $set: { isBlocked: true, isDeleted: true }, $inc: { tokenVersion: 1 } },
      options,
    );
    if (matchedCount !== 1) throw new AppError(409, 'This account cannot be deleted');

    // Otherwise somebody could take a class and leave without paying for it.
    const unfinished = await Session.exists({
      $and: [
        { $or: [{ teacher: userId }, { student: userId }] },
        { $or: [{ status: 'disputed' }, { status: 'booked', startTime: { $lte: new Date() } }] },
      ],
    }).session(dbSession);
    if (unfinished) {
      throw new AppError(409, 'A class of yours has started but is not closed yet. It must be marked complete, or its report decided, before you can delete your account.');
    }

    const swaps = await Swap.find({ members: userId, status: { $in: ['pending', 'active'] } }).select('_id').session(dbSession);
    const ids = swaps.map((swap) => swap._id);
    await Swap.updateMany({ _id: { $in: ids } }, { $set: { status: 'cancelled' } }, options);
    await cancelFutureClasses(ids, dbSession);

    await Message.deleteMany({ from: userId }, options);
    await Review.deleteMany({ reviewee: userId }, options);
    await EmailToken.deleteMany({ user: userId }, options);
    // Skills they added stay, because others may have chosen them, but without the name.
    await Skill.updateMany({ addedBy: userId }, { $unset: { addedBy: 1 } }, options);

    // Last, because the cancelled classes just gave held credits back.
    await User.updateOne(
      { _id: userId },
      {
        $set: {
          name: DELETED_NAME,
          email: `deleted-${userId}@deleted.invalid`, // frees the real address
          passwordHash: 'deleted', // no password can match this
          city: '',
          languages: [],
          teaches: [],
          wants: [],
          availability: [],
          credits: 0,
          heldCredits: 0,
          avgRating: 0,
        },
      },
      options,
    );
  });
}
