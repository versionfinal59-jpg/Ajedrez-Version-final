const express = require('express');
const router = express.Router();
const tournamentController = require('../controllers/tournamentController');

router.post('/create', tournamentController.createTournament);
router.get('/:id', tournamentController.getTournament);
router.post('/:id/join', tournamentController.joinTournament);
router.get('/:id/standings', tournamentController.getStandings);

module.exports = router;
