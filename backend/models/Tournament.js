const mongoose = require('mongoose');

const TournamentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  games: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Game' }],
  standings: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, points: Number }],
  type: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Tournament', TournamentSchema);
