// 개발 전용 실측 도구. 사용자가 승인한 측정 답변/사진을 준비하며 URL·토큰은 출력하지 않는다.
import { createElement, useState } from 'react';
import { Redirect } from 'expo-router';
import { ScrollView, Text, Pressable } from 'react-native';
import { client } from '@/lib/auth';
export default function MediaBenchmark() {
  const [busy,setBusy]=useState(false), [report,setReport]=useState('같은 실제 사진 경로로 개별 병렬 요청과 일괄 요청을 비교합니다. 준비 실행 각 1회 후 순서를 교차해 10쌍 측정합니다. 사진 다운로드 시간은 제외합니다.');
  const [uploaded,setUploaded]=useState<string[]>([]);
  async function upload(files: FileList | null) {
    if(!client || !files?.length || busy) return;
    setBusy(true);
    try {
      const {data:auth}=await client.auth.getUser();
      if(!auth.user) throw new Error('로그인이 필요합니다.');
      const {data:answers,error}=await client.from('answers').select('id,family_id').eq('author_id',auth.user.id).limit(1);
      if(error) throw new Error('본인 답변 조회 실패');
      if(!answers?.length) {
        const {data:q,error:qe}=await client.rpc('get_today_question');
        if(qe || !q?.id) throw new Error('측정 답변 생성 불가: 연결된 가족과 오늘의 질문이 필요합니다.');
        const {data:created,error:ce}=await client.from('answers').insert({question_id:q.id,family_id:q.family_id,author_id:auth.user.id,content:'[성능 측정용] 사진 URL 발급 시간 비교를 위해 생성한 답변입니다.'}).select('id,family_id').single();
        if(ce || !created) throw new Error('측정 답변 생성 실패: 기존 답변은 변경하지 않았습니다.');
        answers.push(created);
      }
      const paths:string[]=[];
      for(const file of Array.from(files)) {
        const path=`${answers[0].family_id}/${answers[0].id}/benchmark-${crypto.randomUUID()}.${file.type==='image/png'?'png':'jpg'}`;
        const {error}=await client.storage.from('answer-media').upload(path,file,{contentType:file.type,upsert:false});
        if(error) throw new Error('비공개 측정 사진 업로드 실패');
        paths.push(path); setUploaded([...paths]);
      }
      setReport(`비공개 측정 사진 ${paths.length}장 준비 완료. 문답 첨부 목록에는 등록하지 않았습니다.`);
    }catch(e){setReport(e instanceof Error?e.message:'업로드 실패');}finally{setBusy(false);}
  }
  if (!__DEV__) return <Redirect href="/home"/>;
  async function run() {
    if (!client || busy) return;
    setBusy(true);
    try {
      const {data:auth,error:authError}=await client.auth.getUser();
      if(authError || !auth.user) throw new Error('로그인이 필요합니다. localhost:8081에서 로그인 후 다시 실행하세요.');
      const {data,error}=await client.from('answer_media').select('storage_path').eq('kind','photo').order('id').limit(100);
      if(error) throw new Error('사진 목록 조회 실패');
      const paths=uploaded.length?uploaded:(data||[]).map(row=>row.storage_path);
      if(!paths.length) throw new Error('현재 계정에서 조회할 수 있는 사진이 없습니다.');
      const storage=client.storage.from('answer-media');
      async function measure(batch:boolean) {
        const start=performance.now();
        if(batch) {
          const {data,error}=await storage.createSignedUrls(paths,3600);
          const byPath=new Map((data||[]).map(item=>[item.path,item]));
          if(error || paths.some(path=>!byPath.get(path)?.signedUrl || byPath.get(path)?.error)) throw new Error('일괄 발급 실패: 결과 폐기');
        } else {
          await Promise.all(paths.map(async path=>{const {data,error}=await storage.createSignedUrl(path,3600);if(error || !data?.signedUrl) throw new Error('개별 발급 실패: 결과 폐기');}));
        }
        return +(performance.now()-start).toFixed(2);
      }
      setReport(`실제 사진 ${paths.length}장 · 준비 실행 중`);
      await measure(false); await measure(true);
      const pairs:{order:string;beforeMs:number;afterMs:number}[]=[];
      for(let i=0;i<10;i++) {
        setReport(`실제 사진 ${paths.length}장 · ${i+1}/10쌍 측정 중`);
        let beforeMs:number,afterMs:number;
        if(i%2===0){beforeMs=await measure(false);afterMs=await measure(true);}
        else{afterMs=await measure(true);beforeMs=await measure(false);}
        pairs.push({order:i%2===0?'before-after':'after-before',beforeMs,afterMs});
      }
      function median(values:number[]){const a=[...values].sort((a,b)=>a-b);return (a[4]+a[5])/2;}
      const before=median(pairs.map(p=>p.beforeMs)),after=median(pairs.map(p=>p.afterMs));
      setReport(JSON.stringify({measuredAt:new Date().toISOString(),scope:'실제 Supabase URL 발급 및 경로 매칭; DB 조회·이미지 다운로드·렌더링 제외',photoCount:paths.length,uniquePaths:new Set(paths).size,repetitions:10,warmupEach:1,beforeRequests:paths.length,afterRequests:1,beforeMedianMs:before,afterMedianMs:after,savedMs:+(before-after).toFixed(2),reductionPercent:+((before-after)/before*100).toFixed(2),pairs},null,2));
    }catch(e){setReport(e instanceof Error?e.message:'측정 실패');}finally{setBusy(false);}
  }
  return <ScrollView contentContainerStyle={{padding:24,gap:20}}><Text style={{fontSize:24}}>사진 URL 전후 실측</Text>{createElement('input',{type:'file',accept:'image/png,image/jpeg',multiple:true,disabled:busy,onChange:(event:any)=>void upload(event.target.files),'aria-label':'측정 사진 선택'})}<Pressable accessibilityRole="button" disabled={busy} onPress={run} style={{padding:16,backgroundColor:'#FA7959'}}><Text>{busy?'측정 중':'실측 시작'}</Text></Pressable><Text selectable>{report}</Text></ScrollView>;
}
