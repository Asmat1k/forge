import express from 'express';
import bodyParser from 'body-parser';
import { createReadStream } from 'node:fs';
import crypto from 'node:crypto';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import createApp, { cors, trailingSlash } from './app.js';
import { createRoutes } from './routes/index.js';

export const app = express();
const routes = createRoutes(express, bodyParser);

app.disable('x-powered-by');
app.use(cors);
app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
app.use((req, res, next) => {
  if (['GET', 'HEAD'].includes(req.method) && ['/login', '/hour'].includes(req.path)) {
    return routes(req, res, next);
  }
  return trailingSlash(req, res, next);
});
app.use('/api', routes);
app.use(routes);
app.use(createApp(express, bodyParser, createReadStream, crypto, http));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
