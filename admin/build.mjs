import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs';

const manifest = {
  version: 2,
  layers: [{
    name: 'relay', target: 'COMPUTE', directory: 'server', entry: 'relay.mjs',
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
  routes: [{pattern:'^/.*$',layer:'relay',priority:0}]
};
mkdirSync('dist/.onreza',{recursive:true});
mkdirSync('dist/server',{recursive:true});
copyFileSync('relay.mjs','dist/server/relay.mjs');
writeFileSync('dist/.onreza/manifest.json', JSON.stringify(manifest,null,2));
