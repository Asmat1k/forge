import { sample } from '../controllers/sample.js';
import { promise } from '../controllers/promise.js';
import { zipper } from '../controllers/zipper.js';
import { decypher } from '../controllers/decypher.js';
import { size2json } from '../controllers/size2json.js';
import { insert } from '../controllers/insert.js';
import { testPage } from '../controllers/test.js';
import { AUTHOR } from '../constants.js';

const moscowHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function createRoutes(express, bodyParser) {
  const routes = express.Router();

  routes.all('/result4/', async (req, res) => {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    req.setEncoding('utf8');
    let body = '';
    for await (const chunk of req) body += chunk;
    res.json({
      message: AUTHOR,
      'x-result': req.get('x-test') ?? '',
      'x-body': body,
    });
  });

  routes.get('/login/', (req, res) => res.type('text/plain').send(AUTHOR));
  routes.get('/test/', testPage);
  routes.post('/insert/', bodyParser.urlencoded({ extended: false }), insert);
  routes.get('/hour/', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/plain').send(moscowHour.format(new Date()));
  });
  routes.get('/sample/', (req, res) => res.type('text/plain').send(sample.toString()));
  routes.get('/promise/', (req, res) => res.type('text/plain').send(promise.toString()));
  routes.post('/zipper/', zipper);
  routes.post('/decypher/', decypher);
  routes.post('/size2json/', size2json);

  return routes;
}
