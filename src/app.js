const AUTHOR = 'asmat1k';

export function cors(req, res, next) {
  res.setHeader('X-Author', AUTHOR);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,OPTIONS,DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'x-test,ngrok-skip-browser-warning,Content-Type,Accept,Access-Control-Allow-Headers');
  next();
}

export function trailingSlash(req, res, next) {
  if (req.path.endsWith('/')) return next();
  const queryIndex = req.originalUrl.indexOf('?');
  const query = queryIndex === -1 ? '' : req.originalUrl.slice(queryIndex);
  res.redirect(308, `${req.path.replace(/^\/+/, '/')}/${query}`);
}

export default function createApp(express, bodyParser, createReadStream, crypto, http) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors);
  app.use(trailingSlash);

  function requestResource(req, res) {
    const addr = req.method === 'POST' ? req.body?.addr ?? req.query.addr : req.query.addr;
    const url = typeof addr === 'string' ? URL.parse(addr) : null;
    if (!url || url.protocol !== 'http:') {
      return res.status(400).type('text/plain').send('Expected an HTTP addr');
    }

    const upstream = http.get(url, response => {
      res.type('text/plain');
      response.on('error', () => res.destroy());
      response.pipe(res);
    });
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.status(502).type('text/plain').send('Unable to fetch resource');
    });
    res.on('close', () => upstream.destroy());
  }

  const routes = express.Router();
  routes.get('/login/', (req, res) => res.type('text/plain').send(AUTHOR));
  routes.get('/code/', (req, res, next) => {
    res.type('text/plain');
    createReadStream(decodeURIComponent(import.meta.url.substring(7)))
      .on('error', next)
      .pipe(res);
  });
  routes.get('/sha1/:input/', (req, res) => {
    res.type('text/plain').send(crypto.createHash('sha1').update(req.params.input).digest('hex'));
  });
  routes.get('/req/', requestResource);
  routes.post('/req/', bodyParser.urlencoded({ extended: false }), bodyParser.json(), requestResource);

  app.use('/api', routes);
  app.use(routes);
  app.all('/{*path}', (req, res) => res.type('text/plain').send(AUTHOR));
  return app;
}
