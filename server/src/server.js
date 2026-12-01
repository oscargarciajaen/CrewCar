import app from './app.js';
import { connect, port } from './config/index.js';

connect().then(() => {
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
});
