// Capstone, milestone 3: Docker and CI files.  Run from your project folder: node acceptance/m3.check.mjs
// This checks the files. It does NOT build the image or run the pipeline: do those yourself.
import fs from 'node:fs';

const problems = [];
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : (problems.push(`missing ${p}`), ''));
const need = (text, pattern, message) => { if (text && !pattern.test(text)) problems.push(message); };

const docker = read('Dockerfile');
need(docker, /^FROM\s+node:\d+/m, 'Dockerfile: pin a Node major version, e.g. FROM node:24-alpine');
need(docker, /npm ci/, 'Dockerfile: install with npm ci');
need(docker, /^USER\s+(?!root)\S+/m, 'Dockerfile: do not run as root (add USER node)');
need(docker, /^CMD\s/m, 'Dockerfile: add a CMD');
if (docker.indexOf('npm ci') > -1 && docker.search(/^COPY\s+\.\s/m) > -1 && docker.search(/^COPY\s+\.\s/m) < docker.indexOf('npm ci')) {
  problems.push('Dockerfile: copy package files and run npm ci BEFORE copying the source (layer caching)');
}

const ignore = read('.dockerignore');
need(ignore, /node_modules/, '.dockerignore: add node_modules');
need(ignore, /^\.env/m, '.dockerignore: add .env');
need(read('.gitignore'), /^\.env/m, '.gitignore: add .env');

const dir = '.github/workflows';
const flows = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)) : [];
if (!flows.length) problems.push(`missing a workflow in ${dir}`);
else {
  const text = flows.map((f) => read(`${dir}/${f}`)).join('\n');
  need(text, /actions\/checkout@v\d/, 'CI: check out the code');
  need(text, /actions\/setup-node@v\d/, 'CI: set up Node');
  need(text, /npm ci/, 'CI: install with npm ci');
  need(text, /npm (run )?test/, 'CI: run the tests');
  need(text, /pull_request/, 'CI: run on pull requests');
}

if (problems.length) {
  console.error(`NOT YET:\n - ${problems.join('\n - ')}`);
  process.exit(1);
}
console.log('OK: Docker and CI files look right (now build the image and watch the pipeline)');
