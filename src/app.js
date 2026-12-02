const login = 'asmat1k';

export default function createApp(express, bodyParser, createReadStream, crypto, http) {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,OPTIONS,DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, ngrok-skip-browser-warning');

    if (req.path.endsWith('/')) return next();

    const queryIndex = req.originalUrl.indexOf('?');
    const query = queryIndex === -1 ? '' : req.originalUrl.slice(queryIndex);
    return res.redirect(308, `${req.path.replace(/^\/+/, '/')}/${query}`);
  });

  app.get('/login/', (req, res) => res.type('text/plain').send(login));

  app.get('/code/', (req, res, next) => {
    res.type('text/plain');
    createReadStream(decodeURIComponent(import.meta.url.substring(7)))
      .on('error', next)
      .pipe(res);
  });

  app.get('/sha1/:input/', (req, res) => {
    const hash = crypto.createHash('sha1').update(req.params.input).digest('hex');
    res.type('text/plain').send(hash);
  });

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

  app.get('/req/', requestResource);
  app.post('/req/', bodyParser.urlencoded({ extended: false }), bodyParser.json(), requestResource);
  app.all('/{*path}', (req, res) => res.type('text/plain').send(login));

  return app;
}
