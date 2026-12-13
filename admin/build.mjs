import {readFileSync,mkdirSync,copyFileSync,writeFileSync} from 'node:fs';

const manifest = {
  version: 2,
  layers: [{
    name: 'server', target: 'COMPUTE', directory: 'server', entry: 'relay.mjs',
    runtime: {
      network: {
        schemaVersion: 'COMPUTE_NETWORK_V1',
        exposure: 'PUBLIC',
        ports: [{name:'http',protocol:'http',port:3000,binding:'primary'}],
        readiness: {protocol:'tcp',port:'http'},
        allowFrom: []
      }
    }
  }],
  routes: [{pattern:'^/.*$',layer:'server',priority:0}]
};
mkdirSync('dist/.onreza',{recursive:true});
mkdirSync('dist/server',{recursive:true});
copyFileSync('relay.mjs','dist/server/relay.mjs');
writeFileSync('dist/.onreza/manifest.json', JSON.stringify(manifest,null,2));

// Validate the packaged entry before the platform receives the deployment.
const output = JSON.parse(readFileSync('dist/.onreza/manifest.json', 'utf8'));
const server = output.layers.find(layer => layer.target === 'COMPUTE' && layer.name === 'server');
if (!server || output.routes[0].layer !== server.name) throw Error('Missing primary server route');
const entry = 'dist/' + server.directory + '/' + server.entry;
if (!readFileSync(entry).equals(readFileSync('relay.mjs'))) {
  throw Error('Packaged relay does not match the source');
}
console.log('Verified ONREZA Compute entry:', entry, 'Build Node:', process.version);
