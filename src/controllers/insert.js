import mongodb from 'mongodb';

const { MongoClient } = mongodb;

export async function insert(req, res) {
  const { login, password, URL: connectionString } = req.body ?? {};
  if ([login, password, connectionString].some(value => typeof value !== 'string')) {
    return res.status(400).type('text/plain').send('Expected login, password and URL');
  }

  try {
    const client = await MongoClient.connect(connectionString, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
    });
    try {
      await client.db().collection('users').insertOne({ login, password });
    } finally {
      await client.close();
    }
    return res.status(201).end();
  } catch {
    return res.status(502).type('text/plain').send('Unable to write to MongoDB');
  }
}
