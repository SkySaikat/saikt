import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {structuredData} from './generate-seo.js';
import {projects} from '../src/data.js';
import {faqs} from '../src/faq-data.js';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const graph=structuredData()['@graph'];

test('every image in the page has descriptive alt text',()=>{
  const images=html.match(/<img\b[^>]*>/g);
  assert.ok(images.length>=projects.length);
  for(const image of images)assert.match(image,/\balt="[^"]{8,}"/,image);
});

test('schema references resolve and its images exist',()=>{
  const ids=new Set(graph.map(node=>node['@id'])), site='https://saikatchowdhury.com/';
  assert.equal(ids.size,graph.length);
  const walk=value=>{
    if(Array.isArray(value))return value.forEach(walk);
    if(!value||typeof value!=='object')return;
    const keys=Object.keys(value);
    if(keys.length===1&&keys[0]==='@id')assert.ok(ids.has(value['@id']),value['@id']);
    if(value['@type']==='ImageObject')assert.ok(existsSync(new URL('../public/'+value.url.slice(site.length),import.meta.url)),value.url);
    Object.values(value).forEach(walk);
  };
  walk(graph);
});

test('schema questions match the visible questions, and the page holds the current schema',()=>{
  const page=graph.find(node=>node['@type']==='FAQPage');
  assert.deepEqual(page.mainEntity.map(q=>[q.name,q.acceptedAnswer.text]),faqs.map(f=>[f.question,f.answer]));
  const published=JSON.parse(html.match(/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(published,JSON.parse(JSON.stringify(structuredData())));
});
