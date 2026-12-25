import { Message, Swap, User } from '../models/index.js';
import { pairKey } from '../models/Message.js';
import { AppError } from '../utils/AppError.js';

const HISTORY = 100; // messages shown in one conversation

// People can write to each other once they share a swap that everybody accepted.
const sharedSwap = (...members) => ({ members: { $all: members }, status: { $in: ['active', 'completed'] } });

const present = (message, me) => ({
  id: String(message._id),
  mine: String(message.from) === String(me),
  text: message.text,
  sentAt: message.createdAt,
});

export async function listChats(req, res) {
  const me = req.user._id;
  const [swaps, talks] = await Promise.all([
    Swap.find(sharedSwap(me)).select('members').lean(),
    Message.aggregate([
      { $match: { $or: [{ from: me }, { to: me }] } },
      { $sort: { _id: -1 } },
      {
        $group: {
          _id: '$pair',
          last: { $first: '$$ROOT' },
          unread: { $sum: { $cond: [{ $and: [{ $eq: ['$to', me] }, { $eq: ['$readAt', null] }] }, 1, 0] } },
        },
      },
    ]),
  ]);

  // Old conversations stay in the list, even after a swap was cancelled.
  const talkWith = new Map(talks.map((talk) => [String(talk.last.from.equals(me) ? talk.last.to : talk.last.from), talk]));
  const ids = new Set([...swaps.flatMap((swap) => swap.members.map(String)), ...talkWith.keys()]);
  ids.delete(String(me));

  const people = await User.find({ _id: { $in: [...ids] } }).select('name').lean();
  const chats = people.map((person) => {
    const talk = talkWith.get(String(person._id));
    return {
      person: { id: String(person._id), name: person.name },
      last: talk ? present(talk.last, me) : null,
      unread: talk?.unread ?? 0,
    };
  });
  chats.sort((a, b) => (b.last?.sentAt ?? 0) - (a.last?.sentAt ?? 0) || a.person.name.localeCompare(b.person.name));
  res.json({ chats });
}

export async function countUnread(req, res) {
  res.json({ count: await Message.countDocuments({ to: req.user._id, readAt: null }) });
}

export async function readChat(req, res) {
  const me = req.user._id;
  const other = req.params.id;
  const pair = pairKey(me, other);
  const [person, shares, newestFirst] = await Promise.all([
    User.findById(other).select('name isBlocked isDeleted').lean(),
    Swap.exists(sharedSwap(me, other)),
    Message.find({ pair }).sort({ _id: -1 }).limit(HISTORY).lean(),
  ]);
  // The same answer for a stranger and for an id that does not exist.
  if (!person || other === req.user.id || (!shares && newestFirst.length === 0)) throw new AppError(404, 'Chat not found');

  // Only what is sent now counts as read. A message that arrives in between stays unread.
  const unread = newestFirst.filter((message) => message.to.equals(me) && !message.readAt).map((message) => message._id);
  if (unread.length > 0) await Message.updateMany({ _id: { $in: unread } }, { $set: { readAt: new Date() } });

  res.json({
    person: { id: other, name: person.name, isDeleted: Boolean(person.isDeleted) },
    canSend: Boolean(shares) && !person.isBlocked,
    messages: newestFirst.reverse().map((message) => present(message, me)),
  });
}

export async function sendMessage(req, res) {
  const me = req.user._id;
  const other = req.params.id;
  const allowed =
    other !== req.user.id && (await Swap.exists(sharedSwap(me, other))) && (await User.exists({ _id: other, isBlocked: false }));
  if (!allowed) throw new AppError(403, 'You can only write to members of your active or completed swaps');
  const message = await Message.create({ pair: pairKey(me, other), from: me, to: other, text: req.body.text });
  res.status(201).json({ message: present(message, me) });
}
