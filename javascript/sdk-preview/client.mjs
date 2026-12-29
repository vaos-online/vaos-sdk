// Node-only engineering preview. No remote discovery, redirects or automatic retries.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { openSync, readSync, closeSync } from 'node:fs';

const MAX = 2 * 1024 * 1024;
const CANONICAL_SHA256 = 'f35fc250e7b1eed37e518e64c2e3f7ea6dd4bf5ddddc4324ff6dbe1857fc6d14';
export class SDKError extends Error {}
export class ContractError extends SDKError {}
export class HTTPStatusError extends SDKError {
  constructor(status) { super('runtime_http_status_' + status); this.status = status; }
}
export class ObservationUnavailable extends HTTPStatusError {}
const need = (ok, reason) => { if (!ok) throw new ContractError(reason); };
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const own = (v,k) => Object.hasOwn(v,k);
const int = v => typeof v === 'bigint' || Number.isSafeInteger(v);
const digest = v => typeof v === 'string' && v.length === 64 && /^[a-f0-9]{64}$/.test(v);
const keys = (v,expected) => object(v) && Object.keys(v).length === expected.length && expected.every(k=>own(v,k));

// Strict JSON codec: preserve integers beyond IEEE-754 safe range as bigint,
// reject duplicate keys, invalid UTF-8, nonfinite numbers and excessive nesting.
export function decodeJSON(input) {
  let s;
  try { s = typeof input === 'string' ? input : new TextDecoder('utf-8',{fatal:true}).decode(input); }
  catch { throw new ContractError('invalid_utf8'); }
  need(Buffer.byteLength(s)<=MAX,'json_too_large');
  let p=0;
  const ws=()=>{while(p<s.length && /[ \t\r\n]/.test(s[p]))p++;};
  function str(){
    const start=p++;
    while(p<s.length){
      const ch=s[p++];
      if(ch==='"'){try{return JSON.parse(s.slice(start,p));}catch{break;}}
      if(ch==='\\')p++;
    }
    throw new ContractError('invalid_json_string');
  }
  function value(depth,key){
    need(depth<=64,'json_depth');ws();
    const c=s[p];
    if(c==='"') return str();
    if(c==='{'){
      p++;ws();const out={};if(s[p]==='}'){p++;return out;}
      for(;;){
        ws();need(s[p]==='"','invalid_json_key');const k=str();
        need(!own(out,k),'duplicate_json_key');ws();need(s[p++]===':','invalid_json_colon');
        Object.defineProperty(out,k,{value:value(depth+1,k),enumerable:true,writable:true,configurable:true});
        ws();const sep=s[p++];if(sep==='}')return out;need(sep===',','invalid_json_object');
      }
    }
    if(c==='['){
      p++;ws();const out=[];if(s[p]===']'){p++;return out;}
      for(;;){out.push(value(depth+1));ws();const sep=s[p++];if(sep===']')return out;need(sep===',','invalid_json_array');}
    }
    for(const [token,v] of [['true',true],['false',false],['null',null]])if(s.startsWith(token,p)){p+=token.length;return v;}
    const match=/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;match.lastIndex=p;
    const m=match.exec(s);need(m,'invalid_json_value');p=match.lastIndex;
    const raw=m[0];
    if(!/[.eE]/.test(raw)){
      need(raw.length<=128,'integer_too_large');const n=BigInt(raw);
      return n>=BigInt(Number.MIN_SAFE_INTEGER)&&n<=BigInt(Number.MAX_SAFE_INTEGER)?Number(n):n;
    }
    need(!['sensor_timestamp_ns','qualified_candidates','index'].includes(key),'integer_token_required');
    const n=Number(raw);need(Number.isFinite(n)&&(!Number.isInteger(n)||Number.isSafeInteger(n)),'unsafe_json_number');return n;
  }
  const result=value(0);ws();need(p===s.length,'trailing_json_data');return result;
}
export function encodeJSON(input){
  const seen=new Set();
  function visit(v,depth){
    need(depth<=64,'json_depth');
    if(v===null || typeof v==='string' || typeof v==='boolean')return JSON.stringify(v);
    if(typeof v==='bigint'){const s=v.toString();need(s.length<=128,'integer_too_large');return s;}
    if(typeof v==='number'){need(Number.isFinite(v)&&(!Number.isInteger(v)||Number.isSafeInteger(v)),'unsafe_json_number');return JSON.stringify(v);}
    need(Array.isArray(v)||object(v),'invalid_request_json');
    need(!seen.has(v),'cyclic_json');seen.add(v);
    let out;
    if(Array.isArray(v)){
      need(Object.keys(v).length===v.length && [...v.keys()].every(i=>own(v,i)),'invalid_json_array');
      out='['+v.map(x=>visit(x,depth+1)).join(',')+']';
    } else {
      const descriptors=Object.getOwnPropertyDescriptors(v);
      need(Reflect.ownKeys(v).every(k=>typeof k==='string' && descriptors[k].enumerable && own(descriptors[k],'value')),'invalid_json_object');
      out='{'+Object.keys(v).map(k=>JSON.stringify(k)+':'+visit(descriptors[k].value,depth+1)).join(',')+'}';
    }
    seen.delete(v);need(Buffer.byteLength(out)<=MAX,'json_too_large');return out;
  }
  const result=visit(input,0);need(Buffer.byteLength(result)<=MAX,'json_too_large');return result;
}

// Bounded subset for the pinned local schemas only; never silently ignores
// unsupported validation keywords or resolves references.
const supported=new Set(['$schema','$id','title','description','$comment','type','properties','required','additionalProperties','items','const','enum','minimum','maximum','exclusiveMinimum','exclusiveMaximum','minItems','maxItems','minLength','maxLength','pattern','minProperties','maxProperties','default','examples']);
const types=new Set(['object','array','string','integer','number','boolean','null']);
function inspect(s,depth=0){
  need(object(s)&&depth<=32,'unsupported_schema');
  for(const k of Object.keys(s))need(supported.has(k),'unsupported_schema_keyword:'+k);
  if(own(s,'type'))need((Array.isArray(s.type)?s.type:[s.type]).every(t=>types.has(t)),'unsupported_schema_type');
  if(own(s,'properties')){need(object(s.properties),'invalid_schema_properties');for(const x of Object.values(s.properties))inspect(x,depth+1);}
  if(own(s,'items'))inspect(s.items,depth+1);
  if(own(s,'additionalProperties')){if(typeof s.additionalProperties!=='boolean')inspect(s.additionalProperties,depth+1);}
  if(own(s,'pattern'))new RegExp(s.pattern,'u');
}
const equal=(a,b)=>int(a)&&int(b)?BigInt(a)===BigInt(b):Object.is(a,b);
function matches(s,v){
  const type=t=>({object:()=>object(v),array:()=>Array.isArray(v),string:()=>typeof v==='string',integer:()=>int(v),number:()=>typeof v==='bigint'||typeof v==='number',boolean:()=>typeof v==='boolean',null:()=>v===null})[t]();
  if(own(s,'type')&&!(Array.isArray(s.type)?s.type:[s.type]).some(type))return false;
  if(own(s,'const')&&!equal(v,s.const))return false;
  if(own(s,'enum')&&!s.enum.some(x=>equal(v,x)))return false;
  if(typeof v==='number'||typeof v==='bigint'){
    for(const [k,op] of [['minimum',(a,b)=>a>=b],['maximum',(a,b)=>a<=b],['exclusiveMinimum',(a,b)=>a>b],['exclusiveMaximum',(a,b)=>a<b]])if(own(s,k)&&!op(v,s[k]))return false;
  }
  if(typeof v==='string'){
    const n=[...v].length;if(n<(s.minLength??0)||n>(s.maxLength??Infinity))return false;
    if(own(s,'pattern')&&!new RegExp(s.pattern,'u').test(v))return false;
  }
  if(Array.isArray(v)){
    if(v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))return false;
    if(s.items&&!v.every(x=>matches(s.items,x)))return false;
  }
  if(object(v)){
    const n=Object.keys(v).length;if(n<(s.minProperties??0)||n>(s.maxProperties??Infinity))return false;
    if(s.required&&!s.required.every(k=>own(v,k)))return false;
    for(const k of Object.keys(v)){
      if(s.properties&&own(s.properties,k)){if(!matches(s.properties[k],v[k]))return false;}
      else if(s.additionalProperties===false)return false;
      else if(object(s.additionalProperties)&&!matches(s.additionalProperties,v[k]))return false;
    }
  }
  return true;
}
function load(path,sha){
  need(digest(sha),'invalid_expected_schema_digest');
  let fd,data;try{fd=openSync(path,'r');const b=Buffer.alloc(MAX+1);let n=0,r;while(n<b.length&&(r=readSync(fd,b,n,b.length-n,null))>0)n+=r;data=b.subarray(0,n);}
  catch{throw new ContractError('schema_unavailable');}finally{if(fd!==undefined)closeSync(fd);}
  need(data.length<=MAX&&createHash('sha256').update(data).digest('hex')===sha,'schema_digest_mismatch');
  const schema=decodeJSON(data);inspect(schema);return schema;
}
export class ContractBundle {
  #canonical; #request; #receipt;
  constructor({canonicalPath,requestPath,requestSha256,receiptPath,receiptSha256}){
    this.#canonical=load(canonicalPath,CANONICAL_SHA256);this.#request=load(requestPath,requestSha256);this.#receipt=load(receiptPath,receiptSha256);
  }
  validateScene(scene){need(object(scene)&&matches(this.#canonical,scene),'invalid_canonical_scene');}
  validateCandidates(records){
    need(Array.isArray(records)&&records.length>=1&&records.length<=64&&matches(this.#request,{records}),'invalid_candidate_request');
    const last=new Map(),models=new Map();
    for(const a of records){
      need(keys(a,['scene','evidence']),'invalid_candidate_record');this.validateScene(a.scene);
      const e=a.evidence,c=a.scene.camera_id,t=e.sensor_timestamp_ns;
      need(keys(e,['sensor_timestamp_ns','image_sha256','model_sha256','qualified_candidates','provenance_authenticated']),'invalid_evidence_fields');
      need(typeof c==='string'&&c.length>0&&int(t)&&t>0&&int(e.qualified_candidates)&&e.qualified_candidates>=0&&e.provenance_authenticated===false&&digest(e.image_sha256)&&digest(e.model_sha256),'invalid_candidate_evidence');
      need(!last.has(c)||t>last.get(c),'reversed_batch_timestamp');need(!models.has(c)||models.get(c)===e.model_sha256,'batch_model_changed');
      last.set(c,t);models.set(c,e.model_sha256);
    }
  }
  validateReceipt(records,r){
    need(object(r)&&matches(this.#receipt,r),'invalid_candidate_receipt_schema');
    for(const [k,v] of Object.entries({schema:'vaos-runtime-candidate-observation-v1',qualification:'candidate_only',ordering_scope:'runtime_process_session',ostval_temporal_validation:'not_established'}))need(r[k]===v,'invalid_receipt_'+k);
    for(const k of ['validated_belief','temporal_memory_committed','action_authorized','persistent_replay_protection','physical_qualification_granted','customer_release_authorized'])need(r[k]===false,'invalid_candidate_authority_'+k);
    need(digest(r.sequence_fingerprint)&&Array.isArray(r.records)&&r.records.length===records.length,'candidate_receipt_count_or_fingerprint');
    for(const [i,a] of records.entries()){
      const b=r.records[i];need(object(b)&&int(b.index)&&equal(b.index,i+1)&&b.camera_id===a.scene.camera_id&&int(b.sensor_timestamp_ns)&&digest(b.candidate_fingerprint),'candidate_receipt_order_or_identity');
      for(const k of ['sensor_timestamp_ns','image_sha256','model_sha256'])need(equal(b[k],a.evidence[k]),'candidate_receipt_identity_mismatch');
      need(b.candidate_status==='needs_evidence'&&b.decision_intent==='request_more_evidence'&&b.action_type==='hold'&&b.validated_belief===false&&b.memory_commit_authorized===false,'candidate_receipt_overclaim');
    }
  }
}
const transport = new WeakMap();
class Profile {
  #port;#timeout;
  constructor(baseUrl,{timeout=5000}={}){
    const m=typeof baseUrl==='string'&&/^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/?$/.exec(baseUrl);
    need(m&&Number(m[1])<=65535&&m[0]===baseUrl,'engineering_loopback_origin_required');
    need(Number.isSafeInteger(timeout)&&timeout>0&&timeout<=60000,'invalid_timeout');
    this.#port=Number(m[1]);this.#timeout=timeout;transport.set(this,this.#call.bind(this));
  }
  #call(method,path,body){
    const data=body===undefined?null:Buffer.from(encodeJSON(body));
    const headers={Accept:'application/json',Connection:'close'};
    if(data){headers['Content-Type']='application/json';headers['Content-Length']=data.length;}
    return new Promise((resolve,reject)=>{
      let timer;const fail=e=>{clearTimeout(timer);reject(e);};
      const req=http.request({hostname:'127.0.0.1',family:4,port:this.#port,method,path,headers,agent:false},res=>{
        if(res.statusCode!==200){fail(new HTTPStatusError(res.statusCode));res.destroy();return;}
        if((res.headers['content-type']??'').split(';')[0].trim().toLowerCase()!=='application/json'){fail(new ContractError('unexpected_content_type'));res.destroy();return;}
        const chunks=[];let n=0;
        res.on('data',c=>{n+=c.length;if(n>MAX){fail(new ContractError('response_too_large'));res.destroy();}else chunks.push(c);});
        res.on('error',()=>fail(new SDKError('runtime_transport_failed')));
        res.on('aborted',()=>fail(new SDKError('runtime_transport_failed')));
        res.on('end',()=>{try{const v=decodeJSON(Buffer.concat(chunks));need(object(v),'response_not_object');clearTimeout(timer);resolve(v);}catch(e){fail(e);}});
      });
      req.on('error',()=>fail(new SDKError('runtime_transport_failed')));
      timer=setTimeout(()=>{fail(new SDKError('runtime_timeout'));req.destroy();},this.#timeout);
      req.end(data??undefined);
    });
  }
  health(){return transport.get(this)('GET','/health');}
}
const opted=o=>need(o?.allowWrite===true,'explicit_write_opt_in_required');
export class HubClient extends Profile {
  async latest(cameraId){
    need(typeof cameraId==='string'&&cameraId.length>0&&cameraId.length<=256,'invalid_camera_id');
    let result;try{result=await transport.get(this)('GET','/latest?'+new URLSearchParams({cam_id:cameraId}));}
    catch(e){if(e instanceof HTTPStatusError&&e.status===404)throw new ObservationUnavailable(404);throw e;}
    need(result.camera_id===cameraId,'latest_camera_mismatch');return result;
  }
  async ingestScene(payload,options){opted(options);need(object(payload)&&Object.keys(payload).length>0,'invalid_hub_payload');return transport.get(this)('POST','/ingest/scene',{payload});}
}
export class PortableClient extends Profile {
  #contracts;
  constructor(url,options={}){super(url,options);need(options.contracts instanceof ContractBundle,'trusted_contract_bundle_required');this.#contracts=options.contracts;}
  async ingestCanonicalScene(scene,options){opted(options);const snapshot=decodeJSON(encodeJSON(scene));this.#contracts.validateScene(snapshot);return transport.get(this)('POST','/ingest',snapshot);}
}
export class CandidateClient extends Profile {
  #contracts;
  constructor(url,options={}){super(url,options);need(options.contracts instanceof ContractBundle,'trusted_contract_bundle_required');this.#contracts=options.contracts;}
  async submitCandidates(records,options){opted(options);const snapshot=decodeJSON(encodeJSON(records));this.#contracts.validateCandidates(snapshot);const result=await transport.get(this)('POST','/observations/candidates',{records:snapshot});this.#contracts.validateReceipt(snapshot,result);return result;}
}
