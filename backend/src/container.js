// El volumen montado en ejecución puede pertenecer a root.
const fs = require('node:fs');
if (process.getuid() === 0) {
  fs.chownSync('uploads', 1000, 1000);
  process.setgroups([]);
  process.setgid('node');
  process.setuid('node');
}
fs.accessSync('uploads', fs.constants.W_OK);
require('./server');
