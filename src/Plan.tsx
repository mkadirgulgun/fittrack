import {useState} from 'react'
import type {Workout} from './db'
export function today(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const machine='Dynamic 1001', band='Direnç bandı'
const moves=[
 ['Göğüs presi',machine,'Göğüs','Sırtını yasla. Tutacakları göğüs hizasından ileri it, kontrollü dön.'],
 ['Üstten çekiş',machine,'Sırt','Barı ensene indirmeden üst göğsüne doğru çek.'],
 ['Oturarak kürek',machine,'Sırt','Alt makarada tutacağı karnına çek. Gövdeni sallama.'],
 ['Kabloyla kol bükme',machine,'Ön kol','Alt makarada dirseklerini yanında tutarak barı kaldır.'],
 ['Triceps itişi',machine,'Arka kol','Üst makarada dirseklerini gövdene yakın tutup barı aşağı it.'],
 ['Bacak açma',machine,'Ön bacak','Dizlerini makinenin dönme eksenine hizala. Pedi kontrollü kaldır ve indir.'],
 ['Butterfly',machine,'Göğüs','Sırtını yasla, kolları önde birleştir. Omuzlarını geriye zorlama.'],
 ['Bant açışı',band,'Arka omuz','Uzun bandı göğüs hizasında iki elle tutup kollarını yanlara aç.'],
 ['Bantlı köprü',band,'Kalça','Mini bandı dizlerinin üstüne yerleştir. Sırtüstü yatıp kalçanı kaldır.'],
 ['Yana adım',band,'Kalça','Mini bandı dizlerinin üzerine tak. Dizlerini hafif büküp iki yöne küçük adımlar at. Tekrarı her yön için say.'],
 ['Bantlı squat',band,'Bacak','Mini bandı dizlerinin üzerine tak. Kalçanı geriye ver, dizlerini ayak yönünde tut.'],
 ['Bantlı kol bükme',band,'Ön kol','Uzun bandın ortasına bas. Uçları tutup dirsekleri sabit tutarak kaldır.'],
 ['Dead bug','Vücut ağırlığı','Karın','Sırtüstü yat. Belini sabit tutarak karşı kol ve bacağı sırayla uzat.'],
 ['Sandalyeye squat','Vücut ağırlığı','Bacak','Sabit bir sandalyeye kontrollü oturup kalk.'],
 ['Tempolu yürüyüş','Kardiyo','Süre','Konuşabileceğin bir tempoda yürü.']
]
const days=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar']
const split=['Üst vücut A','Alt vücut A + karın','Kardiyo','Üst vücut B','Alt vücut B + karın','Yürüyüş','Dinlenme']
const plans=[[0,1,7,4],[13,5,8,12],[14],[2,6,3,7],[10,5,9,12],[14],[]]
export function summary(w:Workout){return w.minutes?w.minutes+' dk':[w.band|| (w.weight?w.weight+' kg':''),w.sets+' × '+w.reps].filter(Boolean).join(' · ')}
export default function Plan({logs,save,remove,person}:{logs:Workout[],save:(w:Workout)=>Promise<void>,remove:(id:number)=>Promise<void>,person:string}){
 const [date,setDate]=useState(today),[filter,setFilter]=useState('Plan'),[name,choose]=useState(''),[busy,setBusy]=useState(false),[error,msg]=useState('')
 const day=(new Date(date+'T12:00').getDay()+6)%7
 const options=filter==='Plan'?plans[day]||[]:moves.map((_,i)=>i).filter(i=>filter==='Tümü'||moves[i][1]===filter)
 const move=moves.find(m=>m[0]===name),last=logs.find(w=>w.name===name&&w.date<=date)
 return <><section className="card form-card">
 <label>Antrenman günü<input required type="date" value={date} onChange={e=>{setDate(e.target.value);choose('')}}/></label>
 {date&&<h2>{days[day]} · {split[day]}</h2>}
 <div className="filters">{['Plan',machine,band,'Tümü'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
 {filter==='Plan'&&!options.length&&date&&<p>Bugün dinlenme günü.</p>}
 {options.map(i=>{const [n,gear,area,tip]=moves[i];return <details key={i}><summary>{logs.some(l=>l.date===date&&l.name===n)?'✓ ':''}{n}<small>{gear} · {area}</small></summary><p>{tip}</p><button className="primary" onClick={()=>{choose(n);document.getElementById('log')?.scrollIntoView()}}>Hareketi seç</button></details>})}
 </section>
 <form id="log" key={name+date} className="card form-card" onSubmit={async e=>{
 e.preventDefault();const form=e.currentTarget,d=new FormData(form),n=String(d.get('exercise')).trim()
 if(!n||!date){msg('Tarih ve hareket seç.');return}
 setBusy(true);msg('')
 try{await save({date,name:n,weight:Number(d.get('kg')),sets:Number(d.get('sets')),reps:Number(d.get('reps')),band:String(d.get('band')||''),minutes:Number(d.get('minutes')),note:String(d.get('note')||'')});form.reset()}catch{msg('Kayıt yapılamadı. Depolama alanını kontrol et.')}finally{setBusy(false)}
 }}>
 <h2>{person} · Hareket kaydı</h2>
 {move?<><strong>{name}</strong><input type="hidden" name="exercise" value={name}/><button type="button" className="text-btn" onClick={()=>choose('')}>Özel hareket</button></>:<label>Hareket adı<input name="exercise" required/></label>}
 {last&&<p>Son kayıt · {last.date} · {summary(last)}</p>}
 {move?.[1]==='Kardiyo'?<label>Süre (dk)<input type="number" name="minutes" min="1" required/></label>:<>
 {move?.[1]===band?<label>Bant rengi veya direnç<input name="band" placeholder="Örn. kırmızı, orta" required/></label>:move?.[1]!=='Vücut ağırlığı'&&<label>Ağırlık (kg)<input type="number" min="0" step="any" name="kg"/></label>}
 <div className="fields"><label>Set<input type="number" name="sets" required min="1"/></label><label>Tekrar<input type="number" name="reps" required min="1"/></label></div></>}
 <label>Not<textarea name="note"/></label>{error}<button className="primary" disabled={busy||!date}>Antrenmanı kaydet</button></form>
 <h2>Geçmiş kayıtlar</h2>{logs.map(w=><div className="card record" key={w.id}><div><b>{w.name}</b><span>{w.date} · {summary(w)}</span>{w.note&&<span>{w.note}</span>}</div><button className="icon-btn danger" onClick={()=>confirm('Bu hareket kaydı silinsin mi?')&&remove(w.id!)}>Sil</button></div>)}</>
}
