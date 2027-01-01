// Isolated PostgreSQL/WASM regression; no network or production credentials.
// Run: PGLITE_MODULE=/tmp/maeumondo-db-qa/node_modules/@electric-sql/pglite node scripts/qa/family-boundary.cjs
// Optional QA_RESULT_PATH writes JSON results. Install pinned PGlite 0.6.4 outside app dependencies.
const {PGlite}=require(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const fs=require('fs');const assert=require('assert/strict');
const path=require('path');
const root=path.resolve(__dirname,'../../supabase/migrations')+'/';
const read=n=>fs.readFileSync(root+n,'utf8');
const base=read('202612180001_family_invites.sql'), daily=read('202612180002_daily_questions.sql'), archive=read('202612200002_archived_family_read.sql');
const fn=(s,n)=>s.match(new RegExp('create (?:or replace )?function public\\.'+n+'\\([\\s\\S]*?\\$\\$;'))[0];
const uid=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const db=new PGlite(); let checks=0;const check=(a,b)=>{assert.deepEqual(a,b);checks++};
(async()=>{
await db.exec(`create role authenticated; create role anon; create schema auth; create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to authenticated,anon; create table families(id uuid,status text); create table family_members(family_id uuid,user_id uuid,left_at timestamptz);create table daily_questions(id uuid,family_id uuid);create table answers(id uuid,question_id uuid,family_id uuid,author_id uuid);create table answer_media(id uuid,answer_id uuid,family_id uuid,owner_id uuid);create table answer_reactions(id uuid,answer_id uuid,family_id uuid,actor_id uuid);create table answer_comments(id uuid,answer_id uuid,family_id uuid,author_id uuid);`);
for(const [s,n] of [[base,'is_active_family_member'],[daily,'both_answered'],[archive,'can_read_family_archive'],[archive,'archive_answer_visible']]){await db.exec(fn(s,n));await db.exec(`revoke all on function public.${n}(uuid) from public;grant execute on function public.${n}(uuid) to authenticated`)}
const tables=['families','family_members','daily_questions','answers','answer_media','answer_reactions','answer_comments'];
for(const t of tables)await db.exec(`alter table ${t} enable row level security; grant select on ${t} to authenticated`);
for(const sql of [...base.matchAll(/create policy[\s\S]*?;/g),...daily.matchAll(/create policy[\s\S]*?;/g),...archive.matchAll(/create policy[\s\S]*?;/g)].map(m=>m[0]))if((/for select/i.test(sql)||(/for insert/i.test(sql)&&/on public.answer_(reactions|comments)/.test(sql)))&&!sql.includes('storage.objects'))await db.exec(sql);
await db.exec('grant insert on answer_reactions,answer_comments to authenticated');
await db.exec(read('202612190001_harden_answer_reactions.sql'));
for(let f=1;f<=3;f++){
 await db.query('insert into families values($1,$2)',[uid(f),f===3?'closed':'connected']);
 for(let m=1;m<=2;m++)await db.query('insert into family_members values($1,$2,$3)',[uid(f),uid(f*10+m),f===3?'2026-01-01':null]);
 for(let n=0;n<=2;n++){
 const q=uid(f*100+n);await db.query('insert into daily_questions values($1,$2)',[q,uid(f)]);
 for(let a=1;a<=n;a++){
 const id=uid(f*1000+n*10+a);await db.query('insert into answers values($1,$2,$3,$4)',[id,q,uid(f),uid(f*10+a)]);
 await db.query('insert into answer_media values($1,$1,$2,$3)',[id,uid(f),uid(f*10+a)]);
 for(const t of ['answer_reactions','answer_comments'])await db.query(`insert into ${t}(id,answer_id,family_id) values($1,$1,$2)`,[id,uid(f)]);
 }
 }
}
const digest=async()=>{await db.exec('reset role');return Promise.all(tables.map(async t=>(await db.query(`select jsonb_agg(t order by t::text) v from ${t} t`)).rows[0].v))};
const beforeData=await digest();
async function as(user,role='authenticated'){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user?uid(user):'']);await db.exec(`set role ${role}`)}
async function helper(n,q){return (await db.query(`select ${n}($1::uuid) v`,[q===null?null:uid(q)])).rows[0].v}
await as(11);check(await helper('both_answered',202),true);check(await helper('archive_answer_visible',302),true);
const visible=async()=>{const out={};for(const t of tables.slice(2))out[t]=(await db.query(`select id from ${t} order by id`)).rows;return out};
async function writeChecks(){
 await as(11);
 for(const t of ['answer_reactions','answer_comments'])for(const [answer,family,allowed] of [[1022,1,true],[1011,1,false],[2022,2,false],[3022,3,false]]){
  await db.exec('begin');let code=null;
  try{await db.query(`insert into ${t}(id,answer_id,family_id,${t==='answer_reactions'?'actor_id':'author_id'}) values($1,$2,$3,$4)`,[uid(999999),uid(answer),uid(family),uid(11)])}catch(e){code=e.code}
  await db.exec('rollback');check(code,allowed?null:'42501');
 }
 await as(12);
 for(const t of ['answer_reactions','answer_comments']){
  await db.exec('begin');let code=null;try{await db.query(`insert into ${t}(id,answer_id,family_id,${t==='answer_reactions'?'actor_id':'author_id'}) values($1,$2,$3,$4)`,[uid(999998),uid(1011),uid(1),uid(12)])}catch(e){code=e.code}await db.exec('rollback');check(code,'42501');
 }
}
await writeChecks();
const beforeVisible={};for(const u of [11,12,21,22,31,32,99,null]){await as(u);beforeVisible[String(u)]=await visible()}
await db.exec('reset role');await db.exec(fs.readFileSync(root+'20270101100549_family_completion_membership.sql','utf8'));
await writeChecks();
for(const u of [11,12,21,22,31,32,99,null]){
 await as(u);check(await visible(),beforeVisible[String(u)]);
 for(let f=1;f<=3;f++)for(let n=0;n<=2;n++){
 check(await helper('both_answered',f*100+n),n===2&&f<3&&Math.floor((u||0)/10)===f);
 check(await helper('archive_answer_visible',f*100+n),n===2&&f===3&&Math.floor((u||0)/10)===3);
 }
 for(const q of [99999,null])for(const fn of ['both_answered','archive_answer_visible'])check(await helper(fn,q),false);
}
await as(11,'anon');for(const fn of ['both_answered','archive_answer_visible']){try{await helper(fn,102);throw Error('anon unexpected success')}catch(e){check(e.code,'42501')}}
await db.exec('reset role');await db.query('update family_members set left_at=now() where user_id=$1',[uid(11)]);await as(11);check(await helper('both_answered',102),false);await db.exec('reset role');await db.query('update family_members set left_at=null where user_id=$1',[uid(11)]);
check(await digest(),beforeData);
const version=(await db.query('select version()')).rows[0].version;
const result={passed:true,checks,version,pglite:'0.6.4',realRemoteCalls:0,scope:'synthetic minimal schema, original 4 helpers, SELECT and reaction/comment INSERT policies; mocked auth.uid; not Supabase Auth/API/Storage integration',limitations:'PG19 WASM; function owner postgres superuser/RLS bypass; tables RLS enabled not FORCE; remote PG17.12 vs local PG19; remote owner postgres bypassrls=true and FORCE=false match; auth.uid mocked',createdAt:new Date().toISOString()};if(process.env.QA_RESULT_PATH)fs.writeFileSync(process.env.QA_RESULT_PATH,JSON.stringify(result,null,2));console.log(JSON.stringify(result));await db.close();
})().catch(async e=>{console.error(e);await db.close();process.exitCode=1});
