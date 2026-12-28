import { createGame } from '../lib/game.js';
import { post } from '../lib/http.js';

export const POST = post({ name: 'puzzles', max: 12, minutes: 10 }, (body, player) => createGame(player));
