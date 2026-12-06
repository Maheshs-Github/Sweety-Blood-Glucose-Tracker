const app = require('./app');
const env = require('./config/env');

app.listen(env.PORT, () => {
  console.log(`Sweety server listening on http://localhost:${env.PORT}`);
});

