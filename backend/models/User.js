const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const achievementSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  unlocked: { type: Boolean, default: false },
  unlockedDate: { type: Date }
});

const gameSchema = new mongoose.Schema({
  opponent: { type: String, required: true },
  result: { type: String, enum: ['win', 'loss', 'draw'], required: true },
  ratingChange: { type: Number, default: 0 },
  date: { type: Date, default: Date.now },
  mode: { type: String },
  timeControl: { type: String },
  moves: [String]
});

const tournamentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  position: { type: String },
  participants: { type: Number },
  ratingChange: { type: Number, default: 0 },
  date: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  rating: {
    type: Number,
    default: 1200
  },
  profilePicture: {
    type: String,
    default: ''
  },
  bio: {
    type: String,
    maxlength: 200,
    default: ''
  },
  totalPlayTime: {
    type: Number, // en minutos
    default: 0
  },
  achievements: [achievementSchema],
  games: [gameSchema],
  tournaments: [tournamentSchema],
  favoriteOpenings: [{
    name: { type: String },
    games: { type: Number, default: 0 },
    winRate: { type: Number, default: 0 }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Método para comparar contraseñas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Middleware para hashear la contraseña antes de guardar
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para actualizar el tiempo de juego
userSchema.methods.updatePlayTime = function(minutes) {
  this.totalPlayTime += minutes;
  return this.save();
};

// Método para añadir un logro
userSchema.methods.unlockAchievement = function(achievementName) {
  const achievement = this.achievements.find(a => a.name === achievementName);
  if (achievement && !achievement.unlocked) {
    achievement.unlocked = true;
    achievement.unlockedDate = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Método para añadir una partida
userSchema.methods.addGame = function(gameData) {
  this.games.unshift(gameData); // Añadir al principio del array
  
  // Actualizar rating
  this.rating += gameData.ratingChange;
  
  // Actualizar estadísticas de apertura si se proporciona
  if (gameData.opening) {
    const openingIndex = this.favoriteOpenings.findIndex(o => o.name === gameData.opening);
    if (openingIndex >= 0) {
      this.favoriteOpenings[openingIndex].games += 1;
      // Recalcular win rate
      const openingGames = this.games.filter(g => g.opening === gameData.opening);
      const wins = openingGames.filter(g => g.result === 'win').length;
      this.favoriteOpenings[openingIndex].winRate = (wins / openingGames.length) * 100;
    } else {
      this.favoriteOpenings.push({
        name: gameData.opening,
        games: 1,
        winRate: gameData.result === 'win' ? 100 : 0
      });
    }
  }
  
  return this.save();
};

// Método para añadir un torneo
userSchema.methods.addTournament = function(tournamentData) {
  this.tournaments.unshift(tournamentData); // Añadir al principio del array
  
  // Actualizar rating
  this.rating += tournamentData.ratingChange;
  
  return this.save();
};

const User = mongoose.model('User', userSchema);

module.exports = User;