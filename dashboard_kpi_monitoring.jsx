import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";

// ─── INITIAL DATA ───────────────────────────────────────────────────────────
const INIT_PROJECTS = [
  { id:1, name:"Irigasi Ciliwung",        company:"PT. XYZ", client:"Kemen PU",       kpi:{progres:75,kualitas:68,koordinasi:72,kepuasan:80} },
  { id:2, name:"Drainase Kota Bandung",   company:"PT. XYZ", client:"Pemkot Bandung", kpi:{progres:45,kualitas:55,koordinasi:40,kepuasan:50} },
  { id:3, name:"Normalisasi Sungai Bekasi",company:"PT. XYZ",client:"BBWS",           kpi:{progres:82,kualitas:78,koordinasi:85,kepuasan:88} },
  { id:4, name:"Jembatan Tol Serpong",    company:"PT. XYZ", client:"PT Jasa Marga",  kpi:{progres:60,kualitas:65,koordinasi:58,kepuasan:62} },
  { id:5, name:"Pengendalian Banjir Karawang",company:"PT. XYZ",client:"BBWS Citarum",kpi:{progres:35,kualitas:40,koordinasi:38,kepuasan:42} },
];
const INIT_WEIGHTS = { progres:0.35, kualitas:0.30, koordinasi:0.20, kepuasan:0.15 };

// ─── TOPSIS ────────────────────────────────────────────────────────────────
function calcTOPSIS(projects, weights) {
  if (!projects.length) return [];
  const keys = ["progres","kualitas","koordinasi","kepuasan"];
  const w = keys.map(k => weights[k]);
  const mat = projects.map(p => keys.map(k => p.kpi[k]));
  const norms = keys.map((_,j) => Math.sqrt(mat.reduce((s,r) => s + r[j]**2, 0)));
  const wmat = mat.map(r => r.map((v,j) => norms[j] > 0 ? (v/norms[j])*w[j] : 0));
  const best = keys.map((_,j) => Math.max(...wmat.map(r => r[j])));
  const worst = keys.map((_,j) => Math.min(...wmat.map(r => r[j])));
  return wmat.map((r,i) => {
    const dB = Math.sqrt(r.reduce((s,v,j) => s+(v-best[j])**2, 0));
    const dW = Math.sqrt(r.reduce((s,v,j) => s+(v-worst[j])**2, 0));
    const score = (dB+dW) > 0 ? dW/(dB+dW) : 0;
    return { ...projects[i], score: parseFloat(score.toFixed(3)) };
  });
}

// ─── HELPERS ───────────────────────────────────────────────────────────────
const statusOf = (score, threshold) =>
  score >= 0.60 ? { label:"Baik",     bg:"#D1FAE5", fg:"#065F46" } :
  score >= threshold ? { label:"Perhatian", bg:"#FEF3C7", fg:"#92400E" } :
                       { label:"Kritis",    bg:"#FEE2E2", fg:"#991B1B" };

const kpiColor = v => v >= 70 ? "#10B981" : v >= 50 ? "#F59E0B" : "#EF4444";
const scoreColor = s => s >= 0.60 ? "#10B981" : s >= 0.40 ? "#F59E0B" : "#EF4444";
const short = (s, n=14) => s.length > n ? s.slice(0,n-1)+"…" : s;

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────
export default function App() {
  const [projects, setProjects]   = useState(INIT_PROJECTS);
  const [weights,  setWeights]    = useState(INIT_WEIGHTS);
  const [threshold, setThreshold] = useState(0.40);
  const [tab, setTab]             = useState("dashboard");
  const [editId, setEditId]       = useState(null);
  const [editKpi, setEditKpi]     = useState({});
  const [newForm, setNewForm]     = useState({ company:"", name:"", client:"", kpi:{progres:50,kualitas:50,koordinasi:50,kepuasan:50} });
  const [addMsg, setAddMsg]       = useState("");

  const results   = calcTOPSIS(projects, weights);
  const alerts    = results.filter(r => r.score < threshold).length;
  const avgScore  = results.length ? results.reduce((s,r)=>s+r.score,0)/results.length : 0;
  const best      = results.length ? [...results].sort((a,b)=>b.score-a.score)[0] : null;
  const wSum      = parseFloat(Object.values(weights).reduce((a,b)=>a+b,0).toFixed(2));

  const navItems = [
    { id:"dashboard", icon:"📊", label:"Dashboard"       },
    { id:"projects",  icon:"📁", label:"Monitoring"      },
    { id:"kpi",       icon:"📈", label:"KPI Analitik"    },
    { id:"decision",  icon:"🎯", label:"Keputusan"       },
    { id:"add",       icon:"➕", label:"Tambah Proyek"   },
    { id:"settings",  icon:"⚙️", label:"Bobot AHP"       },
  ];

  // --- style tokens ---
  const card  = { background:"#fff", border:"1px solid #E5E7EB", borderRadius:12, padding:"14px 16px" };
  const mcard = { background:"#F9FAFB", border:"1px solid #E5E7EB", borderRadius:10, padding:"12px 14px" };

  // ─── RENDERS ─────────────────────────────────────────────────────────────

  const Dashboard = () => {
    const sorted = [...results].sort((a,b) => b.score-a.score);
    const radarData = [
      { subject:"Progres",    avg: +(results.reduce((s,r)=>s+r.kpi.progres,0)/results.length||0).toFixed(1) },
      { subject:"Kualitas",   avg: +(results.reduce((s,r)=>s+r.kpi.kualitas,0)/results.length||0).toFixed(1) },
      { subject:"Koordinasi", avg: +(results.reduce((s,r)=>s+r.kpi.koordinasi,0)/results.length||0).toFixed(1) },
      { subject:"Kepuasan",   avg: +(results.reduce((s,r)=>s+r.kpi.kepuasan,0)/results.length||0).toFixed(1) },
    ];
    const distData = results.map(r => ({
      name: short(r.name,12),
      Progres:r.kpi.progres, Kualitas:r.kpi.kualitas,
      Koordinasi:r.kpi.koordinasi, Kepuasan:r.kpi.kepuasan,
    }));
    return (
      <div>
        {/* Metric Cards */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:16}}>
          {[
            { label:"Total Proyek", value:results.length, color:"#2563EB" },
            { label:"Avg TOPSIS",   value:avgScore.toFixed(3), color:scoreColor(avgScore) },
            { label:"Butuh Tindakan", value:alerts, color: alerts>0?"#DC2626":"#059669" },
            { label:"Proyek Terbaik", value:best?short(best.name,10):"–", color:"#7C3AED", small:true },
          ].map(m => (
            <div key={m.label} style={mcard}>
              <div style={{fontSize:11,color:"#6B7280",marginBottom:4}}>{m.label}</div>
              <div style={{fontSize:m.small?14:22,fontWeight:600,color:m.color,lineHeight:1.2}}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
          <div style={card}>
            <div style={{fontSize:12,fontWeight:500,color:"#6B7280",marginBottom:10}}>Skor TOPSIS per Proyek</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sorted.map(r=>({name:short(r.name,12),score:r.score,fill:scoreColor(r.score)}))} margin={{top:0,right:4,bottom:0,left:-20}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
                <XAxis dataKey="name" tick={{fontSize:9}} />
                <YAxis domain={[0,1]} tick={{fontSize:9}}/>
                <Tooltip formatter={v=>[v.toFixed(3),"TOPSIS"]}/>
                <Bar dataKey="score" radius={[4,4,0,0]}>
                  {sorted.map((r,i)=>(
                    <rect key={i} fill={scoreColor(r.score)}/>
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={card}>
            <div style={{fontSize:12,fontWeight:500,color:"#6B7280",marginBottom:10}}>Profil KPI Rata-rata</div>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData} margin={{top:5,right:20,bottom:5,left:20}}>
                <PolarGrid stroke="#E5E7EB"/>
                <PolarAngleAxis dataKey="subject" tick={{fontSize:10}}/>
                <PolarRadiusAxis angle={90} domain={[0,100]} tick={{fontSize:8}}/>
                <Radar name="Avg" dataKey="avg" stroke="#10B981" fill="#10B981" fillOpacity={0.2}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribusi KPI */}
        <div style={card}>
          <div style={{fontSize:12,fontWeight:500,color:"#6B7280",marginBottom:10}}>Distribusi Skor KPI per Proyek</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={distData} margin={{top:0,right:4,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
              <XAxis dataKey="name" tick={{fontSize:9}}/>
              <YAxis domain={[0,100]} tick={{fontSize:9}}/>
              <Tooltip/>
              <Legend wrapperStyle={{fontSize:10}}/>
              <Bar dataKey="Progres"    fill="#3B82F6" radius={[2,2,0,0]}/>
              <Bar dataKey="Kualitas"   fill="#10B981" radius={[2,2,0,0]}/>
              <Bar dataKey="Koordinasi" fill="#F59E0B" radius={[2,2,0,0]}/>
              <Bar dataKey="Kepuasan"   fill="#8B5CF6" radius={[2,2,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const Projects = () => (
    <div>
      <p style={{fontSize:12,color:"#6B7280",marginBottom:12}}>Klik <strong>Edit</strong> untuk mengubah nilai KPI. Skor TOPSIS dihitung ulang otomatis.</p>
      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead>
            <tr style={{borderBottom:"1px solid #E5E7EB"}}>
              {["Proyek","Perusahaan","Progres","Kualitas","Koordinasi","Kepuasan","TOPSIS","Status",""].map(h=>(
                <th key={h} style={{padding:"8px 10px",textAlign:"left",fontWeight:500,fontSize:11,color:"#6B7280",whiteSpace:"nowrap"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map(r => {
              const st = statusOf(r.score, threshold);
              const isEdit = editId === r.id;
              const kpi = isEdit ? editKpi : r.kpi;
              return (
                <tr key={r.id} style={{borderBottom:"1px solid #F3F4F6", background: isEdit?"#F9FAFB":"transparent"}}>
                  <td style={{padding:"10px 10px",fontWeight:500}}>{r.name}</td>
                  <td style={{padding:"10px 10px",color:"#6B7280"}}>{r.company}</td>
                  {["progres","kualitas","koordinasi","kepuasan"].map(k=>(
                    <td key={k} style={{padding:"10px 10px"}}>
                      {isEdit ? (
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <input type="range" min="0" max="100" step="1" value={kpi[k]}
                            onChange={e=>setEditKpi(prev=>({...prev,[k]:parseInt(e.target.value)}))}
                            style={{width:65}}/>
                          <span style={{fontWeight:500,minWidth:22,fontSize:11}}>{kpi[k]}</span>
                        </div>
                      ) : (
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <div style={{width:50,height:5,background:"#E5E7EB",borderRadius:3,overflow:"hidden"}}>
                            <div style={{width:`${kpi[k]}%`,height:"100%",background:kpiColor(kpi[k]),borderRadius:3}}/>
                          </div>
                          <span>{kpi[k]}</span>
                        </div>
                      )}
                    </td>
                  ))}
                  <td style={{padding:"10px 10px",fontWeight:600,color:scoreColor(r.score)}}>{r.score.toFixed(3)}</td>
                  <td style={{padding:"10px 10px"}}>
                    <span style={{background:st.bg,color:st.fg,fontSize:10,padding:"3px 8px",borderRadius:20,fontWeight:500}}>{st.label}</span>
                  </td>
                  <td style={{padding:"10px 10px"}}>
                    {isEdit ? (
                      <div style={{display:"flex",gap:6}}>
                        <button onClick={()=>{
                          setProjects(prev=>prev.map(p=>p.id===r.id?{...p,kpi:{...editKpi}}:p));
                          setEditId(null);
                        }} style={{fontSize:11,padding:"3px 10px"}}>Simpan</button>
                        <button onClick={()=>setEditId(null)} style={{fontSize:11,padding:"3px 8px"}}>✕</button>
                      </div>
                    ) : (
                      <button onClick={()=>{setEditId(r.id);setEditKpi({...r.kpi});}} style={{fontSize:11,padding:"3px 10px"}}>Edit</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const KpiAnalitik = () => {
    const dims = [
      {key:"progres",   label:"Progres & Jadwal",      color:"#3B82F6"},
      {key:"kualitas",  label:"Kualitas Deliverable",  color:"#10B981"},
      {key:"koordinasi",label:"Koordinasi Internal",   color:"#F59E0B"},
      {key:"kepuasan",  label:"Kepuasan Klien",        color:"#8B5CF6"},
    ];
    return (
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {dims.map(d=>{
          const data = results.map(r=>({name:short(r.name,11),value:r.kpi[d.key],fill:kpiColor(r.kpi[d.key])}));
          return (
            <div key={d.key} style={card}>
              <div style={{fontSize:12,fontWeight:500,color:"#6B7280",marginBottom:10}}>{d.label}</div>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={data} margin={{top:0,right:4,bottom:0,left:-20}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
                  <XAxis dataKey="name" tick={{fontSize:9}}/>
                  <YAxis domain={[0,100]} tick={{fontSize:9}}/>
                  <Tooltip formatter={v=>[v,"Skor"]}/>
                  <Bar dataKey="value" radius={[3,3,0,0]}>
                    {data.map((d2,i)=>(
                      <rect key={i} fill={d2.fill}/>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          );
        })}
      </div>
    );
  };

  const Decision = () => {
    const sorted = [...results].sort((a,b)=>b.score-a.score);
    const actions = {
      g:"Monitoring rutin — lanjutkan siklus berjalan, tidak ada intervensi.",
      w:"Perlu perhatian — review KPI mingguan, identifikasi bottleneck antar divisi.",
      c:"Tindakan segera — eskalasi ke manajemen, audit deliverable, jadwalkan rapat intervensi.",
    };
    const rankStyle = [
      {bg:"#FEF3C7",fg:"#92400E"},{bg:"#F3F4F6",fg:"#6B7280"},{bg:"#FEF0E7",fg:"#92400E"},
    ];
    return (
      <div>
        <div style={{background:"#EFF6FF",borderRadius:8,padding:"9px 12px",fontSize:12,marginBottom:14,display:"flex",alignItems:"center",gap:8,color:"#1E40AF"}}>
          <span>ℹ️</span>
          <span>Threshold TOPSIS: <strong>{threshold.toFixed(2)}</strong> — proyek di bawah threshold mendapat tindakan segera.</span>
        </div>
        {sorted.map((r,i)=>{
          const st = statusOf(r.score, threshold);
          const act = r.score>=0.60?actions.g:r.score>=threshold?actions.w:actions.c;
          const rk = rankStyle[i] || {bg:"#F9FAFB",fg:"#6B7280"};
          return (
            <div key={r.id} style={{...card,display:"flex",gap:12,marginBottom:10,alignItems:"flex-start"}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:rk.bg,color:rk.fg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:600,flexShrink:0}}>{i+1}</div>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  <span style={{fontSize:14,fontWeight:500}}>{r.name}</span>
                  <span style={{background:st.bg,color:st.fg,fontSize:10,padding:"2px 8px",borderRadius:20,fontWeight:500}}>{st.label}</span>
                  <span style={{fontSize:12,color:"#6B7280",marginLeft:"auto"}}>TOPSIS: <strong style={{color:scoreColor(r.score)}}>{r.score.toFixed(3)}</strong></span>
                </div>
                <p style={{fontSize:12,color:"#6B7280",marginTop:3}}>{act}</p>
                {r.score < threshold && (
                  <div style={{marginTop:6,display:"flex",gap:12,flexWrap:"wrap",fontSize:11}}>
                    {["progres","kualitas","koordinasi","kepuasan"].map(k=>(
                      <span key={k} style={{color:kpiColor(r.kpi[k])}}>{k.charAt(0).toUpperCase()+k.slice(1)}: {r.kpi[k]}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const AddProject = () => (
    <div style={{maxWidth:480}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
        <div>
          <label style={{fontSize:12,fontWeight:500,display:"block",marginBottom:4}}>Nama Perusahaan</label>
          <input type="text" placeholder="PT. Nama Perusahaan" value={newForm.company}
            onChange={e=>setNewForm(p=>({...p,company:e.target.value}))} style={{width:"100%"}}/>
        </div>
        <div>
          <label style={{fontSize:12,fontWeight:500,display:"block",marginBottom:4}}>Nama Proyek</label>
          <input type="text" placeholder="Nama proyek" value={newForm.name}
            onChange={e=>setNewForm(p=>({...p,name:e.target.value}))} style={{width:"100%"}}/>
        </div>
      </div>
      <div style={{marginBottom:14}}>
        <label style={{fontSize:12,fontWeight:500,display:"block",marginBottom:4}}>Klien / Pemberi Tugas</label>
        <input type="text" placeholder="Instansi atau klien" value={newForm.client}
          onChange={e=>setNewForm(p=>({...p,client:e.target.value}))} style={{width:"100%"}}/>
      </div>
      <p style={{fontSize:12,fontWeight:500,marginBottom:10}}>Nilai KPI Awal (0–100)</p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
        {["progres","kualitas","koordinasi","kepuasan"].map(k=>(
          <div key={k}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#6B7280",marginBottom:3}}>
              <span>{k.charAt(0).toUpperCase()+k.slice(1)}</span>
              <span style={{fontWeight:500}}>{newForm.kpi[k]}</span>
            </div>
            <input type="range" min="0" max="100" step="1" value={newForm.kpi[k]}
              onChange={e=>setNewForm(p=>({...p,kpi:{...p.kpi,[k]:parseInt(e.target.value)}}))}
              style={{width:"100%"}}/>
          </div>
        ))}
      </div>
      <button onClick={()=>{
        if(!newForm.company.trim()||!newForm.name.trim()){setAddMsg("⚠️ Nama perusahaan dan proyek wajib diisi.");return;}
        const id = Math.max(...projects.map(p=>p.id),0)+1;
        setProjects(prev=>[...prev,{id,name:newForm.name,company:newForm.company,client:newForm.client||"–",kpi:{...newForm.kpi}}]);
        setAddMsg(`✅ Proyek "${newForm.name}" berhasil ditambahkan.`);
        setNewForm({company:"",name:"",client:"",kpi:{progres:50,kualitas:50,koordinasi:50,kepuasan:50}});
        setTimeout(()=>{setTab("projects");setAddMsg("");},1000);
      }} style={{padding:"10px 0",width:"100%",fontSize:13}}>Tambah Proyek ↗</button>
      {addMsg && <p style={{marginTop:10,fontSize:13,color: addMsg.startsWith("✅")?"#059669":"#DC2626"}}>{addMsg}</p>}
    </div>
  );

  const Settings = () => (
    <div style={{maxWidth:420}}>
      <p style={{fontSize:12,color:"#6B7280",marginBottom:14}}>Bobot AHP mencerminkan prioritas strategis perusahaan. Total bobot harus = 1.00.</p>
      {[
        {k:"progres",   label:"Progres & Jadwal"},
        {k:"kualitas",  label:"Kualitas Deliverable"},
        {k:"koordinasi",label:"Koordinasi Internal"},
        {k:"kepuasan",  label:"Kepuasan Klien"},
      ].map(({k,label})=>(
        <div key={k} style={{marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}>
            <span style={{color:"#6B7280"}}>{label}</span>
            <span style={{fontWeight:600}}>{weights[k].toFixed(2)}</span>
          </div>
          <input type="range" min="0.05" max="0.60" step="0.01" value={weights[k]}
            onChange={e=>setWeights(prev=>({...prev,[k]:parseFloat(e.target.value)}))}
            style={{width:"100%"}}/>
        </div>
      ))}
      <div style={{background: Math.abs(wSum-1)<=0.03?"#D1FAE5":"#FEE2E2", color: Math.abs(wSum-1)<=0.03?"#065F46":"#991B1B",
        borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:500,marginBottom:14}}>
        Total bobot: {wSum.toFixed(2)} {Math.abs(wSum-1)<=0.03?"✓ Valid":"✗ Harus mendekati 1.00"}
      </div>
      <div style={{borderTop:"1px solid #E5E7EB",paddingTop:14,marginBottom:14}}>
        <p style={{fontSize:12,fontWeight:500,marginBottom:8}}>Threshold TOPSIS</p>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <input type="range" min="0.20" max="0.70" step="0.01" value={threshold}
            onChange={e=>setThreshold(parseFloat(e.target.value))} style={{flex:1}}/>
          <span style={{fontWeight:600,minWidth:32}}>{threshold.toFixed(2)}</span>
        </div>
      </div>
      <button onClick={()=>setTab("dashboard")} style={{padding:"9px 0",width:"100%",fontSize:13}}>Terapkan & Lihat Dashboard ↗</button>
    </div>
  );

  // ─── LAYOUT ──────────────────────────────────────────────────────────────
  return (
    <div style={{display:"flex",border:"1px solid #E5E7EB",borderRadius:12,overflow:"hidden",minHeight:700,fontFamily:"system-ui,-apple-system,sans-serif"}}>
      {/* Sidebar */}
      <div style={{width:182,borderRight:"1px solid #E5E7EB",display:"flex",flexDirection:"column",flexShrink:0,background:"#FAFAFA"}}>
        <div style={{padding:"14px 16px",borderBottom:"1px solid #E5E7EB"}}>
          <div style={{fontSize:12,fontWeight:700,color:"#2563EB",letterSpacing:.5}}>MONKPI</div>
          <div style={{fontSize:10,color:"#9CA3AF",marginTop:2,lineHeight:1.5}}>Dashboard KPI<br/>AHP – TOPSIS</div>
        </div>
        {navItems.map(n=>(
          <button key={n.id} onClick={()=>setTab(n.id)}
            style={{display:"flex",alignItems:"center",gap:9,padding:"9px 14px",fontSize:12,cursor:"pointer",
              background: tab===n.id?"#EFF6FF":"transparent",
              color: tab===n.id?"#1D4ED8":"#374151",
              fontWeight: tab===n.id?500:400,
              border:"none",width:"100%",textAlign:"left"}}>
            <span style={{fontSize:14}}>{n.icon}</span>{n.label}
          </button>
        ))}
      </div>

      {/* Main */}
      <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column"}}>
        {/* Topbar */}
        <div style={{padding:"12px 16px",borderBottom:"1px solid #E5E7EB",display:"flex",alignItems:"center",justifyContent:"space-between",background:"#fff"}}>
          <div>
            <div style={{fontSize:14,fontWeight:500}}>
              {navItems.find(n=>n.id===tab)?.label}
            </div>
            <div style={{fontSize:11,color:"#9CA3AF"}}>PT. XYZ · Konsultan Konstruksi Perairan</div>
          </div>
          {alerts > 0 && (
            <span style={{background:"#FEE2E2",color:"#DC2626",fontSize:11,padding:"3px 10px",borderRadius:20,fontWeight:500}}>
              {alerts} perlu tindakan
            </span>
          )}
        </div>

        {/* Content */}
        <div style={{flex:1,padding:"1.25rem",overflowY:"auto"}}>
          {tab === "dashboard" && <Dashboard/>}
          {tab === "projects"  && <Projects/>}
          {tab === "kpi"       && <KpiAnalitik/>}
          {tab === "decision"  && <Decision/>}
          {tab === "add"       && <AddProject/>}
          {tab === "settings"  && <Settings/>}
        </div>
      </div>
    </div>
  );
}
