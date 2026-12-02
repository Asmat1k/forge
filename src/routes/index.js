import { sample } from '../controllers/sample.js';
import { promise } from '../controllers/promise.js';
import { zipper } from '../controllers/zipper.js';
import { decypher } from '../controllers/decypher.js';
import { size2json } from '../controllers/size2json.js';
import { requestResource } from '../controllers/req.js';
import { insert } from '../controllers/insert.js';
import { renderTemplate } from '../controllers/render.js';
import { testPage } from '../controllers/test.js';
import { AUTHOR } from '../constants.js';

const moscowHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function createRoutes(express, bodyParser, createReadStream, crypto, http, codePath) {
  const routes = express.Router();

  routes.all('/result4/', async (req, res) => {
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
  routes.get('/id/:id/', async (req, res) => {
    const id = encodeURIComponent(req.params.id);
    try {
      const response = await fetch(`https://nd.kodaktor.ru/users/${id}`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return res.sendStatus(response.status === 404 ? 404 : 502);

      const user = await response.json();
      if (typeof user?.login !== 'string') return res.sendStatus(502);
      return res.type('text/plain').send(user.login);
    } catch {
      return res.sendStatus(502);
    }
  });
  routes.get('/test/', testPage);
  routes.post('/render/', bodyParser.json({ strict: false }), renderTemplate);
  routes.post('/insert/', bodyParser.urlencoded({ extended: false }), insert);
  routes.get('/hour/', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/plain').send(moscowHour.format(new Date()));
  });
  routes.get('/code/', (req, res, next) => {
    res.type('text/plain');
    createReadStream(codePath)
      .on('error', next)
      .pipe(res);
  });
  routes.get('/sha1/:input/', (req, res) => {
    res.type('text/plain')
      .send(crypto.createHash('sha1')
      .update(req.params.input)
      .digest('hex'));
  });
  routes.get('/req/', (req, res) => requestResource(req, res, http));
  routes.post('/req/', bodyParser.urlencoded({ extended: false }), bodyParser.json(), (req, res) => requestResource(req, res, http));
  routes.get('/sample/', (req, res) => res.type('text/plain').send(sample.toString()));
  routes.get('/promise/', (req, res) => res.type('text/plain').send(promise.toString()));
  routes.post('/zipper/', zipper);
  routes.post('/decypher/', decypher);
  routes.post('/size2json/', size2json);

  return routes;
}
