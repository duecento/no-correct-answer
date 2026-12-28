import { answerQuestion } from '../lib/game.js';
import { post } from '../lib/http.js';

export const POST = post({ name: 'answers', max: 150, minutes: 5 }, (body) => answerQuestion(body));
