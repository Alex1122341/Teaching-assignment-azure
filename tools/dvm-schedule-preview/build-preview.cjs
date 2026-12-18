'use strict';
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {join,dirname,resolve}=require('node:path');
const output=resolve(process.argv[2]||'/tmp/paws-217-preview.html');
const read=file=>readFileSync(join(__dirname,file),'utf8');
const engine=read('working.cjs').replace(/^module\.exports=.*$/m,'');
const html=read('site/index.html').replace('/* __PAWS_TEST_ENGINE__ */',()=>engine).replace('/* __PAWS_TEST_UI__ */',()=>read('site/ui.js'));
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,html);console.log(output);
