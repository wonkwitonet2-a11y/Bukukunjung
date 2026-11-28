// @ts-nocheck
import React,{useState,useEffect,useRef} from "react";
import {parseRealPdfBuffer,parseRealExcelBuffer,parseKpLhpBuffer} from "./importRealBk";
import {applyRealRows,findImpCust} from "./realImportCore";
import {parseYlmPaste} from "./ylmPaste";
import {checkIdentity,planImport,pruneRetention,monthsWithData,inWindow,retWindow,shiftYm,expiringNextMonth,RET_MAX} from "./bkRetention";
import {PK_DATA} from "./produkKnowledge";
import {JKEY,JDEF,loadJ,jossUrl,createJossSync} from "./jossSync";
const loadPdfLib=async()=>{if(window.jspdf)return window.jspdf;const[{jsPDF},{applyPlugin}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);applyPlugin(jsPDF);window.jspdf={jsPDF};return window.jspdf};

const P=["OM","OS","YO","YT"],CATS=["Rumah","Pasar","Sekolah","Kantor","Ruko","Toko"],GRPC={Pasar:{n:"pasar",j:"Pedagang, Penjaga Kios"},Sekolah:{n:"sekolah",j:"Kepala Sekolah, Guru, Penjaga Kantin"},Kantor:{n:"kantor",j:"Satpam, Staf, Penjaga Kantin"},Ruko:{n:"ruko",j:"Pemilik, Karyawan"}},KLN={Pasar:"pasar",Sekolah:"sekolah",Kantor:"kantor",Ruko:"ruko"},KLS={Pasar:["Kios","Lapak"],Sekolah:["PAUD","TK","SD/MI","SMP/MTs","SMA/SMK/MA","Univ"],Kantor:["Pemerintah/BUMN","Swasta"],Ruko:["Swasta","Pemerintah/BUMN"]},KLP={Pasar:"Contoh: Pasar Tanjung",Sekolah:"Contoh: SMP Negeri 1 Ambulu",Kantor:"Contoh: Kantor Kecamatan Ambulu",Ruko:"Contoh: Ruko Mangli Square"},HARI=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],SLOTS=HARI.slice(1).concat(HARI[0]).flatMap(h=>[h+" Pagi",h+" Sore"]),KEY="bk-yakult-v3";
const IBP=["Pasar","Kantor","Ruko"],IBG=["Jalan","Keramaian"],CATF=CATS.concat("IB"),ibIn=(cat,src)=>!cat||(cat==="IB"?!IBP.includes(src):cat===src);
const cleanWil=(s="")=>String(s).replace(/^(Desa|Kelurahan|Kel\.|Kecamatan|Kec\.|Kabupaten|Kab\.|Kota Administrasi|Administrasi)\s+/i,"").trim();
const cleanCity=(s="")=>String(s).replace(/^Kota Administrasi\s+/i,"Kota ").replace(/^Kabupaten\s+/i,"Kab. ").trim();
const WILAYAH_ID=[
 ["Sumbersari","Sumbersari","Kab. Jember"],["Tegalgede","Sumbersari","Kab. Jember"],["Karangrejo","Sumbersari","Kab. Jember"],["Kebonsari","Sumbersari","Kab. Jember"],["Wirolegi","Sumbersari","Kab. Jember"],["Antirogo","Sumbersari","Kab. Jember"],["Kranjingan","Sumbersari","Kab. Jember"],
 ["Kaliwates","Kaliwates","Kab. Jember"],["Tegal Besar","Kaliwates","Kab. Jember"],["Sempusari","Kaliwates","Kab. Jember"],["Mangli","Kaliwates","Kab. Jember"],["Jember Kidul","Kaliwates","Kab. Jember"],["Kepatihan","Kaliwates","Kab. Jember"],["Kebon Agung","Kaliwates","Kab. Jember"],
 ["Patrang","Patrang","Kab. Jember"],["Jember Lor","Patrang","Kab. Jember"],["Gebang","Patrang","Kab. Jember"],["Slawu","Patrang","Kab. Jember"],["Baratan","Patrang","Kab. Jember"],["Bintoro","Patrang","Kab. Jember"],["Banjarsengon","Patrang","Kab. Jember"],["Jumerto","Patrang","Kab. Jember"],
 ["Ajung","Ajung","Kab. Jember"],["Klompangan","Ajung","Kab. Jember"],["Mangaran","Ajung","Kab. Jember"],["Pancakarya","Ajung","Kab. Jember"],["Rowo Indah","Ajung","Kab. Jember"],["Sukamakmur","Ajung","Kab. Jember"],["Wirowongso","Ajung","Kab. Jember"],
 ["Ambulu","Ambulu","Kab. Jember"],["Andongsari","Ambulu","Kab. Jember"],["Karanganyar","Ambulu","Kab. Jember"],["Pontang","Ambulu","Kab. Jember"],["Sabrang","Ambulu","Kab. Jember"],["Sumberejo","Ambulu","Kab. Jember"],["Tegalsari","Ambulu","Kab. Jember"],
 ["Arjasa","Arjasa","Kab. Jember"],["Biting","Arjasa","Kab. Jember"],["Candijati","Arjasa","Kab. Jember"],["Darsono","Arjasa","Kab. Jember"],["Kamal","Arjasa","Kab. Jember"],["Kemuning Lor","Arjasa","Kab. Jember"],
 ["Balung Kidul","Balung","Kab. Jember"],["Balung Kulon","Balung","Kab. Jember"],["Balung Lor","Balung","Kab. Jember"],["Curahlele","Balung","Kab. Jember"],["Gumelar","Balung","Kab. Jember"],["Karangduren","Balung","Kab. Jember"],["Karangsemanding","Balung","Kab. Jember"],["Tutul","Balung","Kab. Jember"],
 ["Bangsalsari","Bangsalsari","Kab. Jember"],["Badean","Bangsalsari","Kab. Jember"],["Banjarsari","Bangsalsari","Kab. Jember"],["Curahkalong","Bangsalsari","Kab. Jember"],["Gambirono","Bangsalsari","Kab. Jember"],["Karangsono","Bangsalsari","Kab. Jember"],["Langkap","Bangsalsari","Kab. Jember"],["Petung","Bangsalsari","Kab. Jember"],["Sukorejo","Bangsalsari","Kab. Jember"],["Tisnogambar","Bangsalsari","Kab. Jember"],["Tugusari","Bangsalsari","Kab. Jember"],
 ["Jenggawah","Jenggawah","Kab. Jember"],["Cangkring","Jenggawah","Kab. Jember"],["Jatimulyo","Jenggawah","Kab. Jember"],["Kemuningsari Kidul","Jenggawah","Kab. Jember"],["Kertonegoro","Jenggawah","Kab. Jember"],["Sruni","Jenggawah","Kab. Jember"],["Wonojati","Jenggawah","Kab. Jember"],
 ["Kalisat","Kalisat","Kab. Jember"],["Ajung","Kalisat","Kab. Jember"],["Gambiran","Kalisat","Kab. Jember"],["Glagahwero","Kalisat","Kab. Jember"],["Gumuksari","Kalisat","Kab. Jember"],["Patempuran","Kalisat","Kab. Jember"],["Plalangan","Kalisat","Kab. Jember"],["Sebanen","Kalisat","Kab. Jember"],["Sukoreno","Kalisat","Kab. Jember"],["Sumberjeruk","Kalisat","Kab. Jember"],["Sumberkalong","Kalisat","Kab. Jember"],["Sumberketempa","Kalisat","Kab. Jember"],
 ["Pakusari","Pakusari","Kab. Jember"],["Bedadung","Pakusari","Kab. Jember"],["Jatian","Pakusari","Kab. Jember"],["Kertosari","Pakusari","Kab. Jember"],["Patemon","Pakusari","Kab. Jember"],["Subo","Pakusari","Kab. Jember"],["Sumberpinang","Pakusari","Kab. Jember"],
 ["Panti","Panti","Kab. Jember"],["Glagahwero","Panti","Kab. Jember"],["Kemiri","Panti","Kab. Jember"],["Kemuningsari Lor","Panti","Kab. Jember"],["Pakis","Panti","Kab. Jember"],["Serut","Panti","Kab. Jember"],["Suci","Panti","Kab. Jember"],
 ["Puger Kulon","Puger","Kab. Jember"],["Puger Wetan","Puger","Kab. Jember"],["Grenden","Puger","Kab. Jember"],["Jambearum","Puger","Kab. Jember"],["Kasiyan","Puger","Kab. Jember"],["Kasiyan Timur","Puger","Kab. Jember"],["Mlokorejo","Puger","Kab. Jember"],["Mojomulyo","Puger","Kab. Jember"],["Mojosari","Puger","Kab. Jember"],["Wonosari","Puger","Kab. Jember"],
 ["Rambipuji","Rambipuji","Kab. Jember"],["Curahmalang","Rambipuji","Kab. Jember"],["Gugut","Rambipuji","Kab. Jember"],["Kaliwining","Rambipuji","Kab. Jember"],["Nogosari","Rambipuji","Kab. Jember"],["Pecoro","Rambipuji","Kab. Jember"],["Rambigundam","Rambipuji","Kab. Jember"],["Rowotamtu","Rambipuji","Kab. Jember"],
 ["Sukorambi","Sukorambi","Kab. Jember"],["Dukuhmencek","Sukorambi","Kab. Jember"],["Jubung","Sukorambi","Kab. Jember"],["Karangpring","Sukorambi","Kab. Jember"],["Klungkung","Sukorambi","Kab. Jember"],
 ["Tanggul Kulon","Tanggul","Kab. Jember"],["Tanggul Wetan","Tanggul","Kab. Jember"],["Darungan","Tanggul","Kab. Jember"],["Klatakan","Tanggul","Kab. Jember"],["Kramat Sukoharjo","Tanggul","Kab. Jember"],["Manggisan","Tanggul","Kab. Jember"],["Patemon","Tanggul","Kab. Jember"],["Selodakon","Tanggul","Kab. Jember"],
 ["Kencong","Kencong","Kab. Jember"],["Cakru","Kencong","Kab. Jember"],["Kraton","Kencong","Kab. Jember"],["Paseban","Kencong","Kab. Jember"],["Wonorejo","Kencong","Kab. Jember"],
 ["Wuluhan","Wuluhan","Kab. Jember"],["Ampel","Wuluhan","Kab. Jember"],["Dukuhdempok","Wuluhan","Kab. Jember"],["Glundengan","Wuluhan","Kab. Jember"],["Kesilir","Wuluhan","Kab. Jember"],["Lojejer","Wuluhan","Kab. Jember"],["Tamansari","Wuluhan","Kab. Jember"],["Tanjungrejo","Wuluhan","Kab. Jember"],
 ["Mayang","Mayang","Kab. Jember"],["Seputih","Mayang","Kab. Jember"],["Sidomukti","Mayang","Kab. Jember"],["Sumberkejayan","Mayang","Kab. Jember"],["Tegalrejo","Mayang","Kab. Jember"],["Tegalwaru","Mayang","Kab. Jember"],
 ["Mumbulsari","Mumbulsari","Kab. Jember"],["Karang Kedawung","Mumbulsari","Kab. Jember"],["Kawangrejo","Mumbulsari","Kab. Jember"],["Lampeji","Mumbulsari","Kab. Jember"],["Lengkong","Mumbulsari","Kab. Jember"],["Suco","Mumbulsari","Kab. Jember"],["Tamansari","Mumbulsari","Kab. Jember"],
 ["Sukowono","Sukowono","Kab. Jember"],["Arjasa","Sukowono","Kab. Jember"],["Balet Baru","Sukowono","Kab. Jember"],["Dawuhanmangli","Sukowono","Kab. Jember"],["Mojogemi","Sukowono","Kab. Jember"],["Pocangan","Sukowono","Kab. Jember"],["Sukokerto","Sukowono","Kab. Jember"],["Sukorejo","Sukowono","Kab. Jember"],["Sukosari","Sukowono","Kab. Jember"],
 ["Gumukmas","Gumukmas","Kab. Jember"],["Bagorejo","Gumukmas","Kab. Jember"],["Karangrejo","Gumukmas","Kab. Jember"],["Kepanjen","Gumukmas","Kab. Jember"],["Mayangan","Gumukmas","Kab. Jember"],["Menampu","Gumukmas","Kab. Jember"],["Purwoasri","Gumukmas","Kab. Jember"],["Tembokrejo","Gumukmas","Kab. Jember"],
 ["Semboro","Semboro","Kab. Jember"],["Pondokdalem","Semboro","Kab. Jember"],["Pondokjoyo","Semboro","Kab. Jember"],["Rejoagung","Semboro","Kab. Jember"],["Sidomekar","Semboro","Kab. Jember"],["Sidomulyo","Semboro","Kab. Jember"],
 ["Umbulsari","Umbulsari","Kab. Jember"],["Gadingrejo","Umbulsari","Kab. Jember"],["Gunungsari","Umbulsari","Kab. Jember"],["Mundurejo","Umbulsari","Kab. Jember"],["Paleran","Umbulsari","Kab. Jember"],["Sidorejo","Umbulsari","Kab. Jember"],["Sukoreno","Umbulsari","Kab. Jember"],["Tanjungsari","Umbulsari","Kab. Jember"],["Umbulrejo","Umbulsari","Kab. Jember"],
 ["Silo","Silo","Kab. Jember"],["Garahan","Silo","Kab. Jember"],["Harjomulyo","Silo","Kab. Jember"],["Karangharjo","Silo","Kab. Jember"],["Mulyorejo","Silo","Kab. Jember"],["Pace","Silo","Kab. Jember"],["Sempolan","Silo","Kab. Jember"],["Sidomulyo","Silo","Kab. Jember"],["Sumberjati","Silo","Kab. Jember"],
 ["Sukorejo","Sukorejo","Kota Blitar"],["Sukorejo","Sukorejo","Kab. Pasuruan"],["Sukorejo","Sukorejo","Kab. Kendal"],["Sukorejo","Sukorejo","Kab. Ponorogo"],["Sukorejo","Gurah","Kab. Kediri"],["Sukorejo","Buduran","Kab. Sidoarjo"],["Sukorejo","Tugu","Kota Semarang"],["Sukorejo","Loceret","Kab. Nganjuk"],
 ["Sumbersari","Maesan","Kab. Bondowoso"],["Sumbersari","Lowokwaru","Kota Malang"],["Sumbersari","Metro Selatan","Kota Metro"],["Sumbersari","Moyudan","Kab. Sleman"],["Sumbersari","Nglegok","Kab. Blitar"],["Sumbersari","Banyuputih","Kab. Situbondo"],
 ["Kebonsari","Jambangan","Kota Surabaya"],["Kebonsari","Candi","Kab. Sidoarjo"],["Kebonsari","Sukun","Kota Malang"],["Kebonsari","Kebonsari","Kab. Madiun"],["Kebonsari","Tuban","Kab. Tuban"],["Kebonsari","Yosowilangun","Kab. Lumajang"],
 ["Wonorejo","Tegalsari","Kota Surabaya"],["Wonorejo","Rungkut","Kota Surabaya"],["Wonorejo","Wonorejo","Kab. Pasuruan"],["Wonorejo","Banyuputih","Kab. Situbondo"],["Wonorejo","Kedungjajang","Kab. Lumajang"],["Wonorejo","Lawang","Kab. Malang"],
 ["Mulyorejo","Mulyorejo","Kota Surabaya"],["Mulyorejo","Sukun","Kota Malang"],["Mulyorejo","Ngantang","Kab. Malang"],["Mulyorejo","Kraton","Kab. Pasuruan"],["Mulyorejo","Tirto","Kab. Pekalongan"],
 ["Karangsari","Sukorejo","Kota Blitar"],["Karangsari","Cluring","Kab. Banyuwangi"],["Karangsari","Sempu","Kab. Banyuwangi"],["Karangsari","Bantur","Kab. Malang"],["Karangsari","Weru","Kab. Cirebon"],["Karangsari","Neglasari","Kota Tangerang"],
 ["Banjarsari","Cilandak","Kota Jakarta Selatan"],["Banjarsari","Banjarsari","Kota Surakarta"],["Banjarsari","Cerme","Kab. Gresik"],["Banjarsari","Ngronggot","Kab. Nganjuk"],["Banjarsari","Truk","Kab. Jombang"],
 ["Sidomulyo","Batu","Kota Batu"],["Sidomulyo","Wonoasri","Kab. Madiun"],["Sidomulyo","Semboro","Kab. Jember"],["Sidomulyo","Semen","Kab. Kediri"],["Sidomulyo","Purworejo","Kab. Pasuruan"],
 ["Purworejo","Sanankulon","Kab. Blitar"],["Purworejo","Purworejo","Kota Pasuruan"],["Purworejo","Geger","Kab. Madiun"],["Purworejo","Ngunut","Kab. Tulungagung"],["Purworejo","Donomulyo","Kab. Malang"],
 ["Sukamaju","Cilodong","Kota Depok"],["Sukamaju","Cibeunying Kidul","Kota Bandung"],["Sukamaju","Sunggal","Kab. Deli Serdang"],["Sukamaju","Tellu Limpoe","Kab. Sinjai"],
 ["Tanjungrejo","Sukun","Kota Malang"],["Tanjungrejo","Jekulo","Kab. Kudus"],["Tanjungrejo","Madiun","Kab. Madiun"],["Tanjungrejo","Tongas","Kab. Probolinggo"],
 ["Kepatihan","Kaliwates","Kab. Jember"],["Kepatihan","Menganti","Kab. Gresik"],["Kepatihan","Tulungagung","Kab. Tulungagung"],["Kepatihan","Bojonegoro","Kab. Bojonegoro"],["Kepatihan","Ponorogo","Kab. Ponorogo"]
].map(([d,k,c])=>({desa:d,kecamatan:k,kota:c}));
const PAGI_END=14*60+30,MAX_GPS_ACC=40;
const minsOf=t=>{const d=t instanceof Date?t:new Date(t);return d.getHours()*60+d.getMinutes()};
const isPagiAt=t=>minsOf(t)<=PAGI_END;
const sesiNow=(d=new Date())=>isPagiAt(d)?"Pagi":"Sore";
const parseHm=s=>{const m=/^\s*(\d{1,2})[:.](\d{2})/.exec(String(s||""));return m?+m[1]*60+ +m[2]:null};
const jmErr=(se,J)=>{if(!J)return null;const a=parseHm(J.a),b=parseHm(J.b);if(a==null&&b==null)return null;
 const bad=m=>m!=null&&(se==="Pagi"?m>PAGI_END:m<=PAGI_END),ba=bad(a),bb=bad(b);
 if(ba||bb)return{a:ba,b:bb,msg:se==="Pagi"?"Jam Pagi maksimal s/d 14.30":"Jam Sore harus setelah 14.30"};
 if(a!=null&&b!=null&&b<a)return{a:true,b:true,msg:"Jam selesai lebih awal dari jam mulai"};
 return null};
const getDet=(D,id,se)=>{const det=(D&&D.det)||{};if(det[se+"|"+id])return det[se+"|"+id];const leg=det[id];return leg&&isPagiAt(leg.in)===(se==="Pagi")?leg:null};
const z=()=>({YO:0,OM:0,OS:0,YT:0});
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const addDays=(s,n)=>{const d=new Date(s+"T00:00:00");d.setDate(d.getDate()+n);return iso(d)};
const isCustActiveOn=(c,d)=>c.active?true:!!(c.offDate&&d<addDays(c.offDate,7));
/* sesi dianggap "berjalan" bila ada minimal satu tanda (angka / X / -) tersimpan; sesi kosong (belum dikunjungi) tidak dihitung ke jadwal */
const slotRan=(S,v)=>{if(!v)return false;const rm=new Set(S.customers.filter(c=>c.cats[0]==="Rumah").map(c=>c.id));return Object.entries((v.data||{}).tx||{}).some(([id,t])=>rm.has(id)&&t&&(sum(t)>0||t.st==="X"||t.st==="-"||t.st==="N"))};
/* JML PLG terjadwal rumah di satu sesi = plg aktif di blok itu (termasuk yang tidak diklik / N); plg baru (PB) baru dihitung setelah tanggal PB-nya */
const jadOf=(S,d,se)=>{const blk=HARI[new Date(d+"T00:00:00").getDay()]+" "+se;return S.customers.filter(c=>c.cats[0]==="Rumah"&&c.block===blk&&isCustActiveOn(c,d)&&!(c.pbDate&&d<=c.pbDate)).length};
const pbInfo=(c,d,t)=>{if(c&&c.pbDate){if(d>=c.pbDate&&d<addDays(c.pbDate,7)){if((t&&t.pb&&sum(t)>0)||c.pbDate===d)return c.pbType||(t&&t.pbType)||"baru"}return null}return(t&&t.pb&&sum(t)>0)?(t.pbType||"baru"):null};
const stripInstIb=o=>{if(!o||!Array.isArray(o.customers))return o;const used=new Set();
 Object.values(o.days||{}).forEach(d=>{if(!d)return;["Pagi","Sore"].forEach(se=>{
  const sv=d.sv&&d.sv[se]&&d.sv[se].data&&d.sv[se].data.tx;if(sv)Object.entries(sv).forEach(([id,t])=>{if(t&&(sum(t)>0||t.st||t.m))used.add(id)});
  if(d.tx)Object.entries(d.tx).forEach(([k,t])=>{const id=k.includes("|")?k.split("|")[1]:k;if(t&&(sum(t)>0||t.st||t.m))used.add(id)})})});
 o.customers=o.customers.filter(c=>!(c&&c.ib&&!used.has(c.id))).map(c=>{if(c&&c.ib){const nx={...c,ib:false};if(nx.jabatan==="IB")nx.jabatan="";return nx}return c});
 o.noInstIbV1=1;return o};
const today=()=>iso(new Date());
const fmt=n=>new Intl.NumberFormat("id-ID").format(n||0);
const tgl=s=>{const d=new Date(s+"T00:00:00");return HARI[d.getDay()]+", "+d.toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})};
const jam=t=>t?new Date(t).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}):"-";
const sum=o=>P.reduce((a,p)=>a+(+o[p]||0),0);
const dist=(a,b)=>{const r=x=>x*Math.PI/180,u=r(b.lat-a.lat),v=r(b.lng-a.lng),h=Math.sin(u/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(v/2)**2;return 12742000*Math.asin(Math.sqrt(h))};
const routeDist=t=>t.slice(1).reduce((s,p,i)=>s+dist(t[i],p),0);
const newPdm=()=>({pdm:z(),bb:z(),target:z(),keputusan:{}});
const newDay=()=>({sv:{},session:{on:false,start:null,end:null},tx:{},ib:[],track:[],det:{}});
const getD=(S,d)=>S.days[d]||newDay();
const dayOf=(n,d)=>(n.days[d]=n.days[d]||newDay());
const seedFull=()=>({owner:"akun-1",radius:15,radV2:1,customers:[],days:{},pdms:{},bdCfg:{mode:"ganjil",span:"sore_pagi"},bdSkip:{},bdAdd:{},noInstIbV1:1,noDummyV1:1});
const sk=(d,se)=>d+(se==="Pagi"?"a":"b"),ds=d=>new Date(d+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short"});
const slotLbl=(d,se)=>HARI[new Date(d+"T00:00:00").getDay()]+" "+se+" "+ds(d);
const DEFAULT_BD_CFG={mode:"ganjil",span:"sore_pagi"};
const PRESET_DAYS={center:[1,2,3,4,5,6],ganjil:[1,3,5],genap:[2,4,6]};
const effDays=cfg=>Array.isArray(cfg.days)?cfg.days:(PRESET_DAYS[cfg.mode]||[]);
const bdCfgOf=S=>({...DEFAULT_BD_CFG,...(S&&S.bdCfg?S.bdCfg:{})});
const isDropDow=(m,dow)=>{const cfg=m&&typeof m==="object"?m:{mode:m};if(cfg.mode==="manual")return false;return effDays(cfg).includes(dow)};
const isSchedDropDate=(S,d)=>{const cfg=bdCfgOf(S);if(cfg.mode==="manual")return false;if(S&&S.bdAdd&&S.bdAdd[d])return true;if(S&&S.bdSkip&&S.bdSkip[d])return false;return isDropDow(cfg,new Date(d+"T00:00:00").getDay())};
const prevSchedDrop=(S,d)=>{for(let k=1;k<=14;k++){const p=addDays(d,-k);if(isSchedDropDate(S,p))return p}return addDays(d,-1)};
const tpAfter=(d,se)=>se==="Pagi"?{d,se:"Sore"}:{d:addDays(d,1),se:"Pagi"};
const defaultRangeForDate=(S,d)=>{const cfg=bdCfgOf(S),pd=prevSchedDrop(S,d);if(cfg.span==="pagi_sore"){const st=tpAfter(pd,"Sore");return{fromDate:st.d<=d?st.d:d,fromSesi:"Pagi",toDate:d,toSesi:"Sore"}}return{fromDate:pd<d?pd:addDays(d,-1),fromSesi:"Sore",toDate:d,toSesi:"Pagi"}};
const manualPdmList=S=>{const raw=Object.entries((S&&S.pdms)||{}).map(([key,rec])=>{const fd=rec.fromDate||key.slice(0,10),fs=rec.fromSesi||(key.endsWith("a")?"Pagi":"Sore"),td=rec.toDate||null,ts=rec.toSesi||"Pagi";return{key,d:fd,fromDate:fd,fromSesi:fs,toDate:td,toSesi:ts,from:sk(fd,fs),rec,auto:false}}).sort((a,b)=>a.from.localeCompare(b.from));
 return raw.map((x,i)=>{const nx=raw[i+1],to=x.toDate?sk(x.toDate,x.toSesi):(nx?nx.from:"~"),inc=!!x.toDate;return{...x,to,inc}})};
const inCyc=(c,k)=>!!c&&(c.inc?(k>=c.from&&k<=c.to):(k>=c.from&&k<c.to));
const pdmList=S=>{const manual=manualPdmList(S),cfg=bdCfgOf(S);if(cfg.mode==="manual")return manual;
 const ymSet=new Set(),act=(S&&S.activeYm)||today().slice(0,7);
 if(/^\d{4}-\d{2}$/.test(act)){const[ay,am]=act.split("-").map(Number);ymSet.add(act);ymSet.add(iso(new Date(ay,am-2,1)).slice(0,7))}
 Object.keys((S&&S.days)||{}).forEach(d=>{if(/^\d{4}-\d{2}/.test(d))ymSet.add(d.slice(0,7))});
 manual.forEach(m=>{if(m.fromDate)ymSet.add(m.fromDate.slice(0,7));if(m.toDate)ymSet.add(m.toDate.slice(0,7))});
 const autos=[];
 [...ymSet].sort().forEach(ym=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate();
  for(let i=1;i<=n;i++){const d=ym+"-"+String(i).padStart(2,"0");if(!isSchedDropDate(S,d))continue;
   const rng=defaultRangeForDate(S,d);let fd=rng.fromDate,fs=rng.fromSesi,td=rng.toDate,ts=rng.toSesi,toK=sk(td,ts);
   if(manual.some(x=>x.toDate===d||inCyc(x,toK)))continue;
   let fromK=sk(fd,fs);
   const prevMan=manual.filter(x=>x.toDate&&sk(x.toDate,x.toSesi)<toK&&sk(x.toDate,x.toSesi)>=fromK).sort((a,b)=>sk(a.toDate,a.toSesi).localeCompare(sk(b.toDate,b.toSesi))).pop();
   if(prevMan){const nx=tpAfter(prevMan.toDate,prevMan.toSesi);fd=nx.d;fs=nx.se;fromK=sk(fd,fs)}
   if(fromK>toK)continue;
   if(manual.some(x=>x.from>=fromK&&x.from<=toK))continue;
   autos.push({key:"auto:"+d,d:fd,fromDate:fd,fromSesi:fs,toDate:td,toSesi:ts,from:fromK,to:toK,inc:true,auto:true,rec:newPdm()});
  }
 });
 return[...manual,...autos].sort((a,b)=>a.from.localeCompare(b.from))};
const cyc=(S,k)=>{const a=pdmList(S);let hit=null;a.forEach(c=>{if(inCyc(c,k))hit=c});return hit};
const pdmLabel=c=>c?slotLbl(c.fromDate,c.fromSesi)+(c.toDate?" → "+slotLbl(c.toDate,c.toSesi):(c.to==="~"?" – berjalan":" s/d "+ds(c.to.slice(0,10))+" Pagi")):"";
const cycSlots=(c,maxD)=>{if(!c)return[];const end=c.toDate||(c.to!=="~"?c.to.slice(0,10):(maxD&&maxD>c.fromDate?maxD:c.fromDate)),out=[];
 for(let d=new Date(c.fromDate+"T00:00:00"),i=0;iso(d)<=end&&i<31;d.setDate(d.getDate()+1),i++){const k=iso(d),h=HARI[d.getDay()];["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(k,se)))out.push({d:k,se,h})})}return out};
const slotData=(D,se)=>{const tx={},jm={};Object.entries(D.tx).forEach(([k,t])=>{const[s,id]=k.split("|");if(s===se&&(sum(t)>0||t.st||t.m))tx[id]=t});Object.entries(D.jm||{}).forEach(([k,v])=>{const[s,c]=k.split("|");if(s===se&&v&&(v.a||v.b))jm[c]={a:v.a||"",b:v.b||""}});return{tx,ib:D.ib.filter(b=>b.sesi===se),...(Object.keys(jm).length?{jm}:{})}};
const cycSales=(S,c,live)=>{const r={reg:z(),ib:z()};if(!c)return r;
 Object.keys(S.days).forEach(d=>["Pagi","Sore"].forEach(se=>{if(!inCyc(c,sk(d,se)))return;const D=S.days[d],x=live?slotData(D,se):((D.sv||{})[se]||{}).data;if(!x)return;
  Object.values(x.tx).forEach(t=>P.forEach(p=>r.reg[p]+=t[p]||0));x.ib.forEach(b=>P.forEach(p=>r.ib[p]+=b[p]||0))}));
 return r};
const summary=r=>P.map(p=>{const j=r.reg[p]+r.ib[p];return{Produk:p,PDM:r.pdm[p],Reguler:r.reg[p],IB:r.ib[p],Total:j,BB:r.bb[p],Sisa:r.pdm[p]-j,Selisih:r.pdm[p]-j-r.bb[p]}});
/* total penjualan LHP per tanggal dihitung otomatis dari BK tersimpan (reguler + IB, Pagi + Sore) */
/* LHP = total terjual satu siklus PDM (semua sesi, reguler + IB), dicatat di tanggal terakhir PDM, sama seperti Realisasi BD&Real */
const lhpOf=(S,d)=>{const man=(S.lhpd||{})[d];if(man&&P.some(q=>+man[q]>0)){const o=z();P.forEach(q=>{o[q]=+man[q]||0});return o}const r=z();
 /* LHP hasil impor Report KP bersifat resmi sampai tanggal terakhir yang diimpor: tanggal tanpa LHP di rentang itu dianggap 0 (siklus PDM otomatis tidak boleh menambah lagi) */
 const lh=S.lhpd||{},ym0=d.slice(0,7),lastImp=Object.keys(lh).filter(k=>k.slice(0,7)===ym0&&P.some(q=>+lh[k][q]>0)).sort().pop();if(lastImp&&d<=lastImp)return r;
 pdmList(S).forEach(c=>{let any=false,last=null;Object.keys(S.days).sort().forEach(x=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(x,se))&&(S.days[x].sv||{})[se]){any=true;last=x}}));if(!any)return;const ed=c.toDate||(c.to!=="~"?c.to.slice(0,10):last);if(ed!==d)return;const cs=cycSales(S,c);P.forEach(q=>{r[q]+=cs.reg[q]+cs.ib[q]})});return r};
const rbCell=(S,c,d)=>{if(!d)return null;const v=((S.days[d]||{}).sv||{})[c.block.split(" ")[1]];if(!v)return null;return v.data.tx[c.id]||{}};
const KPP=["OM","OS","YO","YT"],KPN={OM:"YAKULT RASA MANGGA SINGLE PACK",OS:"YAKULT RASA STROBERI SINGLE PACK",YO:"YAKULT",YT:"YAKULT LIGHT"},BLN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],BLS=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"],KPDEF={tku:"YL0171 - DP JEMBER 1",area:"A0007417 - YL017107",nama:"ENDANG SETIOWATI",staff:"-",kode:"Y21000083",cabang:"YLB021 - YL BRANCH JEMBER",delivery:"2021-01-25",kk:"",est:""};
const colL=n=>{let s="";while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const rd1=x=>Math.round(x*10)/10;
const kpBuild=(S,ym)=>{
 const[y,m]=ym.split("-").map(Number),cut=new Date(y,m,0).getDate(),K=cut*2,A=5+K,NC=Math.max(A,20),pad=n=>String(n).padStart(2,"0"),kc={...KPDEF,...(S.kp||{})},cm={};
 S.customers.forEach(c=>{cm[c.id]=c});
 const cells={},mg=[],cl=(r,c)=>cells[r*512+c]||(cells[r*512+c]={s:{}}),
  put=(r,c,v,s)=>{const x=cl(r,c);if(v!==undefined&&v!==null)x.v=v;if(s)Object.assign(x.s,s)},
  box=(ra,ca,rb,cb,sd,w)=>{for(let r=ra;r<=rb;r++)for(let c=ca;c<=cb;c++){const s=cl(r,c).s;if(c===ca&&sd.includes("l"))s.bl=w||1;if(c===cb&&sd.includes("r"))s.br=w||1;if(r===ra&&sd.includes("t"))s.bt=w||1;if(r===rb&&sd.includes("b"))s.bb=w||1}},
  mrg=(ra,ca,rb,cb,v,s)=>{put(ra,ca,v,s);mg.push([ra,ca,rb,cb])},
  zk=()=>Array(K).fill(0),pz=()=>({OM:zk(),OS:zk(),YO:zk(),YT:zk()}),tt=a=>a.reduce((x,v)=>x+v,0),
  fill=(r,arr,nf,as)=>{arr.forEach((v,k)=>put(r,5+k,v,{nf}));put(r,A,as===undefined?tt(arr):as,{nf})};
 /* ---- kumpulkan data dari BK yang sudah disimpan ---- */
 const rum={jad:zk(),rk:zk(),ra:zk(),rb:zk(),cnt:pz(),bot:pz()},pb={rb:zk(),cnt:pz(),bot:pz(),rmBot:pz()},SEC=["Pasar","Sekolah","Kantor","Ruko","Toko"],sec={},ibr={},ibt=pz();
 SEC.forEach(n=>{sec[n]={rows:{},tot:pz()}});
 S.customers.forEach(c=>{const s=sec[c.cats[0]];if(s&&!s.rows[c.grp||c.id])s.rows[c.grp||c.id]={c,v:Array(K).fill(null)}});
 for(let i=1;i<=cut;i++){const d=ym+"-"+pad(i);["Pagi","Sore"].forEach((se,j)=>{const v=((S.days[d]||{}).sv||{})[se];if(!v)return;const k=(i-1)*2+j;if(slotRan(S,v))rum.jad[k]=jadOf(S,d,se);
  Object.entries(v.data.tx).forEach(([id,t])=>{const c=cm[id];if(!c)return;const sc=c.cats[0],n=sum(t),isPb=!!t.pb;
   if(sc==="Rumah"){/* N = tidak dikunjungi; - = rumah kosong; X = ada orang tidak beli */
    if(n>0){
     if(isPb){pb.rb[k]++;KPP.forEach(p=>{if(t[p]>0){pb.cnt[p][k]++;pb.bot[p][k]+=t[p];pb.rmBot[p][k]+=t[p]}})}
     else{rum.rb[k]++;rum.ra[k]++;rum.rk[k]++;KPP.forEach(p=>{if(t[p]>0){rum.cnt[p][k]++;rum.bot[p][k]+=t[p]}})}}
    else if(t.st==="X"){rum.ra[k]++;rum.rk[k]++}else if(t.st==="-"||t.st==="N")rum.rk[k]++;return}
   const s=sec[sc],rw=s&&s.rows[c.grp||id];if(!rw)return;
   if(n>0){const o=rw.v[k]&&!rw.v[k].st?rw.v[k]:{n:0,b:0};rw.v[k]={n:o.n+1,b:o.b+n};KPP.forEach(p=>{s.tot[p][k]+=t[p]||0});
    if(isPb){pb.rb[k]++;KPP.forEach(p=>{if(t[p]>0){pb.cnt[p][k]++;pb.bot[p][k]+=t[p]}})}}
   else if((t.st==="X"||t.st==="-"||t.st==="N")&&!rw.v[k])rw.v[k]={st:t.st==="X"?"x":t.st}});
  v.data.ib.forEach(b=>{const key=b.block+"|"+b.src,rw=ibr[key]=ibr[key]||{block:b.block,src:b.src,v:zk()};rw.v[k]+=sum(b);KPP.forEach(p=>{ibt[p][k]+=b[p]||0})})})}
 /* ---- judul dan header tanggal ---- */
 mrg(1,1,1,Math.min(20,A),"REPORT KONTROL PEMBINAAN YAKULT LADY",{b:1,h:"c"});
 mrg(3,1,3,2,"TKU",{b:1,h:"r"});mrg(3,3,3,4,kc.tku);mrg(3,18,3,19,"Nama",{b:1,h:"r"});put(3,20,kc.nama||null);
 mrg(4,1,4,2,"Area",{b:1,h:"r"});mrg(4,3,4,4,kc.area);mrg(4,18,4,19,"Staff",{b:1,h:"r"});put(4,20,kc.staff||null);
 mrg(5,1,5,2,"Periode",{b:1,h:"r"});mrg(5,3,5,4,BLN[m-1]+" "+y);
 const hs={b:1,h:"c",v:"c"};
 mrg(7,1,8,2,"POTENSI",hs);mrg(7,3,8,4,"TANGGAL",hs);box(7,1,8,2,"lrtb",2);box(7,3,8,4,"lrtb",2);
 for(let i=1;i<=cut;i++){const c=5+(i-1)*2;mrg(7,c,7,c+1,pad(i)+"-"+BLS[m-1],hs);box(7,c,7,c+1,"lrtb",2);put(8,c,"P",hs);put(8,c+1,"S",hs);box(8,c,8,c,"lrtb",2);box(8,c+1,8,c+1,"lrtb",2)}
 mrg(7,A,8,A,"AKUMULASI",hs);box(7,A,8,A,"lrtb",2);
 /* ---- bagian RUMAH (baris 9-55) ---- */
 mrg(9,1,55,1,"RUMAH",{b:1,v:"c"});mrg(9,2,11,2,"JML",hs);
 [["A : 0",12],["a : 0",13],["B : 0",14],["C : 0",15],["d : 0",16],["D : 0",17]].forEach(([t,r])=>put(r,2,t));
 put(36,2,"TOTAL RUMAH",{b:1});put(37,2,"B + C : 0");put(38,2,"A + a + B + C + D + d : 0");
 [[9,"JML KK (B+C)"],[10,"TARGET RB"],[11,"JML PLG"],[12,"RK"],[13,"RA"],[14,"RB"],[15,KPN.OM],[16,KPN.OS],[17,KPN.YO],[18,KPN.YT],[19,"BOTOL"],[20,KPN.OM],[21,KPN.OS],[22,KPN.YO],[23,KPN.YT]].forEach(([r,t])=>mrg(r,3,r,4,t,(r>=12&&r<=14)||r===19?{b:1}:undefined));
 mrg(24,3,33,3,"+PB",{b:1,v:"c"});put(24,4,"RB",{b:1});put(29,4,"BTL",{b:1});
 mrg(34,3,45,3,"+PHL",{b:1,v:"c"});put(34,4,"RK",{b:1});put(35,4,"RA",{b:1});put(36,4,"RB",{b:1});put(41,4,"BTL",{b:1});
 KPP.forEach((p,i)=>{put(25+i,4,KPN[p]);put(30+i,4,KPN[p]);put(37+i,4,KPN[p]);put(42+i,4,KPN[p]);put(47+i,4,KPN[p])});
 mrg(46,3,46,4,"Total Botol",{b:1,h:"c"});["S/RB","S/PLG","PLG/KK","RA/RK","RB/RA"].forEach((t,i)=>mrg(51+i,3,51+i,4,t,{b:1,h:"c"}));
 const botT=zk().map((_,k)=>KPP.reduce((a,p)=>a+rum.bot[p][k],0)),
  pbBotT=zk().map((_,k)=>KPP.reduce((a,p)=>a+pb.bot[p][k],0)),
  botAllT=zk().map((_,k)=>KPP.reduce((a,p)=>a+rum.bot[p][k]+pb.rmBot[p][k],0));
 fill(9,zk(),3);fill(10,zk(),3);/* JML PLG akumulasi = PLG di MINGGU TERAKHIR: dihitung mundur satu putaran penuh (14 sesi) dari sesi terakhir yang terisi. Contoh: tutup Rabu pagi minggu terakhir -> dihitung dari Rabu sore minggu sebelumnya sampai Rabu pagi. PB baru ikut jadi PLG setelah muncul di minggu berikutnya (jadOf sudah mengecualikan hari PB) */
 const wkPlg=a=>{let kL=-1;a.forEach((v,k)=>{if(v>0)kL=k});if(kL<0)return 0;let t=0;for(let k=Math.max(0,kL-13);k<=kL;k++)t+=a[k]||0;return t};
 fill(11,rum.jad,3,wkPlg(rum.jad));fill(12,rum.rk,3);fill(13,rum.ra,3);fill(14,rum.rb,3);
 KPP.forEach((p,i)=>{fill(15+i,rum.cnt[p],3);fill(20+i,rum.bot[p],3);fill(25+i,pb.cnt[p],3);fill(30+i,pb.bot[p],3);fill(47+i,zk().map((_,k)=>rum.bot[p][k]+pb.rmBot[p][k]),3)});
 fill(19,botT,3);fill(24,pb.rb,3);fill(29,pbBotT,3);for(let r=34;r<=45;r++)fill(r,zk(),3);fill(46,botAllT,3);
 const rat=(rk,ra,rb0,b,pbn)=>{const sr=(rb0+pbn)?rd1(b/(rb0+pbn)):0;return[sr,sr,0,rk?rd1(ra/rk*100):0,ra?rd1(rb0/ra*100):0]};
 for(let k=0;k<K;k++)rat(rum.rk[k],rum.ra[k],rum.rb[k],botAllT[k],pb.rb[k]).forEach((v,i)=>put(51+i,5+k,v,{nf:i===2?3:4}));
 rat(tt(rum.rk),tt(rum.ra),tt(rum.rb),tt(botAllT),tt(pb.rb)).forEach((v,i)=>put(51+i,A,v,{nf:i===2?3:4}));
 box(9,1,55,A,"lrtb");box(9,1,55,1,"r");box(9,4,55,4,"r");box(46,2,46,A,"tb");
 /* ---- header daftar nama + tiap kategori ---- */
 mrg(56,1,56,2,"NAMA",{b:1,h:"c"});put(56,3,"JML",{b:1,h:"c"});put(56,4,"HARI",{b:1,h:"c"});box(56,1,56,A,"tb");box(56,1,56,1,"l");box(56,2,56,2,"r");box(56,3,56,3,"lr");box(56,4,56,4,"r");box(56,A,56,A,"r");
 let r=57;const secs=[];
 const build=(label,list,tot,kind)=>{const n=list.length,top=r,tr=r+n,end=tr+4;
  mrg(top,1,end,1,label,{b:1,v:"c"});
  list.forEach((x,i)=>{const rr=top+i;let sn=0,sb=0;put(rr,2,(i+1)+". "+x.name);put(rr,4,x.hari);
   x.v.forEach((v,k)=>{if(!v)return;const c=5+k;
    if(v.st){put(rr,c,v.st,{h:"c"});return}
    if(kind==="plg"){put(rr,c,v.n>0?v.n+" / "+v.b:v.b,{h:"c"});sn+=v.n;sb+=v.b}else{put(rr,c,v.b,{h:"c",nf:3});sb+=v.b}});
   if(sb>0)put(rr,A,kind==="plg"?(sn>0?sn+" / "+sb:sb):sb,kind==="plg"?{h:"c"}:{nf:3})});
  const totT=zk().map((_,k)=>KPP.reduce((a,p)=>a+tot[p][k],0));
  mrg(tr,3,tr,4,"Total Botol",{b:1,h:"c"});fill(tr,totT,3);
  KPP.forEach((p,i)=>{mrg(tr+1+i,3,tr+1+i,4,KPN[p]);fill(tr+1+i,tot[p],3)});
  box(top,1,end,A,"lrtb");box(top,1,end,1,"r");box(top,4,end,4,"r");box(tr,2,tr,A,"tb");
  if(n>0&&kind==="num")for(let i=1;i<=cut;i++){const c=5+(i-1)*2;box(top,c,top+n-1,c,"l");box(top,c+1,top+n-1,c+1,"r")}
  secs.push({tot});r=end+1};
 SEC.forEach(nm=>{const s=sec[nm],list=Object.values(s.rows).filter(rw=>isCustActiveOn(rw.c,ym+"-01")||rw.v.some(Boolean)).sort((a,b)=>SLOTS.indexOf(a.c.block)-SLOTS.indexOf(b.c.block)).map(rw=>({name:rw.c.grp||rw.c.name,hari:rw.c.block,v:rw.v}));
  build(nm.toUpperCase(),list,s.tot,nm==="Toko"?"num":"plg")});
 build("IB",Object.values(ibr).sort((a,b)=>SLOTS.indexOf(a.block)-SLOTS.indexOf(b.block)||a.src.localeCompare(b.src)).map(x=>({name:x.src.toUpperCase(),hari:x.block,v:x.v.map(n=>n>0?{b:n}:null)})),ibt,"num");
 /* ---- total KP, total LHP, tanda tangan ---- */
 const kp0=r,totP=pz();KPP.forEach(p=>{for(let k=0;k<K;k++)totP[p][k]=rum.bot[p][k]+pb.rmBot[p][k]+secs.reduce((a,s)=>a+s.tot[p][k],0)});
 const totAll=zk().map((_,k)=>KPP.reduce((a,p)=>a+totP[p][k],0));
 mrg(kp0,1,kp0,4,"TOTAL PENJUALAN DI KP",{b:1});fill(kp0,totAll,3);
 KPP.forEach((p,i)=>{mrg(kp0+1+i,3,kp0+1+i,4,KPN[p]);fill(kp0+1+i,totP[p],3)});
 box(kp0,1,kp0+4,A,"lrtb");box(kp0,4,kp0+4,4,"r");
 const l0=kp0+5;let aT=0;const aP={OM:0,OS:0,YO:0,YT:0};
 mrg(l0,1,l0,4,"TOTAL PENJUALAN DI LHP",{b:1});KPP.forEach((p,i)=>mrg(l0+1+i,3,l0+1+i,4,KPN[p]));
 for(let i=1;i<=cut;i++){const L=lhpOf(S,ym+"-"+pad(i)),c=5+(i-1)*2,tot=KPP.reduce((a,p)=>a+(+L[p]||0),0);aT+=tot;
  mrg(l0,c,l0,c+1,tot,{h:"c",nf:3});KPP.forEach((p,j)=>{const v=+L[p]||0;aP[p]+=v;mrg(l0+1+j,c,l0+1+j,c+1,v,{h:"c",nf:3})})}
 put(l0,A,aT,{h:"c",nf:3});KPP.forEach((p,j)=>put(l0+1+j,A,aP[p],{h:"c",nf:3}));
 box(l0,1,l0+4,A,"lrtb");box(l0,4,l0+4,4,"r");
 const t1=l0+5;mrg(t1,1,t1+1,2,"TRANSAKSI",{b:1,v:"c"});put(t1,3,"STAFF");put(t1+1,3,"YL");box(t1,1,t1+1,A,"b");
 const W={};for(let c=1;c<=NC;c++)W[c]=c===1?13:c===2||c===4||c===20?35:25;
 return{cells,mg,nr:t1+1,nc:NC,A,cut,W,ym,kc}};
/* ---- tulis file .xlsx tanpa library tambahan (zip tanpa kompresi) ---- */
const crcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
const zipStore=files=>{const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 files.forEach(f=>{const nm=enc.encode(f.n),d=enc.encode(f.d),crc=crc32(d),sz=d.length,lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(lh.buffer),nm,d);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
  cd.push(new Uint8Array(ch.buffer),nm);off+=30+nm.length+sz});
 const cs=cd.reduce((a,b)=>a+b.length,0),en=new DataView(new ArrayBuffer(22));en.setUint32(0,0x06054b50,true);en.setUint16(8,files.length,true);en.setUint16(10,files.length,true);en.setUint32(12,cs,true);en.setUint32(16,off,true);
 return new Blob([...parts,...cd,new Uint8Array(en.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})};
const kpXlsx=Mx=>{
 const SH=Array.isArray(Mx)?Mx:[{n:"Worksheet",M:Mx}];
 const X=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),sty=[],sid={},bk=["0000"],bi=k=>{let i=bk.indexOf(k);if(i<0){i=bk.length;bk.push(k)}return i};
 const gs=s=>{const k=[s.b|0,s.h||"",s.v||"",s.nf|0,s.bl|0,s.br|0,s.bt|0,s.bb|0].join("|");if(!(k in sid)){sid[k]=sty.length+1;sty.push(s)}return sid[k]};
 const bodyOf=M=>{let sd="";
 for(let r=1;r<=M.nr;r++){let row="";
  for(let c=1;c<=M.nc;c++){const x=M.cells[r*512+c];if(!x)continue;const si=Object.keys(x.s).length?gs(x.s):0,ref=colL(c)+r;
   if(x.v===undefined)row+=`<c r="${ref}" s="${si}"/>`;
   else if(typeof x.v==="number")row+=`<c r="${ref}" s="${si}"><v>${x.v}</v></c>`;
   else row+=`<c r="${ref}" s="${si}" t="inlineStr"><is><t xml:space="preserve">${X(x.v)}</t></is></c>`}
  if(row)sd+=`<row r="${r}">${row}</row>`}
 return sd};
 const bodies=SH.map(x=>bodyOf(x.M));
 const AL={c:"center",l:"left",r:"right"},xfs=sty.map(s=>`<xf numFmtId="${s.nf|0}" fontId="${s.b?1:0}" fillId="0" borderId="${bi([s.bl|0,s.br|0,s.bt|0,s.bb|0].join(""))}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment${s.h?` horizontal="${AL[s.h]}"`:""} vertical="${s.v==="c"?"center":s.v==="t"?"top":"bottom"}" wrapText="1"/></xf>`).join("");
 const sd1=(n,v)=>v?`<${n} style="${v===2?"medium":"thin"}"><color auto="1"/></${n}>`:`<${n}/>`,
  bds=bk.map(k=>`<border>${sd1("left",+k[0])}${sd1("right",+k[1])}${sd1("top",+k[2])}${sd1("bottom",+k[3])}<diagonal/></border>`).join(""),
  fnt=b=>`<font>${b?"<b/>":""}<sz val="11"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/></font>`,
  NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const styles=`${H}<styleSheet ${NS}><fonts count="2">${fnt(0)}${fnt(1)}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="${bk.length}">${bds}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${sty.length+1}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xfs}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 const colsOf=M=>Object.keys(M.W).map(c=>`<col min="${c}" max="${c}" width="${M.W[c]}" customWidth="1"/>`).join("");
 const sheetOf=(M,sd)=>`${H}<worksheet ${NS}><dimension ref="A1:${colL(M.nc)}${M.nr}"/><sheetViews><sheetView workbookViewId="0">${M.fr===0?"":`<pane ySplit="${M.fr==null?8:M.fr}" topLeftCell="A${(M.fr==null?8:M.fr)+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${(M.fr==null?8:M.fr)+1}" sqref="A${(M.fr==null?8:M.fr)+1}"/>`}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="14.4"/><cols>${colsOf(M)}</cols><sheetData>${sd}</sheetData><mergeCells count="${M.mg.length}">${M.mg.map(([a,b,c,d])=>`<mergeCell ref="${colL(b)}${a}:${colL(d)}${c}"/>`).join("")}</mergeCells><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;
 const RT="http://schemas.openxmlformats.org/officeDocument/2006/relationships",PR="http://schemas.openxmlformats.org/package/2006/relationships";
 return zipStore([
  {n:"[Content_Types].xml",d:`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${SH.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
  {n:"_rels/.rels",d:`${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${RT}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
  {n:"xl/workbook.xml",d:`${H}<workbook ${NS} xmlns:r="${RT}"><sheets>${SH.map((x,i)=>`<sheet name="${X(String(x.n||"Sheet"+(i+1)).replace(/[\\/?*\[\]:]/g,"").slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>`},
  {n:"xl/_rels/workbook.xml.rels",d:`${H}<Relationships xmlns="${PR}">${SH.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${RT}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${SH.length+1}" Type="${RT}/styles" Target="styles.xml"/></Relationships>`},
  {n:"xl/styles.xml",d:styles},...SH.map((x,i)=>({n:`xl/worksheets/sheet${i+1}.xml`,d:sheetOf(x.M,bodies[i])}))])};
/* ---- tabel datar sederhana jadi lembar xlsx ---- */
const tblSheet=(head,rows)=>{const cells={},W={},bd={b:0,bl:1,br:1,bt:1,bb:1},put=(r,c,v,st)=>{cells[r*512+c]={v:(typeof v==="number"&&!isFinite(v))||v==null?"":v,s:st}};
 head.forEach((h,i)=>{put(1,i+1,h,{...bd,b:1,h:"c",v:"c"});W[i+1]=Math.min(40,Math.max(9,String(h).length+3))});
 rows.forEach((row,ri)=>row.forEach((v,i)=>{put(ri+2,i+1,v,{...bd,h:typeof v==="number"?"r":"l"});const l=String(v==null?"":v).length+2;if(l>W[i+1])W[i+1]=Math.min(40,l)}));
 return{nr:rows.length+1,nc:head.length,cells,W,mg:[],fr:1}};
/* ---- Real BK per varian: tiap blok (hari + sesi), pelanggan x tanggal x YO/OM/OS/YT, sama seperti menu Realisasi BK ---- */
const realBkSheet=(S,ym)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),eom=ym+"-"+String(n).padStart(2,"0"),ref=eom<today()?eom:today(),
 cells={},mg=[],W={1:30,2:11},bd={bl:1,br:1,bt:1,bb:1},put=(r,c,v,st)=>{cells[r*512+c]={v:v==null?"":v,s:st||{}}},
 hs={...bd,b:1,h:"c",v:"c"},ns={...bd,h:"c"},ls={...bd,h:"l"};let r=1,maxNc=1;
 SLOTS.forEach(blk=>{const[hn,se]=blk.split(" "),hi=HARI.indexOf(hn),wd=[];
  for(let i=1;i<=n;i++){const x=new Date(y,m-1,i);if(x.getDay()===hi)wd.push(ym+"-"+String(i).padStart(2,"0"))}
  const svOf=d=>((S.days[d]||{}).sv||{})[se],tx=(c,d)=>{const v=svOf(d);return v?(v.data.tx[c.id]||null):null},
   has=c=>wd.some(d=>{const t=tx(c,d);return t&&(sum(t)>0||t.st==="-"||t.st==="X"||t.st==="N"||String(t.m||"").trim())}),
   custs=S.customers.filter(c=>!c.inst&&c.block===blk&&(isCustActiveOn(c,ref)||has(c))).sort(custSort),
   srcs=[...new Set(wd.flatMap(d=>{const v=svOf(d);return v?v.data.ib.filter(b=>sum(b)>0).map(b=>b.src):[]}))];
  if(!custs.length&&!srcs.length)return;
  const nc=2+4*wd.length+4;if(nc>maxNc)maxNc=nc;
  put(r,1,blk.toUpperCase(),{b:1,h:"l"});mg.push([r,1,r,nc]);r++;
  put(r,1,"Pelanggan",hs);put(r+1,1,"",hs);mg.push([r,1,r+1,1]);put(r,2,"Kategori",hs);put(r+1,2,"",hs);mg.push([r,2,r+1,2]);
  const grp=(c0,lb)=>{put(r,c0,lb,hs);for(let k=1;k<4;k++)put(r,c0+k,"",hs);mg.push([r,c0,r,c0+3]);P.forEach((p,k)=>put(r+1,c0+k,p,hs))};
  wd.forEach((d,i)=>grp(3+i*4,hn.slice(0,3)+" "+dmy(d)));grp(3+wd.length*4,"TOTAL");r+=2;
  const rowOf=(lb,kt,getv)=>{put(r,1,lb,ls);put(r,2,kt,ls);const tot=z();
   wd.forEach((d,i)=>{const v=getv(d),c0=3+i*4,qn=v?sum(v):0,isPb=!!(v&&v.pb&&qn>0),pbTxt=isPb?(v.pbType==="refresh"?"PB-R":"PB"):"",mt=v&&v.m?String(v.m).trim():"",stTxt=v&&(v.st==="-"||v.st==="X"||v.st==="N")?v.st:"";
    if(qn>0){const fp=P.find(p=>(v[p]||0)>0),tag=[pbTxt,mt].filter(Boolean).join(" · ");
     P.forEach((p,k)=>{const q=v[p]||0;tot[p]+=q;const val=q>0?(p===fp&&tag?q+"\n"+tag:q):"";put(r,c0+k,val,p===fp&&tag?{...ns,v:"c"}:ns)})}
    else if(stTxt||mt){const txt=[stTxt,mt].filter(Boolean).join(" · ");
     for(let k=0;k<4;k++)put(r,c0+k,k===0?txt:"",{...ns,b:!!stTxt,v:"c"});mg.push([r,c0,r,c0+3])}
    else P.forEach((_,k)=>put(r,c0+k,"",ns))});
   P.forEach((p,k)=>put(r,3+wd.length*4+k,tot[p]>0?tot[p]:"",{...ns,b:1}));r++};
  custs.forEach(c=>rowOf(c.name+(c.jabatan?" · "+c.jabatan:"")+(c.grp&&!c.jabatan?" · "+c.grp:""),c.cats[0],d=>tx(c,d)));
  srcs.forEach(src=>rowOf("IB "+src,"IB",d=>{const v=svOf(d),o=z();if(v)v.data.ib.filter(b=>b.src===src).forEach(b=>P.forEach(p=>{o[p]+=b[p]||0}));return o}));
  put(r,1,"TOTAL",{...ls,b:1});put(r,2,"",ls);
  const tt=z();wd.forEach((d,i)=>{const v=svOf(d),o=z();if(v){Object.values(v.data.tx).forEach(t=>P.forEach(p=>{o[p]+=t[p]||0}));v.data.ib.forEach(b=>P.forEach(p=>{o[p]+=b[p]||0}))}P.forEach((p,k)=>{tt[p]+=o[p];put(r,3+i*4+k,o[p]>0?o[p]:"",{...ns,b:1})})});
  P.forEach((p,k)=>put(r,3+wd.length*4+k,tt[p]>0?tt[p]:"",{...ns,b:1}));r+=2});
 if(r===1)put(1,1,"Tidak ada data BK tersimpan di bulan ini",{b:1});
 for(let c=3;c<=maxNc;c++)W[c]=7;
 return{nr:Math.max(1,r-1),nc:maxNc,cells,W,mg,fr:0}};
/* ---- lembar M jadi halaman PDF (landscape) ---- */
const mToPdf=(d,M,title,first)=>{
 if(!first)d.addPage("a4","landscape");
 d.setFontSize(11);d.text(title,6,8);
 const cov={},mgA={},AL={c:"center",l:"left",r:"right"},body=[];
 M.mg.forEach(([ra,ca,rb,cb])=>{mgA[ra*512+ca]=[rb-ra+1,cb-ca+1];for(let r=ra;r<=rb;r++)for(let c=ca;c<=cb;c++)if(r!==ra||c!==ca)cov[r*512+c]=1});
 for(let r=1;r<=M.nr;r++){const row=[];
  for(let c=1;c<=M.nc;c++){if(cov[r*512+c])continue;const x=M.cells[r*512+c],sp=mgA[r*512+c],v=x&&x.v!=null?x.v:"",cell={content:typeof v==="number"?String(Math.round(v*100)/100):String(v)};
   if(sp){if(sp[0]>1)cell.rowSpan=sp[0];if(sp[1]>1)cell.colSpan=sp[1]}
   if(x&&x.s){const st={};if(x.s.b)st.fontStyle="bold";if(x.s.h&&AL[x.s.h])st.halign=AL[x.s.h];if(Object.keys(st).length)cell.styles=st}
   row.push(cell)}
  if(row.length)body.push(row)}
 d.autoTable({startY:11,body,theme:"grid",styles:{fontSize:M.nc>20?4.5:7,cellPadding:0.7,lineWidth:0.1,lineColor:[120,120,120],textColor:0,overflow:"linebreak"},horizontalPageBreak:true,horizontalPageBreakRepeat:0,margin:{left:6,right:6,top:11,bottom:8}})};
/* ---- tampilan layar: tabel yang sama dengan isi Excel ---- */
const KPGrid=({M,lock,z:Z=1})=>{
 const mgA={},cov={};
 M.mg.forEach(([ra,ca,rb,cb])=>{mgA[ra*512+ca]=[rb-ra+1,cb-ca+1];for(let r=ra;r<=rb;r++)for(let c=ca;c<=cb;c++)if(r!==ra||c!==ca)cov[r*512+c]=1});
 const wd=c=>Math.round((c===1?38:c===2?104:c===3?96:c===4?88:c===M.A?64:44)*Z),offs=[0,0,38,142,238].map(x=>Math.round(x*Z)),bw=w=>w===2?"2px solid #111":"1px solid #333",rows=[];
 for(let r=1;r<=M.nr;r++){const tds=[];
  for(let c=1;c<=M.nc;c++){const k=r*512+c;if(cov[k])continue;const x=M.cells[k],s=x?x.s:{},v=x?x.v:undefined,sp=mgA[k],hd=r===7||r===8,
   css={padding:"0 "+Math.round(3*Z)+"px",lineHeight:Math.round(19*Z)+"px",overflow:"hidden",whiteSpace:"nowrap",textOverflow:"ellipsis",border:"1px solid #eceff4",fontWeight:s.b?700:400,textAlign:s.h==="c"?"center":s.h==="r"?"right":typeof v==="number"?"right":"left",verticalAlign:s.v==="c"?"middle":"bottom",background:hd?"#f1f5f9":"#fff",color:"#0f172a"};
   if(s.bl)css.borderLeft=bw(s.bl);if(s.br)css.borderRight=bw(s.br);if(s.bt)css.borderTop=bw(s.bt);if(s.bb)css.borderBottom=bw(s.bb);
   if(hd){css.position="sticky";css.top=r===7?0:Math.round(20*Z);css.zIndex=5}
   if(lock&&c<=4){css.position="sticky";css.left=offs[c];css.zIndex=hd?7:4}
   tds.push(<td key={c} rowSpan={sp&&sp[0]>1?sp[0]:undefined} colSpan={sp&&sp[1]>1?sp[1]:undefined} style={css}>{typeof v==="number"?v.toLocaleString("id-ID",s.nf===4?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:0}):v}</td>)}
  rows.push(<tr key={r} style={{height:Math.round(20*Z)}}>{tds}</tr>)}
 const cw=Array.from({length:M.nc},(_,i)=>wd(i+1));
 return<table style={{borderCollapse:"collapse",tableLayout:"fixed",width:cw.reduce((a,b)=>a+b,0),fontSize:11*Z}}><colgroup>{cw.map((w,i)=><col key={i} style={{width:w}}/>)}</colgroup><tbody>{rows}</tbody></table>};

const monStats=(S,ym)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),cm={};S.customers.forEach(c=>{cm[c.id]=c});
 const R={n,dv:Array.from({length:n},z),days:Array.from({length:n},()=>0),dayCat:Array.from({length:n},()=>({})),daySe:Array.from({length:n},()=>({Pagi:0,Sore:0})),cat:{},vr:z(),tk:z(),rk:0,ra:0,rb:0,plg:0,tot:0,act:0,bb:0};
 const pdms=pdmList(S),cycEnd={};
 pdms.forEach(c=>{let any=false,last=null;
  Object.keys(S.days).sort().forEach(d=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(d,se))&&(S.days[d].sv||{})[se]){any=true;last=d}}));
  if(!any)return;const ed=c.toDate||(c.to!=="~"?c.to.slice(0,10):last);cycEnd[c.key]=ed;
  });
 Object.keys(S.days).sort().forEach(d=>["Pagi","Sore"].forEach(se=>{const v=((S.days[d]||{}).sv||{})[se];if(!v)return;
  const c=cyc(S,sk(d,se)),ed=c?cycEnd[c.key]:null;
  if(!ed)return;const ownerYm=ed.slice(0,7);
  if(ownerYm!==ym)return;
  const chartD=d.slice(0,7)===ym?d:ed,idx=Math.max(0,Math.min(n-1,(+chartD.slice(8)||1)-1));
  if(slotRan(S,v))R.plg+=jadOf(S,d,se);
  Object.entries(v.data.tx).forEach(([id,t])=>{const cu=cm[id],q=sum(t),ct=cu?cu.cats[0]:"Lainnya";
   if(q>0){R.days[idx]+=q;R.dayCat[idx][ct]=(R.dayCat[idx][ct]||0)+q;R.daySe[idx][se]+=q;R.tot+=q;R.cat[ct]=(R.cat[ct]||0)+q;P.forEach(p=>{R.vr[p]+=t[p]||0;R.dv[idx][p]+=t[p]||0;if(ct==="Toko")R.tk[p]+=t[p]||0})}
   if(ct==="Rumah"){if(q>0){R.rb++;if(!t.pb){R.ra++;R.rk++}}else if(t.st==="X"){R.ra++;R.rk++}else if(t.st==="-"||t.st==="N")R.rk++}});
  v.data.ib.forEach(b=>{const q=sum(b);R.days[idx]+=q;R.dayCat[idx].IB=(R.dayCat[idx].IB||0)+q;R.daySe[idx][se]+=q;R.tot+=q;R.cat.IB=(R.cat.IB||0)+q;P.forEach(p=>{R.vr[p]+=b[p]||0;R.dv[idx][p]+=b[p]||0})})}));
 R.act=R.days.filter(x=>x>0).length;R.bb=bdBuild(S,ym,false).tbReal;return R};
/* sesi (Pagi/Sore) di tanggal d yang benar-benar sudah ada isinya (ada angka/X/-/N atau IB); sesi kosong hasil impor tidak dihitung */
const sesDone=(S,d)=>["Pagi","Sore"].filter(se=>{const sv=((S.days[d]||{}).sv||{})[se];return !!sv&&(Object.values((sv.data||{}).tx||{}).some(t=>t&&(sum(t)>0||t.st))||((sv.data||{}).ib||[]).length>0)});
/* Tanggal realisasi terakhir = tanggal terbaru yang punya isi BK. Tanggal SEBELUM/SAMA dengan ini dianggap sudah terealisasi:
   potensi yang terjadwal tapi tanpa transaksi di tanggal itu berarti memang tidak ada transaksi (bukan "belum diisi"). */
const lastRealDate=S=>{let last=null;Object.keys(S.days||{}).forEach(d=>{if(sesDone(S,d).length&&(!last||d>last))last=d});return last};
const schedSlots=(S,d)=>{const out=[],hr=HARI[new Date(d+"T00:00:00").getDay()];["Pagi","Sore"].forEach(se=>{const blk=hr+" "+se,cats=new Set();S.customers.forEach(c=>{if(c.inst||c.block!==blk||!isCustActiveOn(c,d))return;cats.add(c.cats[0]||"Lainnya")});cats.forEach(cat=>out.push({cat,se}))});return out};
const emptySlots=(S,d,lastReal)=>{
 if(!lastReal||d>lastReal)return[];
 const raw=dayBkDetail(S,d,null),pr=dayBkDetail(S,addDays(d,-7),null),done=d===lastReal?sesDone(S,d):["Pagi","Sore"];
 return schedSlots(S,d).filter(x=>done.includes(x.se)&&!((raw.catSe[x.cat]||{})[x.se]>0)).map(x=>({...x,prevTot:(pr.catSe[x.cat]||{})[x.se]||0}));
};
const emptyTxt=e=>e.map(x=>x.cat+" "+x.se+(x.prevTot>0?` (minggu lalu ${fmt(x.prevTot)} btl)`:"")).join(", ");
const dayBkDetail=(S,d,ownerYm,onlySe)=>{
 const cm={};S.customers.forEach(c=>{cm[c.id]=c});
 const pdms=pdmList(S),cycEnd={};
 if(ownerYm){pdms.forEach(c=>{let any=false,last=null;Object.keys(S.days).sort().forEach(x=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(x,se))&&(S.days[x].sv||{})[se]){any=true;last=x}}));if(any)cycEnd[c.key]=c.toDate||(c.to!=="~"?c.to.slice(0,10):last)})}
 const out={d,hasData:false,tot:0,se:{Pagi:0,Sore:0},cats:{},catSe:{},items:{},pbN:0,pbBot:0,plg:0,rk:0,ra:0,rb:0,rbReg:0,catDrivers:{},miss:{}};
 const pushMiss=(cat,bucket,item)=>{const m=(out.miss[cat]=out.miss[cat]||{kosong:[],tolak:[],noVisit:[],zero:[]});m[bucket].push(item)};
 const addSlot=(sd0,slotD,slotSe)=>{
  if(onlySe&&!onlySe.includes(slotSe))return;
  const sv=((S.days[slotD]||{}).sv||{})[slotSe];if(!sv)return;
  out.hasData=true;
  const blk=HARI[new Date(slotD+"T00:00:00").getDay()]+" "+slotSe,rmRan=slotRan(S,sv),txMap=sv.data.tx||{},missSeen=new Set();
  if(rmRan)out.plg+=jadOf(S,slotD,slotSe);
  Object.entries(txMap).forEach(([id,t])=>{
   const cu=cm[id],q=sum(t),cat=cu?cu.cats[0]:"Lainnya",nm=cu?(cu.name+(cu.jabatan?" · "+cu.jabatan:"")):"Pelanggan",grp=cu&&cu.grp?cu.grp:"";
   if(cat==="Rumah"){if(q>0){out.rb++;if(!t.pb){out.rbReg++;out.ra++;out.rk++}}else if(t.st==="X"){out.ra++;out.rk++}else if(t.st==="-"||t.st==="N")out.rk++}
   const cur=out.items[id]||(out.items[id]={key:id,name:nm,cat,grp,tot:0,pagi:0,sore:0,pb:false,st:"",m:""});
   if(q>0){
    out.tot+=q;out.se[slotSe]+=q;out.cats[cat]=(out.cats[cat]||0)+q;(out.catSe[cat]=out.catSe[cat]||{})[slotSe]=((out.catSe[cat]||{})[slotSe]||0)+q;
    cur.tot+=q;if(slotSe==="Pagi")cur.pagi+=q;else cur.sore+=q;
    if(t.pb){cur.pb=true;out.pbN++;out.pbBot+=q;const drv=(out.catDrivers[cat]=out.catDrivers[cat]||{pbN:0,pbBot:0});drv.pbN++;drv.pbBot+=q}
   }else if(cu&&!cu.inst){
    missSeen.add(id);
    const st=t.st||"";
    if(cat==="Rumah"&&st!="-"&&st!=="X"&&st!=="N")return;
    const bk=st==="-"?"kosong":st==="X"?"tolak":st==="N"?"noVisit":"zero";
    pushMiss(cat,bk,{id,name:nm,grp,se:slotSe,st,m:t.m||""});
   }
   if(t.st&&!cur.tot)cur.st=t.st;
   if(t.m)cur.m=cur.m?cur.m+"; "+t.m:t.m;
  });
  S.customers.forEach(c=>{
   if(c.inst||c.block!==blk||!isCustActiveOn(c,slotD)||(c.pbDate&&slotD<=c.pbDate))return;
   if(txMap[c.id]||missSeen.has(c.id))return;
   const cat=c.cats[0]||"Lainnya";
   if(cat==="Rumah")return;
   pushMiss(cat,"zero",{id:c.id,name:c.name+(c.jabatan?" · "+c.jabatan:""),grp:c.grp||"",se:slotSe,st:"",m:""});
  });
  (sv.data.ib||[]).forEach(b=>{
   const q=sum(b);if(q<=0)return;
   const src=b.src||"Lainnya",key="ib:"+src;
   out.tot+=q;out.se[slotSe]+=q;out.cats.IB=(out.cats.IB||0)+q;(out.catSe.IB=out.catSe.IB||{})[slotSe]=((out.catSe.IB||{})[slotSe]||0)+q;
   const cur=out.items[key]||(out.items[key]={key,name:"IB "+src,cat:"IB",grp:"",tot:0,pagi:0,sore:0,pb:false,st:"",m:""});
   cur.tot+=q;if(slotSe==="Pagi")cur.pagi+=q;else cur.sore+=q;
  });
 };
 if(ownerYm){
  Object.keys(S.days).sort().forEach(sd0=>["Pagi","Sore"].forEach(se=>{
   if(!((S.days[sd0]||{}).sv||{})[se])return;
   const c=cyc(S,sk(sd0,se)),ed=c?cycEnd[c.key]:null;
   if(!ed||ed.slice(0,7)!==ownerYm)return;
   const chartD=sd0.slice(0,7)===ownerYm?sd0:ed;
   if(chartD===d)addSlot(sd0,sd0,se);
  }));
 }else{
  ["Pagi","Sore"].forEach(se=>{if(((S.days[d]||{}).sv||{})[se])addSlot(d,d,se)});
 }
 return out;
};
const bkDatesOf=(S,ym)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),out=[];for(let i=1;i<=n;i++){const d=ym+"-"+String(i).padStart(2,"0");if(dayBkDetail(S,d,ym).hasData)out.push(d)}return out};
const dayEval=(S,ym,d)=>{
 const cur=dayBkDetail(S,d,ym),allItems=Object.values(cur.items);
 const rankCats=Object.entries(cur.cats).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([cat,tot])=>{
  const cItems=allItems.filter(x=>x.cat===cat&&x.tot>0).sort((a,b)=>b.tot-a.tot);
  const drv=cur.catDrivers[cat]||{pbN:0,pbBot:0};
  return{cat,tot,pct:cur.tot?tot/cur.tot*100:0,top:cItems.slice(0,3),pbN:drv.pbN,pbBot:drv.pbBot,cnt:cItems.length};
 });
 const insights=[];
 if(rankCats.length){
  const topC=rankCats[0],t1=topC.top[0];
  let msg=`Potensi tertinggi ${topC.cat} (${Math.round(topC.pct)}%)`;
  if(topC.cat==="IB"&&t1)msg+=` — terbesar ${t1.name} (${t1.tot} btl)`;
  else if(topC.pbN>0&&topC.pbBot>=topC.tot*0.3)msg+=` — dorongan ${topC.pbN} PB (+${topC.pbBot} btl)`;
  else if(t1&&t1.tot>=topC.tot*0.25)msg+=` — terbesar ${t1.name} (${t1.tot} btl)`;
  insights.push(msg);
  const ibRow=rankCats.find(x=>x.cat==="IB");
  if(ibRow&&topC.cat!=="IB"&&ibRow.pct>=20&&ibRow.top[0])insights.push(`${ibRow.top[0].name} menyumbang ${ibRow.top[0].tot} btl (${Math.round(ibRow.top[0].tot/cur.tot*100)}%)`);
 }
 if(cur.tot>0){
  if(cur.se.Pagi>0&&cur.se.Sore>0)insights.push(cur.se.Pagi>=cur.se.Sore?`Dominan Pagi (${cur.se.Pagi} vs Sore ${cur.se.Sore})`:`Dominan Sore (${cur.se.Sore} vs Pagi ${cur.se.Pagi})`);
  if(cur.pbN>0)insights.push(`Total ${cur.pbN} transaksi PB (+${cur.pbBot} btl)`);
  if(cur.plg>0)insights.push(`Rumah beli ${cur.rb} dari ${cur.plg} jadwal (${Math.round(cur.rb/cur.plg*100)}%)`);
 }
 const lastReal=lastRealDate(S),sesCur=sesDone(S,d),sesLim=(sesCur.length===1&&(!lastReal||d>=lastReal))?sesCur:null,empty=emptySlots(S,d,lastReal);
 if(empty.length)insights.push(`Tidak ada transaksi di: ${emptyTxt(empty)}. Tanggal ini sebelum/sama dengan realisasi terakhir (${ds(lastReal)}), jadi dihitung nol, bukan belum diisi.`);
 const buildCmp=(targetD,dir)=>{
  const other=dayBkDetail(S,targetD,null,sesLim);
  const before=dir==="next"?cur:other,after=dir==="next"?other:cur;
  const catSet=new Set([...Object.keys(before.cats),...Object.keys(after.cats)]);
  const catDiffs=[...catSet].map(cat=>{const b=before.cats[cat]||0,a=after.cats[cat]||0;return{cat,before:b,after:a,diff:a-b}}).filter(x=>x.before>0||x.after>0).sort((u,v)=>Math.abs(v.diff)-Math.abs(u.diff));
  const keySet=new Set([...Object.keys(before.items),...Object.keys(after.items)]);
  const stops=[],downs=[],ups=[];
  keySet.forEach(k=>{
   const b=before.items[k],a=after.items[k],bv=b?b.tot:0,av=a?a.tot:0,diff=av-bv;
   if(!bv&&!av)return;
   const ref=a||b,row={key:k,name:ref.name,cat:ref.cat,grp:ref.grp,before:bv,after:av,diff,st:(a&&a.st)||"",m:(a&&a.m)||(b&&b.m)||"",pb:!!(a&&a.pb)};
   if(bv>0&&av===0)stops.push(row);
   else if(diff<0)downs.push(row);
   else if(diff>0)ups.push(row);
  });
  stops.sort((u,v)=>v.before-u.before);
  downs.sort((u,v)=>u.diff-v.diff);
  ups.sort((u,v)=>v.diff-u.diff);
  return{targetD,dir,hasOther:other.hasData,beforeTot:before.tot,afterTot:after.tot,diff:after.tot-before.tot,catDiffs,stops,downs,ups};
 };
 const dPrev=addDays(d,-7),dNext=addDays(d,7);
 return{cur,rankCats,insights,empty,lastReal,prev:buildCmp(dPrev,"prev"),next:buildCmp(dNext,"next")};
};
const weekEval=(S,ym,weeks,wIdx)=>{
 const w=weeks[wIdx];if(!w)return null;
 const curMap={},prevMap={};
 const limMap={};
 const lastReal=lastRealDate(S);
 w.days.forEach(d=>{const sc=sesDone(S,d);limMap[d]=(sc.length===1&&(!lastReal||d>=lastReal))?sc:null;curMap[d]=dayBkDetail(S,d,ym);prevMap[d]=dayBkDetail(S,addDays(d,-7),null,limMap[d])});
 const activeDays=w.days.filter(d=>curMap[d].hasData);
 const matchedDays=w.days.filter(d=>curMap[d].hasData&&prevMap[d].hasData);
 const hasSameCmp=matchedDays.length>0;
 const accInit=()=>({tot:0,se:{Pagi:0,Sore:0},cats:{},items:{},pbN:0,pbBot:0,plg:0,rk:0,ra:0,rb:0,rbReg:0,actDays:0,hasData:false,rmKosong:0,rmTolak:0,rmNoVisit:0});
 const mergeDay=(acc,det)=>{
  if(det.hasData)acc.hasData=true;
  if(det.tot>0)acc.actDays++;
  acc.tot+=det.tot;acc.se.Pagi+=det.se.Pagi;acc.se.Sore+=det.se.Sore;
  acc.pbN+=det.pbN;acc.pbBot+=det.pbBot;
  acc.plg+=det.plg;acc.rk+=det.rk;acc.ra+=det.ra;acc.rb+=det.rb;acc.rbReg+=det.rbReg;
  const rm=det.miss&&det.miss.Rumah;
  if(rm){acc.rmKosong+=rm.kosong.length;acc.rmTolak+=rm.tolak.length;acc.rmNoVisit+=rm.noVisit.length}
  Object.entries(det.cats).forEach(([c,v])=>{acc.cats[c]=(acc.cats[c]||0)+v});
  Object.values(det.items).forEach(it=>{
   const x=acc.items[it.key]||(acc.items[it.key]={key:it.key,name:it.name,cat:it.cat,grp:it.grp,tot:0,pb:false});
   x.tot+=it.tot;if(it.pb)x.pb=true;
  });
 };
 const curFullAcc=accInit(),curAcc=accInit(),prevAcc=accInit(),prevFullAcc=accInit();
 w.days.forEach(d=>{mergeDay(curFullAcc,curMap[d]);mergeDay(prevFullAcc,prevMap[d])});
 matchedDays.forEach(d=>{mergeDay(curAcc,curMap[d]);mergeDay(prevAcc,prevMap[d])});
 const daily=w.days.map(d=>{const c=curMap[d],p=prevMap[d],dw=new Date(d+"T00:00:00").getDay(),matched=c.hasData&&p.hasData;return{d,prevD:p.d,dw,lbl:HARI[dw].slice(0,3),tglNum:+d.slice(8),cur:c,prev:p,diff:c.tot-p.tot,matched,inEval:c.hasData}});
 const catSet=new Set([...Object.keys(curAcc.cats),...Object.keys(prevAcc.cats)]);
 const catDiffs=[...catSet].map(cat=>{const b=prevAcc.cats[cat]||0,a=curAcc.cats[cat]||0;return{cat,before:b,after:a,diff:a-b,pct:b>0?(a-b)/b*100:null}}).filter(x=>x.before>0||x.after>0).sort((u,v)=>Math.abs(v.diff)-Math.abs(u.diff));
 const keySet=new Set([...Object.keys(curAcc.items),...Object.keys(prevAcc.items)]);
 const stops=[],downs=[],ups=[];
 keySet.forEach(k=>{
  const b=prevAcc.items[k],a=curAcc.items[k],bv=b?b.tot:0,av=a?a.tot:0,diff=av-bv;
  if(!bv&&!av)return;
  const ref=a||b,row={key:k,name:ref.name,cat:ref.cat,grp:ref.grp,before:bv,after:av,diff,pb:!!(a&&a.pb)};
  if(bv>0&&av===0)stops.push(row);
  else if(diff<0)downs.push(row);
  else if(diff>0)ups.push(row);
 });
 stops.sort((u,v)=>v.before-u.before);
 downs.sort((u,v)=>u.diff-v.diff);
 ups.sort((u,v)=>v.diff-u.diff);
 const diff=curAcc.tot-prevAcc.tot,pct=prevAcc.tot>0?diff/prevAcc.tot*100:null;
 const isPartial=matchedDays.length>0&&matchedDays.length<w.days.length;
 const dayNm=d=>HARI[new Date(d+"T00:00:00").getDay()].slice(0,3);
 const limNote=(()=>{const x=matchedDays.map(d=>limMap[d]&&limMap[d][0]).filter(Boolean);return x.length?" · sesi "+[...new Set(x)].join("/")+" saja":""})();
 const scopeLbl0=matchedDays.length===0?"minggu ini":(matchedDays.length===1?dayNm(matchedDays[0])+" ("+ds(matchedDays[0])+")":(matchedDays.length<=3?matchedDays.map(dayNm).join(", "):dayNm(matchedDays[0])+"–"+dayNm(matchedDays[matchedDays.length-1])+" ("+matchedDays.length+" hr)"));
 const scopeLbl=scopeLbl0+limNote;
 const insights=[];
 if(curFullAcc.hasData){
  if(!hasSameCmp){
   insights.push(`Total minggu ini: ${fmt(curFullAcc.tot)} btl (${activeDays.length} hari tercatat). Belum ada data hari yang sama di minggu lalu untuk dibandingkan.`);
  }else{
   const pTxt=pct!==null?` (${diff>=0?"+":""}${Math.round(pct)}%)`:"";
   if(diff>0)insights.push(`Hari sama (${scopeLbl}): naik +${fmt(diff)} btl${pTxt} dibanding minggu lalu (${fmt(prevAcc.tot)} → ${fmt(curAcc.tot)} btl).`);
   else if(diff<0)insights.push(`Hari sama (${scopeLbl}): turun ${fmt(diff)} btl${pTxt} dibanding minggu lalu (${fmt(prevAcc.tot)} → ${fmt(curAcc.tot)} btl).`);
   else insights.push(`Hari sama (${scopeLbl}): sama dengan minggu lalu (${fmt(curAcc.tot)} btl).`);
   const posCats=catDiffs.filter(x=>x.diff>0).sort((a,b)=>b.diff-a.diff),negCats=catDiffs.filter(x=>x.diff<0).sort((a,b)=>a.diff-b.diff);
   if(diff>=0&&posCats.length){
    insights.push(`Naik terutama dari ${posCats.slice(0,2).map(x=>`${x.cat} (+${fmt(x.diff)})`).join(" dan ")}${negCats.length?`; tertahan di ${negCats[0].cat} (${fmt(negCats[0].diff)})`:""}.`);
   }else if(diff<0&&negCats.length){
    insights.push(`Turun terutama di ${negCats.slice(0,2).map(x=>`${x.cat} (${fmt(x.diff)})`).join(" dan ")}${posCats.length?`; terbantu oleh ${posCats[0].cat} (+${fmt(posCats[0].diff)})`:""}.`);
   }
  }
  const refCur=hasSameCmp?curAcc:curFullAcc,refPrev=hasSameCmp?prevAcc:prevFullAcc;
  if(refCur.plg>0||(hasSameCmp&&refPrev.plg>0)){
   const r1=refCur.plg?Math.round(refCur.rb/refCur.plg*100):0,r0=refPrev.plg?Math.round(refPrev.rb/refPrev.plg*100):0;
   const rbMsg=hasSameCmp&&refPrev.plg?`Rumah beli (RB vs PLG): ${fmt(refPrev.rb)}/${fmt(refPrev.plg)} (${r0}%) → ${fmt(refCur.rb)}/${fmt(refCur.plg)} (${r1}%)`:`Rumah beli (RB vs PLG): ${fmt(refCur.rb)} dari ${fmt(refCur.plg)} jadwal (${r1}%)`;
   const kend=[refCur.rmKosong?`${refCur.rmKosong} tdk ketemu (-)`:null,refCur.rmTolak?`${refCur.rmTolak} gak beli (X)`:null].filter(Boolean).join(", ");
   insights.push(rbMsg+(kend?`; kendala ${kend}`:"")+".");
  }
  if(hasSameCmp&&(curAcc.pbN>0||prevAcc.pbN>0))insights.push(`Pelanggan Baru (PB): ${prevAcc.pbN}× (${fmt(prevAcc.pbBot)} btl) → ${curAcc.pbN}× (${fmt(curAcc.pbBot)} btl).`);
  const topIb=[...ups,...downs,...stops].filter(x=>x.cat==="IB"&&Math.abs(x.diff)>=15).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))[0];
  if(topIb)insights.push(`${topIb.name}: ${fmt(topIb.before)}→${fmt(topIb.after)} btl (${topIb.diff>0?"+":""}${fmt(topIb.diff)}).`);
 }
 const emptyDays=w.days.map(d=>({d,e:emptySlots(S,d,lastReal)})).filter(x=>x.e.length);
 if(emptyDays.length)insights.push(`Tidak ada transaksi (sudah terealisasi, dihitung nol): ${emptyDays.slice(0,4).map(x=>dayNm(x.d)+" "+ds(x.d)+" → "+emptyTxt(x.e)).join("; ")}${emptyDays.length>4?`; +${emptyDays.length-4} hari lain`:""}.`);
 return{w,wIdx,isPartial,hasSameCmp,scopeLbl,activeDays,emptyDays,matchedDays,daily,curFull:curFullAcc,cur:curAcc,prev:prevAcc,prevFull:prevFullAcc,diff,pct,catDiffs,stops,downs,ups,insights};
};
const dashDiv=ym=>{const[y,m]=ym.split("-").map(Number),nD=new Date(y,m,0).getDate(),nowYm=today().slice(0,7);if(ym>nowYm)return 0;if(ym<nowYm)return nD;return Math.min(nD,+today().slice(8))};
const evBuild=(S,ym)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),T0=today(),cm={},ev=S.ev||{},rows=[],cv=z();S.customers.forEach(c=>{cm[c.id]=c});
 /* HARI INI mengikuti BD&Real: total siklus PDM dicatat di tanggal terakhir PDM (bulan ini + bulan lalu untuk pembanding minggu lalu) */
 const bdv={},bdb={};[iso(new Date(y,m-2,1)).slice(0,7),ym].forEach(mm=>bdBuild(S,mm,false).rows.forEach(x=>{if(x.real){bdv[x.d]=x.v;bdb[x.d]=x.bb}}));
 const endMap={};pdmList(S).forEach(c=>{let any=false,last=null;Object.keys(S.days).sort().forEach(d=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(d,se))&&(S.days[d].sv||{})[se]){any=true;last=d}}));if(!any)return;const ed=c.toDate||(c.to!=="~"?c.to.slice(0,10):last);if(ed)(endMap[ed]=endMap[ed]||[]).push(c)});
 let ak=0,cnt=0,ra=0,sa=0,ba=0,pa=0;
 for(let i=1;i<=n;i++){const d=ym+"-"+String(i).padStart(2,"0");if(!bdv[d])continue; /* hanya tanggal realisasi (tanggal akhir periode) yang tampil */
  const v=z();let rh=0,rb=0,apbp=0,apbs=0;
  (endMap[d]||[]).forEach(c=>{cycSlots(c,d).forEach(sx=>{const x=((S.days[sx.d]||{}).sv||{})[sx.se];if(!x)return;Object.entries(x.data.tx).forEach(([id,t])=>{const q=sum(t);if(q>0&&t.pb){if(sx.se==="Pagi")apbp++;else apbs++}})})});
  if(bdv[d])P.forEach(p=>{v[p]=bdv[d][p]||0});
  /* Rumah, RB, PLG mengikuti siklus PDM yang berakhir di tanggal ini (sama seperti HARI INI / BD&Real) */
  let cplg=0;(endMap[d]||[]).forEach(c=>{cycSlots(c,d).forEach(x=>{const xs=((S.days[x.d]||{}).sv||{})[x.se];if(xs)Object.entries(xs.data.tx).forEach(([id,t])=>{const cu=cm[id],q=sum(t);if(cu&&cu.cats[0]==="Rumah"){rh+=q;if(q>0)rb++}});cplg+=S.customers.filter(cu=>cu.cats[0]==="Rumah"&&cu.block===x.h+" "+x.se&&isCustActiveOn(cu,x.d)).length})});
  const all=sum(v);cnt++;ak+=all;P.forEach(p=>{cv[p]+=v[p]});ra+=rh;
  const wd=HARI[new Date(d+"T00:00:00").getDay()],plg=cplg,
   pdmBB=bdb[d]?sum(bdb[d]):0,
   e=ev[d]||{},bbd=pdmBB,pbp=apbp,pbs=apbs,sb=+e.sb||0;
  sa+=sb;ba+=bbd;pa+=pbp+pbs;
  const rt={};P.forEach(p=>{rt[p]=cnt?Math.round(cv[p]/cnt):0});const rta=cnt?Math.round(ak/cnt):0;
  const pbv=bdv[addDays(d,-7)],ml=pbv?sum(pbv):0;
  const r={d,n:i,hari:wd.slice(0,3),today:d===T0,ml,v,all,ak,rt,rta,vs:ml>0?all/ml*100:null,rh,ra,rp:ak?ra/ak*100:0,plg,rb,rbp:plg?rb/plg*100:0,pbp,pbs,pa,sb,sa,sv9:sa-900,bb:bbd,bbp:all?bbd/all*100:0,ba,bap:ak?ba/ak*100:0};
  rows.push(r)}
 return rows};
/* ---- Breakdown & Realisasi: rencana manual (S.bd) ditimpa realisasi dari BK tersimpan, dicatat di tanggal terakhir PDM ---- */
const KOMP0={tiers:[[0,338],[200,374],[250,409],[280,417],[300,424],[330,428],[350,432]],pajak:"2.5",jkk:18000,jht:24000,jhtOn:true,laba:{OM:70,OS:70,YO:60,YT:260}};
const labaCfg=k0=>{const l=(k0&&k0.laba)||{};return{OM:l.OM??KOMP0.laba.OM,OS:l.OS??KOMP0.laba.OS,YO:l.YO??KOMP0.laba.YO,YT:l.YT??KOMP0.laba.YT}};
const hasStock=c=>!!c&&P.some(p=>((c.rec.pdm||{})[p]||0)>0);
/* periode tanpa angka PDM (model baru): BB diisi manual; periode lama (ada PDM) tetap dihitung otomatis */
const cycBB=(S,c)=>{const cs=cycSales(S,c),b=z();if(!hasStock(c)){P.forEach(p=>{b[p]=+((c.rec.bb||{})[p])||0});return b}P.forEach(p=>{b[p]=Math.max(0,((c.rec.pdm||{})[p]||0)-cs.reg[p]-cs.ib[p])});return b};
const bdBuild=(S,ym,orig)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),T0=today(),real={},cycByEnd={};
 pdmList(S).forEach(c=>{if(c.toDate&&c.toDate.slice(0,7)===ym)cycByEnd[c.toDate]=c;
  let any=false,last=null;
  Object.keys(S.days).sort().forEach(d=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(d,se))&&(S.days[d].sv||{})[se]){any=true;last=d}}));
  if(!any)return;const cs=cycSales(S,c),ed=c.toDate||(c.to!=="~"?c.to.slice(0,10):last);if(!ed||ed.slice(0,7)!==ym)return;
  /* Real hanya muncul bila periode ini benar-benar punya transaksi (terjual > 0); sesi tersimpan kosong tidak dihitung */
  if(P.every(p=>(cs.reg[p]||0)+(cs.ib[p]||0)===0))return;
  const r=real[ed]=real[ed]||{v:z(),bb:z(),keys:[],man:true},bbd=cycBB(S,c);r.keys.push(c.key);if(hasStock(c))r.man=false;P.forEach(p=>{r.v[p]+=cs.reg[p]+cs.ib[p];r.bb[p]+=bbd[p]})});
 const eom=!!(S.bdDivEom&&S.bdDivEom[ym]),pl=S.bd||{},skips=S.bdSkip||{},cfg=bdCfgOf(S),rows=[],T={v:z(),bb:z()};let cnt=0,lastTgl=0,lastReal=0,tbReal=0;
 for(let i=1;i<=n;i++){const d=ym+"-"+String(i).padStart(2,"0"),q=pl[d]||{},rl=!orig&&real[d]||null,v=z(),bb=z(),cy0=cycByEnd[d]||null,dow=new Date(d+"T00:00:00").getDay();
  P.forEach(p=>{v[p]=rl?rl.v[p]:(+q[p]||0);bb[p]=(q["b"+p]!==undefined&&q["b"+p]!=="")?(+q["b"+p]||0):(rl?rl.bb[p]:0);T.v[p]+=v[p];T.bb[p]+=bb[p]});
  const tv=sum(v),tb=sum(bb);if(tv>0){cnt++;lastTgl=i}if(rl&&tv>0){lastReal=i;tbReal+=tb}
  rows.push({d,n:i,hari:HARI[dow],today:d===T0,real:!!rl,ck:rl?rl.keys:[],man:!!(rl&&rl.man&&rl.keys.length===1),isAuto:!!(cy0&&cy0.auto),isMan:!!(cy0&&!cy0.auto),skipped:!!skips[d]&&isDropDow(cfg,dow),v,bb,tv,tb,pc:tv?tb/tv*100:null})}
 return{rows,T,tv:sum(T.v),tb:sum(T.bb),cnt,div:eom?n:lastTgl,n,divReal:eom?n:lastReal,tbReal}};
const FOTO_KEY="bk-yakult-v3-foto"; // foto disimpan terpisah dari data utama agar tidak ikut disalin/ditulis ulang di tiap perubahan
/* Foto YL: proporsi asli dikecilkan maks 560px (JPEG) supaya tetap tajam di kartu tapi hanya puluhan KB di penyimpanan lokal. */
const fotoSmall=file=>new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=()=>rej(new Error("baca"));fr.onload=()=>{const im=new Image();im.onerror=()=>rej(new Error("gambar"));im.onload=()=>{const k=Math.min(1,560/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);res(c.toDataURL("image/jpeg",0.78))};im.src=fr.result};fr.readAsDataURL(file)});
/* Ringkasan satu periode kunjungan (mis. 2 Sore s/d 4 Pagi): PJL per potensi (termasuk IB) + PLG, RK, RA, RB rumah. Rumus RK/RA/RB/PLG sama dengan Dashboard/Rekap. */
const BD_CT=["Rumah","Pasar","Sekolah","Kantor","Ruko","Toko","Lain"];
const bdPeriodStat=(S,cycles)=>{const cm={};S.customers.forEach(x=>{cm[x.id]=x});const cat={IB:z()};BD_CT.forEach(k=>{cat[k]=z()});const jad=new Set();let rk=0,ra=0,rb=0;
 cycles.forEach(c=>Object.keys(S.days).sort().forEach(d=>["Pagi","Sore"].forEach(se=>{if(!inCyc(c,sk(d,se)))return;const v=((S.days[d]||{}).sv||{})[se];if(!v||!v.data)return;
  if(slotRan(S,v)){const bk=HARI[new Date(d+"T00:00:00").getDay()]+" "+se;S.customers.forEach(cu=>{if(cu.cats[0]==="Rumah"&&cu.block===bk&&isCustActiveOn(cu,d)&&!(cu.pbDate&&d<=cu.pbDate))jad.add(cu.id)})}
  Object.entries(v.data.tx||{}).forEach(([id,t])=>{const cu=cm[id],q=sum(t),ct=cu&&BD_CT.includes(cu.cats[0])?cu.cats[0]:"Lain";
   if(q>0)P.forEach(p=>{cat[ct][p]+=t[p]||0});
   if(ct==="Rumah"){if(q>0){if(!t.pb){ra++;rk++}rb++}else if(t.st==="X"){ra++;rk++}else if(t.st==="-"||t.st==="N")rk++}});
  (v.data.ib||[]).forEach(b=>P.forEach(p=>{cat.IB[p]+=b[p]||0}))})));
 const tot=z();Object.values(cat).forEach(o=>P.forEach(p=>{tot[p]+=o[p]}));return{cat,tot,plg:jad.size,rk,ra,rb}};
/* Ringkasan Rekap per bulan (maks 6 bulan terakhir yang ada datanya) untuk dikirim ke Joss. PLG = rumah terjadwal; RK/RA/RB dan PJL per potensi (termasuk IB) sama dengan panel Periode BD&Real. */
const bkRekapRows=S=>monthsWithData(S).slice(-6).map(ym=>{const st=bdPeriodStat(S,[{from:ym+"-01a",to:ym+"-31b",inc:true}]);return{ym,plg:st.plg,rk:st.rk,ra:st.ra,rb:st.rb,pjl:st.cat}});
const BdIn=({v,on})=><input type="number" inputMode="numeric" min="0" value={v?v:""} placeholder="0" onFocus={e=>e.target.select()} onChange={e=>on(Math.max(0,parseInt(e.target.value)||0))} className="w-full min-w-0 h-7 text-center tabular-nums text-[13px] font-semibold text-slate-900 bg-amber-50/70 focus:bg-amber-100 border border-amber-200/80 rounded outline-none placeholder-slate-300 px-0.5"/>;
const RKH=[[7,1,"No"],[7,2,"Area"],[7,3,"Yakult Lady"],[7,5,"TKU"],[7,6,"Cabang"],[7,7,"Tanggal Delivery"],[7,8,"KK"],[7,9,"Estimasi Area"],[7,10,"% Yakult VS Populasi"],[7,11,"November"],[7,12,"OM05"],[7,13,"OS05"],[7,14,"YO05"],[7,15,"YT05"],[7,16,"Rumah"],[7,37,"Pasar"],[7,47,"Sekolah"],[7,55,"Kantor"],[7,63,"Ruko"],[7,73,"Toko"],[7,81,"Lain-lain"],[7,87,"Total"],[7,92,"Keterangan"],[8,16,"PLG"],[8,17,"PB"],[8,19,"PLG Refresh"],[8,20,"% Rumah Kunjung"],[8,21,"% Rumah Ada"],[8,22,"% Rumah Beli"],[8,23,"AKM Rumah Beli"],[8,28,"Frekuensi Beli / PLG (AKM RB/PLG)"],[8,29,"PLG ≧ 3 kali Beli / Bulan"],[8,30,"% PLG ≧ 3 Kali Beli / PLG"],[8,31,"PJL"],[8,36,"%"],[8,37,"JML"],[8,38,"PLG"],[8,39,"JML KIOS / LAPAK"],[8,40,"PLG KIOS / LAPAK"],[8,41,"PJL"],[8,46,"%"],[8,47,"JML"],[8,48,"PLG"],[8,49,"PJL"],[8,54,"%"],[8,55,"JML"],[8,56,"PLG"],[8,57,"PJL"],[8,62,"%"],[8,63,"JML"],[8,64,"PLG"],[8,65,"JML Pintu Ruko"],[8,66,"PLG Ruko"],[8,67,"PJL"],[8,72,"%"],[8,73,"JML"],[8,74,"PLG"],[8,75,"PJL"],[8,80,"%"],[8,81,"PJL"],[8,86,"%"],[8,87,"PJL"],[9,3,"Kode"],[9,4,"Nama"],[9,17,"PLG Baru"],[9,18,"PLG Refresh"],[9,24,"OM05"],[9,25,"OS05"],[9,26,"YO05"],[9,27,"YT05"],[9,32,"OM05"],[9,33,"OS05"],[9,34,"YO05"],[9,35,"YT05"],[9,42,"OM05"],[9,43,"OS05"],[9,44,"YO05"],[9,45,"YT05"],[9,50,"OM05"],[9,51,"OS05"],[9,52,"YO05"],[9,53,"YT05"],[9,58,"OM05"],[9,59,"OS05"],[9,60,"YO05"],[9,61,"YT05"],[9,68,"OM05"],[9,69,"OS05"],[9,70,"YO05"],[9,71,"YT05"],[9,76,"OM05"],[9,77,"OS05"],[9,78,"YO05"],[9,79,"YT05"],[9,82,"OM05"],[9,83,"OS05"],[9,84,"YO05"],[9,85,"YT05"],[9,88,"OM05"],[9,89,"OS05"],[9,90,"YO05"],[9,91,"YT05"]],RKM=[[7,1,9,1],[7,2,9,2],[7,3,8,4],[7,5,9,5],[7,6,9,6],[7,7,9,7],[7,8,9,8],[7,9,9,9],[7,10,9,10],[7,11,9,11],[7,12,9,12],[7,13,9,13],[7,14,9,14],[7,15,9,15],[7,16,7,36],[7,37,7,46],[7,47,7,54],[7,55,7,62],[7,63,7,72],[7,73,7,80],[7,81,7,86],[7,87,7,91],[7,92,9,92],[8,16,9,16],[8,17,8,18],[8,19,9,19],[8,20,9,20],[8,21,9,21],[8,22,9,22],[8,23,9,23],[8,24,8,27],[8,28,9,28],[8,29,9,29],[8,30,9,30],[8,31,9,31],[8,32,8,35],[8,36,9,36],[8,37,9,37],[8,38,9,38],[8,39,9,39],[8,40,9,40],[8,41,9,41],[8,42,8,45],[8,46,9,46],[8,47,9,47],[8,48,9,48],[8,49,9,49],[8,50,8,53],[8,54,9,54],[8,55,9,55],[8,56,9,56],[8,57,9,57],[8,58,8,61],[8,62,9,62],[8,63,9,63],[8,64,9,64],[8,65,9,65],[8,66,9,66],[8,67,9,67],[8,68,8,71],[8,72,9,72],[8,73,9,73],[8,74,9,74],[8,75,9,75],[8,76,8,79],[8,80,9,80],[8,81,9,81],[8,82,8,85],[8,86,9,86],[8,87,9,87],[8,88,8,91]];
const kompCalc=(k0,akm,avg)=>{const kc=({...KOMP0,...(k0||{}),laba:labaCfg(k0)}),tiers=[...kc.tiers].sort((a,b)=>a[0]-b[0]),pg=tiers.reduce((a,t)=>avg>=t[0]?t[1]:a,tiers.length?tiers[0][1]:0),bruto=akm*pg,pjk=bruto*(parseFloat(kc.pajak)||0)/100,jkk=+kc.jkk||0,jht=kc.jhtOn?(+kc.jht||0):0;return{pg,bruto,pjk,jkk,jht,net:akm>0?bruto-pjk-jkk-jht:0}};
/* ---- Rekap: laporan kondisi PLG dan PJL dari BK yang sudah disimpan ---- */
/* pembagi hari PJL = tanggal terakhir yang terisi di BD&Real (sama dengan halaman BD&Real dan Report PLG-PJL resmi), bukan jumlah baris real */
/* pembagi rata-rata Rekap/Dashboard hanya dari tanggal REALISASI; isian breakdown manual tidak boleh mengubahnya */
const avgDays=(S,ym,fb)=>bdBuild(S,ym,false).divReal||fb||0;
const rkBuild=(S,ym)=>{const[y,m]=ym.split("-").map(Number),n=new Date(y,m,0).getDate(),cm={},CT=["Rumah","Pasar","Sekolah","Kantor","Ruko","Toko","Lain"],cat={},rm={rk:0,ra:0,rb:0,pbv:0,jad:0,cnt:z()},buy={},buyAll={},lhp=z();let days=0;
 CT.forEach(k=>{cat[k]=z()});S.customers.forEach(c=>{cm[c.id]=c});
 for(let i=1;i<=n;i++){const d=ym+"-"+String(i).padStart(2,"0");let day=0;
  ["Pagi","Sore"].forEach(se=>{const v=((S.days[d]||{}).sv||{})[se];if(!v)return;const blk=HARI[new Date(d+"T00:00:00").getDay()]+" "+se;
   if(slotRan(S,v))rm.jad+=jadOf(S,d,se);
   Object.entries(v.data.tx).forEach(([id,t])=>{const c=cm[id],q=sum(t),ct=c?c.cats[0]:"Lain";
    if(q>0){P.forEach(p=>{cat[cat[ct]?ct:"Lain"][p]+=t[p]||0});day+=q;(buyAll[ct]=buyAll[ct]||new Set()).add(id)}
    if(ct==="Rumah"){if(q>0){buy[id]=(buy[id]||0)+1;if(!t.pb){rm.ra++;rm.rk++}else rm.pbv++;rm.rb++;P.forEach(p=>{if(t[p]>0)rm.cnt[p]++})}else if(t.st==="X"){rm.ra++;rm.rk++}else if(t.st==="-"||t.st==="N")rm.rk++}});
   v.data.ib.forEach(b=>{P.forEach(p=>{cat.Lain[p]+=b[p]||0});day+=sum(b)})});
  if(day>0)days++;const L=lhpOf(S,d);P.forEach(p=>{lhp[p]+=+L[p]||0})}
 const eom=iso(new Date(y,m,0)),ref=eom<today()?eom:today(),act=c=>isCustActiveOn(c,ref),rum=S.customers.filter(c=>c.cats[0]==="Rumah"&&act(c)),loc={},inM=c=>c.cats[0]==="Rumah"&&c.pbDate&&c.pbDate.slice(0,7)===ym;
 CT.slice(1,6).forEach(k=>{const l=S.customers.filter(c=>c.cats[0]===k&&act(c));loc[k]={loc:k==="Toko"?(buyAll[k]?buyAll[k].size:0):new Set(l.map(c=>c.grp||c.id)).size,cust:buyAll[k]?[...buyAll[k]].filter(id=>cm[id]&&!cm[id].inst).length:0}});
 const dv=avgDays(S,ym,days);
 return{n,days,dv,cat,rm,lhp,loc,plgR:Object.keys(buy).length,pb:S.customers.filter(c=>inM(c)&&c.pbType!=="refresh").length,pr:S.customers.filter(c=>inM(c)&&c.pbType==="refresh").length,ge3:Object.values(buy).filter(x=>x>=3).length}};
const rkMet=(R,kc)=>{const A=v=>R.dv?v/R.dv:0,CT=["Rumah","Pasar","Sekolah","Kantor","Ruko","Toko","Lain"],tot=z();CT.forEach(k=>P.forEach(p=>{tot[p]+=R.cat[k][p]}));
 const pj=sum(tot),m={pj:A(pj),pv:{},lv:{},cat:{},lhp:A(sum(R.lhp))};
 P.forEach(p=>{m.pv[p]=A(tot[p]);m.lv[p]=A(R.lhp[p])});
 CT.forEach(k=>{const s0=sum(R.cat[k]),l=R.loc[k]||{loc:0,cust:0};m.cat[k]={pj:A(s0),pct:pj?s0/pj*100:0,v:Object.fromEntries(P.map(p=>[p,A(R.cat[k][p])])),loc:l.loc,cust:l.cust}});
 const rm=R.rm,plg=R.plgR;m.rumah={plg,pb:R.pb,pr:R.pr,kunj:rm.jad?Math.min(100,rm.rk/rm.jad*100):0,ada:rm.rk?rm.ra/rm.rk*100:0,beli:rm.rk?rm.rb/rm.rk*100:0,akm:rm.rb,cnt:rm.cnt,frek:plg?(rm.rb-(rm.pbv||0))/plg:0,ge3:R.ge3,ge3p:plg?R.ge3/plg*100:0};
 const pop=+kc.est||+kc.kk||0;m.pop=pop?plg/pop*100:0;m.sel=m.lhp?m.pj-m.lhp:0;return m};
const rkSheet=(R,kc,ym)=>{const m=rkMet(R,kc),[y,mo]=ym.split("-").map(Number),cells={},mg=RKM.map(x=>x.slice()),
 cl=(r,c)=>cells[r*512+c]||(cells[r*512+c]={s:{}}),put=(r,c,v,s)=>{const x=cl(r,c);if(v!==undefined&&v!==null&&v!=="")x.v=v;if(s)Object.assign(x.s,s)},
 pt=s0=>{const a=String(s0||"").split(" - ");return a.length>1?a.slice(1).join(" - "):a[0]},r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100,PO=["OM","OS","YO","YT"],V={},set=(c,v)=>{V[c]=v},C=m.cat,rh=m.rumah,
 catv=(k,c0)=>{set(c0,r1(C[k].pj));PO.forEach((p,i)=>set(c0+1+i,r1(C[k].v[p])));set(c0+5,r1(C[k].pct))};
 set(1,1);set(2,pt(kc.area));set(3,kc.kode);set(4,kc.nama);set(5,pt(kc.tku));set(6,pt(kc.cabang));set(7,kc.delivery);set(8,+kc.kk||0);set(9,+kc.est||0);set(10,r2(m.pop));
 set(11,r1(m.lhp));PO.forEach((p,i)=>set(12+i,r1(m.lv[p])));
 set(16,rh.plg);set(17,rh.pb);set(18,rh.pr);set(20,r2(rh.kunj));set(21,r2(rh.ada));set(22,r2(rh.beli));set(23,rh.akm);PO.forEach((p,i)=>set(24+i,rh.cnt[p]));set(28,r1(rh.frek));set(29,rh.ge3);set(30,r1(rh.ge3p));
 catv("Rumah",31);set(38,C.Pasar.loc);set(40,C.Pasar.cust);catv("Pasar",41);set(48,C.Sekolah.loc);catv("Sekolah",49);set(56,C.Kantor.loc);catv("Kantor",57);set(64,C.Ruko.loc);set(66,C.Ruko.cust);catv("Ruko",67);set(74,C.Toko.loc);catv("Toko",75);catv("Lain",81);
 set(87,r1(m.pj));PO.forEach((p,i)=>set(88+i,r1(m.pv[p])));if(m.lhp)set(92,r1(m.pj-m.lhp));
 put(1,1,"REPORT KONDISI PLG DAN PJL",{b:1,h:"c"});mg.push([1,1,1,92]);
 [["Branch",3,kc.cabang],["TKU",4,kc.tku],["Periode",5,BLN[mo-1]+" "+y]].forEach(([l,r,v])=>{put(r,1,l,{b:1});mg.push([r,1,r,2]);put(r,3,v);mg.push([r,3,r,4])});
 for(let r=7;r<=11;r++)for(let c=1;c<=92;c++)Object.assign(cl(r,c).s,{bl:1,br:1,bt:1,bb:1});
 RKH.forEach(([r,c,t])=>put(r,c,t,{b:1,h:"c",v:"c"}));
 for(let c=1;c<=92;c++){const v=V[c];if(v===undefined)continue;const st={h:"c",...(typeof v==="number"&&c>1?{nf:4}:{})};put(10,c,v,st);if(c>=11)put(11,c,v,{...st,b:1})}
 put(11,1,"Grand Total",{b:1,h:"c"});mg.push([11,1,11,7]);
 const W={};for(let c=1;c<=92;c++)W[c]=c===1?7:20;
 return{cells,mg,nr:11,nc:92,W,fr:9}};
/* ---- RRK: Rencana dan Realisasi Kunjungan ke Pelanggan ---- */
const RRL={Rumah:"RUMAH",Pasar:"PASAR",Sekolah:"SEKOLAH",Kantor:"KANTOR",Ruko:"RUKO",Toko:"TOKO",Lain:"LAIN-LAIN"},RRP=["OM","OS","YO","YT"];
const hm=t=>{const x=new Date(t);return String(x.getHours()).padStart(2,"0")+":"+String(x.getMinutes()).padStart(2,"0")};
const dmy=d=>d.slice(8)+"-"+d.slice(5,7)+"-"+d.slice(0,4),hdl=d=>HARI[new Date(d+"T00:00:00").getDay()]+" - "+dmy(d);
const rrkDay=(S,d)=>{const D=S.days[d]||newDay(),cm={},rows=[];let tot=0;S.customers.forEach(c=>{cm[c.id]=c});
 ["Pagi","Sore"].forEach(se=>{const blk=HARI[new Date(d+"T00:00:00").getDay()]+" "+se,sv=(D.sv||{})[se],live=slotData(D,se),touched=Object.keys(D.tx||{}).some(k=>k.startsWith(se+"|"))||(D.ib||[]).some(b=>b.sesi===se)||Object.keys(D.jm||{}).some(k=>k.startsWith(se+"|")),dx=(touched||Object.keys(live.tx).length>0||live.ib.length>0||!!live.jm)?live:(sv?sv.data:null);if(!dx)return;const g={};
  Object.entries(dx.tx||{}).forEach(([id,t])=>{const c=cm[id],q=sum(t);if(!(q>0||t.st==="X"||t.st==="-"||t.st==="N"))return;if(!c||c.block!==blk||!isCustActiveOn(c,d))return;const k=c.cats[0],o=g[k]=g[k]||{v:z(),a:[],b:[]};P.forEach(p=>{o.v[p]+=t[p]||0});const e=getDet(D,id,se);if(e&&e.in){o.a.push(e.in);o.b.push(e.out||e.in)}});
  const jmx=dx.jm||{},tm=x=>{const m=/^\s*(\d{1,2})[:.](\d{2})/.exec(String(x||""));return m?+m[1]*60+ +m[2]:null};
  Object.entries(g).map(([k,o])=>{const noJam=k==="Toko"||k==="IB",j=noJam?{}:(jmx[k]||{});let jamS="-",st=Infinity;
   if(!noJam&&(j.a||j.b)){jamS=j.a&&j.b&&j.a!==j.b?j.a+" - "+j.b:(j.a||j.b);const t=tm(j.a||j.b);st=t==null?Infinity:t}
   else if(!noJam&&o.a.length){jamS=hm(Math.min(...o.a))+" - "+hm(Math.max(...o.b));const d0=new Date(Math.min(...o.a));st=d0.getHours()*60+d0.getMinutes()}
   return{jam:jamS,st,kun:RRL[k]||String(k).toUpperCase(),v:o.v}}).sort((a,b)=>a.st===b.st?0:a.st<b.st?-1:1).forEach(x=>{rows.push({se,jam:x.jam,kun:x.kun,v:x.v});tot+=sum(x.v)});
  const ib=z();(dx.ib||[]).forEach(b=>P.forEach(p=>{ib[p]+=b[p]||0}));if(sum(ib)>0){rows.push({se,jam:"-",kun:"INSTANT BUYER",v:ib});tot+=sum(ib)}});
 return{rows,tot}};
const rrkWeeks=(ym,last)=>{const W=[];let cur=null;for(let i=1;i<=last;i++){const d=ym+"-"+String(i).padStart(2,"0"),dow=new Date(d+"T00:00:00").getDay();if(!cur||dow===1){cur={no:W.length+1,days:[]};W.push(cur)}cur.days.push(d)}return W};
const rrkSheet=(S,kc,weeks,pEnd)=>{const cells={},mg=[],cl=(r,c)=>cells[r*512+c]||(cells[r*512+c]={s:{}}),
 box=(r1,c1,r2,c2,v,st0,bd)=>{const st={...(bd?{bl:1,br:1,bt:1,bb:1,h:"l",v:"t"}:{}),...(st0||{})};for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)Object.assign(cl(r,c).s,st);if(v!==undefined&&v!==null&&v!=="")cl(r1,c1).v=v;if(r1!==r2||c1!==c2)mg.push([r1,c1,r2,c2])},
 maxD=Math.max(1,...weeks.map(w=>w.days.length)),nc=6*maxD;
 box(1,1,1,Math.min(nc,12),"REALISASI KUNJUNGAN KE PELANGGAN",{b:1,h:"c"});
 [["TKU",kc.tku],["Area",kc.area],["Nama YL",kc.nama],["Periode","01 - "+pEnd.slice(8)+"."+pEnd.slice(5,7)+"."+pEnd.slice(0,4)],["Minggu ke",weeks.length?weeks[0].no:1]].forEach(([l,v],i)=>{box(2+i,1,2+i,2,l,{b:1});box(2+i,3,2+i,Math.min(nc,8),v,{h:"l"})});
 box(7,1,7,6);let r=8;
 weeks.forEach(w=>{
  box(r,1,r,6,"REALISASI KUNJUNGAN",{b:1},1);r++;
  const dd=w.days.map(d=>rrkDay(S,d)),mr=Math.max(0,...dd.map(x=>x.rows.length));
  w.days.forEach((d,i)=>box(r,1+6*i,r,6+6*i,hdl(d),{},1));r++;
  w.days.forEach((d,i)=>["Jam","Kunjungan","OM05","OS05","YO05","YT05"].forEach((t,j)=>box(r,1+6*i+j,r,1+6*i+j,t,{},1)));r++;
  for(let k=0;k<mr;k++){w.days.forEach((d,i)=>{const x=dd[i].rows[k],c0=1+6*i;box(r,c0,r,c0,x?x.jam:"",{},1);box(r,c0+1,r,c0+1,x?x.kun:"",{},1);RRP.forEach((p,j)=>box(r,c0+2+j,r,c0+2+j,x?x.v[p]:"",{},1))});r++}
  w.days.forEach((d,i)=>{const c0=1+6*i;box(r,c0,r,c0+1,"Total",{b:1},1);box(r,c0+2,r,c0+5,dd[i].tot,{},1)});r++;
  box(r,1,r,6,"",{},1);r++});
 for(let rr=8;rr<r;rr++)for(let c=1;c<=nc;c++){const x=cl(rr,c);if(!x.s.bl)Object.assign(x.s,{bl:1,br:1,bt:1,bb:1,h:"l",v:"t"})}
 const W={};for(let c=1;c<=nc;c++)W[c]=12;
 return{cells,mg,nr:r-1,nc,W,fr:0}};
const SheetView=({M,cw})=>{const mgA={},cov={};M.mg.forEach(([ra,ca,rb,cb])=>{mgA[ra*512+ca]=[rb-ra+1,cb-ca+1];for(let r=ra;r<=rb;r++)for(let c=ca;c<=cb;c++)if(r!==ra||c!==ca)cov[r*512+c]=1});
 const rows=[];for(let r=1;r<=M.nr;r++){const tds=[];
  for(let c=1;c<=M.nc;c++){const k=r*512+c;if(cov[k])continue;const x=M.cells[k],st=x?x.s:{},sp=mgA[k];
   const bd=st.bl?"1px solid #94a3b8":"none";
   tds.push(<td key={c} colSpan={sp?sp[1]:1} rowSpan={sp?sp[0]:1} style={{border:bd,padding:"2px 5px",fontSize:12,lineHeight:"17px",fontWeight:st.b?700:400,textAlign:st.h==="c"?"center":"left",verticalAlign:st.v==="t"?"top":"bottom",background:st.b&&st.bl?"#f1f5f9":"transparent",color:"#0f172a",wordBreak:"break-word"}}>{x&&x.v!==undefined?x.v:""}</td>)}
  rows.push(<tr key={r}>{tds}</tr>)}
 return<div className="overflow-auto max-h-[80vh]"><table style={{borderCollapse:"collapse",tableLayout:"fixed",width:M.nc*cw}}><colgroup>{Array.from({length:M.nc},(_,i)=><col key={i} style={{width:cw}}/>)}</colgroup><tbody>{rows}</tbody></table></div>};
const Wheel=({items,value,onChange,rows=5,h=36,cls="",align="center"})=>{
 const ref=React.useRef(null),s=React.useRef({last:-1,tm:0,at:0,val:value,items}),pad=(rows-1)/2*h,vi=Math.max(0,items.findIndex(x=>x.v===value));
 s.current.val=value;s.current.items=items;
 const paint=()=>{const el=ref.current;if(!el)return;const t=el.scrollTop,ch=el.children;for(let i=0;i<ch.length;i++){const d=(i*h-t)/h,a=Math.abs(d),e=ch[i].style;
  if(a>rows/2+1){e.visibility="hidden";continue}e.visibility="visible";e.transform="perspective(1200px) rotateX("+Math.max(-68,Math.min(68,-d*22))+"deg)";e.opacity=Math.max(.35,1-a*.22);e.fontWeight=a<.5?"700":"500"}};
 React.useEffect(()=>{const el=ref.current;if(!el)return;if(Date.now()-s.current.at>250&&Math.abs(el.scrollTop-vi*h)>1)el.scrollTop=vi*h;paint()},[vi,items.length,value]);
 const onScroll=e=>{const el=e.currentTarget,c=s.current;paint();const idx=Math.max(0,Math.min(c.items.length-1,Math.round(el.scrollTop/h)));
  if(idx!==c.last){c.last=idx;try{navigator.vibrate&&navigator.vibrate(3)}catch(x){}}
  c.at=Date.now();clearTimeout(c.tm);c.tm=setTimeout(()=>{const it=c.items[idx];if(it&&it.v!==c.val)onChange(it.v)},110)};
 return<div className={"relative bg-white rounded-xl overflow-hidden shadow-[inset_0_10px_14px_-10px_rgba(15,23,42,0.2),inset_0_-10px_14px_-10px_rgba(15,23,42,0.2)] "+cls} style={{height:rows*h}}>
  <div ref={ref} onScroll={onScroll} className="nosb" style={{height:"100%",overflowY:"auto",scrollSnapType:"y mandatory",paddingTop:pad,paddingBottom:pad,scrollbarWidth:"none",overscrollBehavior:"contain",WebkitOverflowScrolling:"touch"}}>
   {items.map(it=><div key={it.v} style={{height:h,lineHeight:align==="left"?undefined:h+"px",scrollSnapAlign:"center",scrollSnapStop:"always",textAlign:align,willChange:"transform",cursor:"pointer"}} className={(align==="left"?"w-full overflow-hidden flex items-center justify-between gap-1.5 pl-2.5 pr-2 text-[13px] text-slate-900":"truncate px-1.5 text-xs text-slate-900")+" border-b border-slate-200/90 first:border-t"} onClick={()=>{const el=ref.current;if(el)el.scrollTo({top:items.indexOf(it)*h,behavior:"smooth"})}}>{align==="left"?<><span className="flex-1 min-w-0 truncate">{it.l}</span>{it.r?<span className={"shrink-0 text-right leading-none "+it.rc}>{it.r}</span>:null}</>:it.l}</div>)}</div>
  <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-slate-200/45 to-transparent"/>
  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-200/45 to-transparent"/>
  <div className="pointer-events-none absolute inset-x-0 border-y-2 border-red-400 bg-red-50/30" style={{top:pad,height:h}}/></div>};
const CC={Rumah:"bg-sky-50 text-sky-900 border-y border-sky-200",Pasar:"bg-amber-50 text-amber-900 border-y border-amber-200",Sekolah:"bg-violet-50 text-violet-900 border-y border-violet-200",Kantor:"bg-teal-50 text-teal-900 border-y border-teal-200",Ruko:"bg-slate-100 text-slate-900 border-y border-slate-200",Toko:"bg-rose-50 text-rose-900 border-y border-rose-200"},custSort=(a,b)=>CATS.indexOf(a.cats[0])-CATS.indexOf(b.cats[0])||String(a.grp||"").localeCompare(String(b.grp||""))||(a.inst?0:1)-(b.inst?0:1);
const cardCls="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4",btn="rounded-lg px-4 py-2.5 font-semibold text-sm active:scale-[0.98] transition-transform duration-150 ";
const PC={YO:"#DC2626",OM:"#CA8A04",OS:"#DB2777",YT:"#2563EB"},CAT_COLS=[["Rumah","#EAB308"],["Pasar","#EC4899"],["Sekolah","#2563EB"],["Kantor","#16A34A"],["Ruko","#475569"],["Toko","#FFFFFF"],["IB","#111827"],["Lainnya","#94A3B8"]],CAT_COL=Object.fromEntries(CAT_COLS),SC={N:"bg-slate-800 text-white","-":"bg-amber-600 text-white",X:"bg-rose-700 text-white"},TXC={YO:"bg-red-50 text-red-700 border-red-200",OM:"bg-yellow-50 text-yellow-700 border-yellow-300",OS:"bg-pink-50 text-pink-700 border-pink-200",YT:"bg-blue-50 text-blue-700 border-blue-200"};
const catCol=c=>CAT_COL[c]||"#94A3B8",catSw=(c,seg)=>({background:catCol(c),...(c==="Toko"?(seg?{boxShadow:"inset 0 0 0 1px #94A3B8"}:{border:"1px solid #94A3B8"}):{})});
const IC={menu:"M4 6h16M4 12h16M4 18h16",home:"M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",book:"M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM19 19v2H6",box:"M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8",map:"M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",chart:"M4 20V10M10 20V4M16 20v-7M22 20H2",download:"M12 3v12M7 10l5 5 5-5M5 21h14",upload:"M12 15V3M7 8l5-5 5 5M5 21h14",pin:"M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",edit:"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",trash:"M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6",play:"M7 4l13 8-13 8V4z",stop:"M6 6h12v12H6z",plus:"M12 5v14M5 12h14",check:"M5 12l5 5L20 6",table:"M3 5h18v14H3V5zM3 10h18M3 15h18M9 5v14",list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",user:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",users:"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",sliders:"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",bkbuku:"M7 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7V3zM4 7h3M4 12h3M4 17h3M11 8h5M11 12h5M11 17l1.5 1.5 3-3",sasaran:"M12 21a9 9 0 1 1 9-9M12 16.5a4.5 4.5 0 1 1 4.5-4.5M12 12l9-9M16.5 3H21v4.5",papan:"M9 3h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM16 5h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2M9 14l2 2 4-4",rute:"M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8",nilai:"M3 16a9 9 0 0 1 18 0M12 16l4-5M12 16h.01M12 9v1.5M6.3 10.3l1.1 1.1M17.7 10.3l-1.1 1.1M5 20h14",rekap:"M12 3a9 9 0 1 0 9 9h-9V3zM14 2.5A7.5 7.5 0 0 1 21.5 10H14V2.5z"};
const Icon=({n,s=20})=><svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={IC[n]}/></svg>;
const Num=({v,on,c="py-2 text-base"})=><input type="number" inputMode="numeric" min="0" value={v||0} onFocus={e=>e.target.select()} onChange={e=>on(Math.max(0,parseInt(e.target.value)||0))} className={"w-full min-w-0 text-center tabular-nums border border-slate-300 rounded-lg px-1 font-semibold bg-white text-slate-900 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 "+c}/>;
const Sel=({l,v,on,opts,all,cn=""})=><label className={"text-xs font-medium text-slate-700 block "+cn}>{l&&<span className="block mb-1">{l}</span>}<select value={v} onChange={e=>on(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-red-600">{all&&<option value="">Semua</option>}{opts.map(o=><option key={o}>{o}</option>)}</select></label>;
const pruneTracks=s=>{const cut=addDays(today(),-45);if(!s||!s.days)return s;const n={...s,days:{...s.days}};Object.keys(n.days).forEach(d=>{if(d<cut&&Array.isArray(n.days[d].track)&&n.days[d].track.length>2){const t=n.days[d].track;n.days[d]={...n.days[d],track:[t[0],t[t.length-1]]}}});return n};
function PWAInstallButton({compact}){
 const[dp,setDp]=useState(null),[inst,setInst]=useState(false),[ios,setIos]=useState(false),[guide,setGuide]=useState(false);
 useEffect(()=>{const st=window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;setInst(st);setIos(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));
  const h=e=>{e.preventDefault();setDp(e)},a=()=>{setInst(true);setDp(null)};
  window.addEventListener("beforeinstallprompt",h);window.addEventListener("appinstalled",a);
  return()=>{window.removeEventListener("beforeinstallprompt",h);window.removeEventListener("appinstalled",a)}},[]);
 const doInstall=async()=>{if(!dp)return;await dp.prompt();const r=await dp.userChoice;if(r&&r.outcome==="accepted"){setInst(true);setDp(null)}};
 if(inst)return null;
 if(dp)return<button type="button" onClick={doInstall} className={compact?"shrink-0 rounded-lg bg-white text-red-700 hover:bg-red-50 font-bold text-xs px-2.5 py-1 flex items-center gap-1 whitespace-nowrap":"w-full "+btn+"bg-red-700 hover:bg-red-800 text-white flex items-center justify-center gap-2"}><Icon n="download" s={15}/>Install Aplikasi</button>;
 if(ios)return<><button type="button" onClick={()=>setGuide(true)} className={compact?"shrink-0 rounded-lg bg-white/15 border border-white/30 text-white font-semibold text-xs px-2 py-1 whitespace-nowrap":"w-full "+btn+"bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center gap-2"}><Icon n="download" s={15}/>Install di iPhone</button>
  {guide&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"><div className="bg-white rounded-2xl p-4 w-full max-w-xs space-y-2.5 text-slate-900 shadow-xl">
   <b className="text-sm block">Install di iPhone / iPad</b>
   <p className="text-xs text-slate-700 leading-relaxed">1. Ketuk tombol <b>Bagikan (Share)</b> di toolbar Safari.<br/>2. Pilih <b>Tambahkan ke Layar Utama (Add to Home Screen)</b>.</p>
   <button type="button" onClick={()=>setGuide(false)} className={btn+"w-full bg-slate-100 hover:bg-slate-200 text-slate-800"}>Tutup</button></div></div>}</>;
 return null}

/* ---- Peta jalan (Leaflet + OpenStreetMap), dimuat dari CDN saat dibutuhkan. Jika gagal (offline), tampil peta skematis ---- */
let _lf=null;
const loadLeaflet=()=>window.L?Promise.resolve(window.L):(typeof navigator!=="undefined"&&!navigator.onLine?Promise.reject(new Error("offline")):(_lf=_lf||(async()=>{const SRC=["https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/","https://unpkg.com/leaflet@1.9.4/dist/","https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/"];
 const ld=(u)=>new Promise((res,rej)=>{const t=document.createElement("script");t.src=u;t.onload=res;t.onerror=()=>{t.remove();rej()};document.head.appendChild(t)});
 for(const B of SRC){try{await ld(B+"leaflet.js");if(window.L){const l=document.createElement("link");l.rel="stylesheet";l.href=B+"leaflet.css";document.head.appendChild(l);return window.L}}catch(e){}}
 throw new Error("leaflet")})().catch(e=>{_lf=null;throw e})));
function PetaMap({mp,vis,tr,fitKey,fb}){
 const el=React.useRef(null),mapRef=React.useRef(null),lyr=React.useRef(null),fk=React.useRef(null),[ok,setOk]=useState(null);
 useEffect(()=>{let dead=false;loadLeaflet().then(L=>{if(dead||!el.current)return;mapRef.current=L.map(el.current).setView([-7.75,113.7],15);
   L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap contributors"}).addTo(mapRef.current);lyr.current=L.layerGroup().addTo(mapRef.current);setOk(true)}).catch(()=>{if(!dead)setOk(false)});
  return()=>{dead=true;if(mapRef.current){mapRef.current.remove();mapRef.current=null}}},[]);
 const sig=JSON.stringify([mp.map(c=>[c.id,c.lat,c.lng]),vis,tr.length]);
 useEffect(()=>{if(!ok||!mapRef.current)return;const L=window.L,g=lyr.current,m=mapRef.current;g.clearLayers();const b=[];
  if(tr.length>1)L.polyline(tr.map(q=>[q.lat,q.lng]),{color:"#1D4ED8",weight:3,dashArray:"6 5"}).addTo(g);
  tr.forEach(q=>b.push([q.lat,q.lng]));
  mp.forEach(c=>{const i=vis.indexOf(c.id),f=i===0,l=i===vis.length-1&&vis.length>1,col=i<0?"#64748B":f?"#D97706":l?"#B91C1C":"#15803D",
   ic=L.divIcon({className:"",html:'<div style="width:22px;height:22px;border-radius:50%;background:'+col+';color:#fff;font:700 11px/18px sans-serif;text-align:center;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.45)">'+(i<0?"•":i+1)+'</div>',iconSize:[22,22],iconAnchor:[11,11]}),
   t=document.createElement("span");t.textContent=c.name;L.marker([c.lat,c.lng],{icon:ic}).bindTooltip(t).addTo(g);b.push([c.lat,c.lng])});
  m.invalidateSize();if(b.length&&fk.current!==fitKey){fk.current=fitKey;m.fitBounds(b,{padding:[24,24],maxZoom:18})}},[ok,sig,fitKey]);
 if(ok===false)return fb;
 return<div ref={el} style={{height:340}} className="relative z-0 w-full rounded-lg border border-slate-200 bg-slate-100"/>}
function MiniMap({lat,lng,acc,info,onPick}){
 const el=React.useRef(null),mapRef=React.useRef(null),mkRef=React.useRef(null),cirRef=React.useRef(null),pickRef=React.useRef(onPick),[ok,setOk]=useState(null);
 pickRef.current=onPick;
 useEffect(()=>{let dead=false;
  loadLeaflet().then(L=>{if(dead||!el.current)return;
   const m=L.map(el.current,{zoomControl:true,attributionControl:false}).setView([lat,lng],18);
   L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19}).addTo(m);
   const ic=L.divIcon({className:"",html:'<div style="width:20px;height:20px;border-radius:50%;background:#B91C1C;border:3px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.5)"></div>',iconSize:[20,20],iconAnchor:[10,10]});
   const mk=L.marker([lat,lng],{icon:ic,draggable:true}).addTo(m);
   const cir=L.circle([lat,lng],{radius:acc||15,color:"#DC2626",fillColor:"#DC2626",fillOpacity:0.12,weight:1.5}).addTo(m);
   mk.on("dragend",()=>{const p=mk.getLatLng();if(pickRef.current)pickRef.current(p.lat,p.lng)});
   m.on("click",e=>{if(pickRef.current)pickRef.current(e.latlng.lat,e.latlng.lng)});
   mapRef.current=m;mkRef.current=mk;cirRef.current=cir;setOk(true);
   setTimeout(()=>{if(!dead&&mapRef.current)mapRef.current.invalidateSize()},120)}).catch(()=>{if(!dead)setOk(false)});
  return()=>{dead=true;if(mapRef.current){mapRef.current.remove();mapRef.current=null;mkRef.current=null;cirRef.current=null}}},[]);
 useEffect(()=>{if(!ok||!mapRef.current||!mkRef.current)return;
  mkRef.current.setLatLng([lat,lng]);
  if(cirRef.current){cirRef.current.setLatLng([lat,lng]);cirRef.current.setRadius(acc||15)}
  mapRef.current.setView([lat,lng],Math.max(mapRef.current.getZoom()||18,17));
  mapRef.current.invalidateSize()},[ok,lat,lng,acc]);
 const ts=info&&info.ts?info.ts:Date.now(),dt=new Date(ts),
  dtStr=dt.toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})+" · "+jam(ts),
  rtRw=(info&&(info.rt||info.rw))?" RT "+(info.rt||"-")+"/RW "+(info.rw||"-"):"",
  jln=[info&&info.street,info&&info.no?"No."+info.no:"",rtRw.trim()].filter(Boolean).join(" "),
  wil=[info&&info.desa,info&&info.kecamatan?"Kec. "+info.kecamatan:"",info&&info.kota].filter(Boolean).join(", "),
  boxCls="bg-slate-950/70 backdrop-blur-[1.5px] text-white rounded-md px-2 py-1 text-[9.5px] leading-tight shadow-sm",
  wmL=<div className={boxCls+" text-left min-w-0 max-w-[56%] space-y-0.5"}>
   <div className="font-semibold text-white truncate">{jln||"Jalan belum diisi"}</div>
   {wil&&<div className="text-white/85 truncate">{wil}</div>}
  </div>,
  wmR=<div className={boxCls+" text-right shrink-0 tabular-nums space-y-0.5"}>
   <div className="font-semibold text-amber-300">{dtStr}</div>
   <div className="text-white/90">{lat.toFixed(5)}, {lng.toFixed(5)}{acc!=null?` · ±${acc}m`:""}</div>
  </div>;
 if(ok===false)return<div className="rounded-lg border border-slate-300 overflow-hidden bg-slate-100 p-2 space-y-2">
  <div className="text-[11px] text-slate-600">Peta jalan butuh koneksi internet.</div>
  <div className="flex items-end justify-between gap-2">{wmL}{wmR}</div>
 </div>;
 return<div className="space-y-1">
  <div className="relative rounded-lg border border-slate-300 bg-slate-100 overflow-hidden">
   <div ref={el} style={{height:210}} className="relative z-0 w-full"/>
   <div className="pointer-events-none select-none absolute inset-x-1.5 bottom-1.5 z-10 flex items-end justify-between gap-1.5">
    {wmL}{wmR}
   </div>
  </div>
  <div className="text-[10px] text-slate-500">Geser pin merah atau ketuk peta untuk menyesuaikan titik rumah.</div>
 </div>}

// ===== Baca foto daftar plg: hanya nama + alamat (OCR di browser, tanpa API berbayar) =====
const OCR_SKIP=/^(no|nama|daftar|keterangan|alamat|address|potensi|sub|catatan|jumlah|total|tanggal|jam|cancel|realisasi)\b/i,
 OCR_JAB=[[/kepala\s*sekolah|kepsek/i,"Kepala Sekolah"],[/penjaga\s*kantin|kantin/i,"Penjaga Kantin"],[/penjaga\s*kios/i,"Penjaga Kios"],[/satpam|security/i,"Satpam"],[/staf|staff|\btu\b|tata\s*usaha/i,"Staf"],[/pustakawan/i,"Pustakawan"],[/pedagang/i,"Pedagang"],[/pemilik|owner/i,"Pemilik"],[/karyawan/i,"Karyawan"],[/\bguru\b/i,"Guru"],[/petugas|operator|bendahara|\bob\b/i,null]];
const ocrCap=s=>(/[a-z]/.test(s)&&/[A-Z]/.test(s))?s:s.toLowerCase().replace(/(^|[\s(\/.-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
const ocrJab=s=>{const t=(s||"").trim();if(!t)return"";for(const[re,v]of OCR_JAB){const m=t.match(re);if(m)return v===null||m[0].length<t.length?ocrCap(t):v}return ocrCap(t)};
const ocrNama=raw=>String(raw||"").replace(/(?<=[A-Za-z])[\]|!](?=[A-Za-z]|\s|$)/g,"I").replace(/\s+/g," ").replace(/^[\s\W_]+|[\s,.:;*|_\-–—]+$/g,"").trim().replace(/^([A-Za-z]{3,}?)(ibu|mbak|bapak)$/i,"$1 $2").toUpperCase();
const OCR_FIX=[[/\b(Sento|Sentor)\b/g,"Sentot"],[/^Je\b/,"Jl"],[/^L\./,"Jl."],[/^Jl{1,2}([A-Za-z]{4,})\b/,(m,r)=>"Jl "+r[0].toUpperCase()+r.slice(1)],[/^[^A-Za-z]+/,""],[/\bMang Gar\b/g,"Manggar"],[/\bDiponeg Oro\b/g,"Diponegoro"],[/\bKaum An\b/g,"Kauman"],[/\bTom Bang\b/g,"Tombang"],[/\bKrng\b/g,"Karang"],[/\b(Rt|Rw)[o0](\d)/g,(m,a,b)=>a.toUpperCase()+"0"+b]];
const ocrAddrCap=s=>{let r0=String(s||"").replace(/\s+/g," ").replace(/[,\s]+$/,"").trim().replace(/^(il|jk|ji|jj|j1|lj|ij|jl{2,})(?=[.\s])\.?\s*/i,"Jl. ");if(r0.length>4&&!/[a-z]/.test(r0.slice(4)))r0=r0.toLowerCase();let r=ocrCap(r0).replace(/\b(Rt|Rw)\b/g,x=>x.toUpperCase());OCR_FIX.forEach(([re,v])=>{r=r.replace(re,v)});return r.toUpperCase()};
const ocrAddr=a=>{let s=String(a||"").replace(/\s+/g," ").trim(),kec="",rt="",rw="",m;
 m=s.match(/\bkec(?:amatan)?\.?\s+([A-Za-z' ]+)$/i);if(m){kec=ocrCap(m[1].trim()).toUpperCase();s=s.slice(0,m.index).trim()}
 m=s.match(/\brt\.?\s*0*(\d+)\s*[\/\s,]*\s*(?:rw\.?)?\s*0*(\d+)\b/i);if(m){rt=m[1].padStart(2,"0");rw=m[2].padStart(2,"0");s=(s.slice(0,m.index)+" "+s.slice(m.index+m[0].length)).replace(/\s+/g," ").trim()}
 return{street:ocrAddrCap(s),rt,rw,kecamatan:kec}};
let ocrSeq=0;const ocrRow=(name,addr,jab)=>({id:"r"+Date.now()+"_"+(ocrSeq++),name:ocrNama(name),addr:ocrAddrCap(addr||""),jab:ocrJab(jab||"")});
// Mode teks: satu baris = satu plg. "Nama | alamat", "Nama - alamat", atau "Nama Jl. ..."
const ocrTextRows=text=>{const out=[];
 String(text||"").split(/\r?\n/).forEach(l0=>{
  let l=l0.replace(/[“”"]/g,"").replace(/^\s*(\d+\s*[.)\-:]|\d+\s+(?=\D)|[-•*·▪●○□■►>]+)\s*/,"").replace(/\b(om|os|yo|yt)\d+\b\s*\*?\s*\d*/gi,"").trim();
  if(l.length<2||/^[\d\W]+$/.test(l)||OCR_SKIP.test(l)||ocrNoise(l)||/^ib\b/i.test(l))return;
  let nm=l,ad="",jb="";const cells=l.split(/\s*\|\s*|\t+/).map(x=>x.trim()).filter(Boolean);
  if(cells.length>1){nm=cells[0];ad=cells[1];jb=cells[2]||""}
  else{const k=l.match(/^(.+?)\s+((?:jl|jln|jalan|gg|gang|dsn|dusun|perum|perumahan|btn|lingk|lingkungan|kp|kampung|ds|desa|rt|rw)\b.*)$/i);
   if(k){nm=k[1];ad=k[2]}else{const p=l.split(/\s+[-–—]\s+|\s*;\s*/);if(p.length>1){nm=p[0];ad=p.slice(1).join(", ")}}}
  if(ad&&ad.length<30&&!/\d/.test(ad)&&OCR_JAB.some(([re])=>re.test(ad))){jb=jb||ad;ad=""}
  if(ocrNama(nm).length>=2)out.push(ocrRow(nm,ad,jb))});
 return out};
// Mode tata letak: pakai posisi kata (kolom Nama dan kolom Alamat) dari OCR
const OCR_MON="januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|january|february|march|may|june|july|august|october|december",
 OCR_HARI="senin|selasa|rabu|kamis|jum'?at|sabtu|minggu";
// true kalau teks jelas bukan nama/alamat plg: kolom angka OM05/OS05/YO05, tanggal, hari, judul layar, tombol
const ocrNoise=t=>{const x=String(t||"").trim();
 return !x||/^[\s*.,:\/\-–—|_=~'"`!?()]+$/.test(x)
  ||/^(om|os|yo|yt|y0)(?=[a-z0-9]*\d)[a-z0-9]{1,4}\s*\*?\s*\d*$/i.test(x)
  ||new RegExp("\\b\\d{1,2}\\s+("+OCR_MON+")\\b|\\b("+OCR_MON+")\\s+\\d{4}\\b|\\b\\w*ber\\s+\\d{4}\\b","i").test(x)||new RegExp("\\b("+OCR_HARI+")\\b","i").test(x)
  ||/^(nama|address|alamat|potensi|sub)[\s,.:]*$/i.test(x)||/^(cancel|home|realisasi|simpan|batal|tambah)\b/i.test(x)
  ||/^x\s+cancel$/i.test(x)||/^\d{1,3}\s*%$/.test(x)||/^\d{1,3}$/.test(x)||/^\d{1,2}[.:]\d{2}$/.test(x)||/^(office|detail|jabatan)(\s+(office|detail|jabatan))*[\s:.]*$/i.test(x)||/^\d{5,}\s*[-–—]/.test(x)||/^(o[ms]|y[ot])[o0e5s][0-9:;.tsel]?\s*\*?\s*\d*$/i.test(x)||/^([o0]{1,2}[mn]|[o0]{1,2}[mn][o0][a-z0-9:;.]?)\s*[:;.]?\s*\d*$/i.test(x)||/^(os|yo|yt|y0)\s*[:;.]?\s*\d*$/i.test(x)};
const ocrLayoutRows=(words,vocab)=>{
 const ws=(words||[]).filter(w=>w&&w.text&&w.text.trim()&&w.bbox&&(w.confidence==null||w.confidence>-1));
 if(ws.length<4)return null;
 const hs=ws.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||20;
 ws.sort((a,b)=>(a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1));
 // 1. kelompokkan kata jadi baris, lalu potong baris jadi segmen (jarak besar = beda kolom)
 const lines=[];
 ws.forEach(w=>{const cy=(w.bbox.y0+w.bbox.y1)/2,L=lines.find(l=>Math.abs(l.cy-cy)<mh*0.6);if(L){L.w.push(w);L.cy=(L.cy*(L.w.length-1)+cy)/L.w.length}else lines.push({cy,w:[w]})});
 const segs=[];
 lines.forEach(l=>{l.w.sort((a,b)=>a.bbox.x0-b.bbox.x0);let cur=null;
  l.w.forEach(w=>{if(cur&&w.bbox.x0-cur.x1<mh*1.6){cur.t.push(w.text);cur.x1=w.bbox.x1;cur.y0=Math.min(cur.y0,w.bbox.y0);cur.y1=Math.max(cur.y1,w.bbox.y1)}else{cur={x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1,t:[w.text]};segs.push(cur)}})});
 let S=segs.map(s=>({...s,text:s.t.join(" ")}));
 // 2. tentukan area daftar: mulai dari judul bagian ("Rumah", dst.), berhenti di judul bagian berikutnya
 const catRe=/^(rumah|pasar|sekolah|kantor|ruko|toko|ib|phl|pelanggan|baru)$/i,
  isTtl=s=>{const t=s.text.trim();if(/^(ib|phl|pelanggan\s+baru)$/i.test(t))return true;const tk=t.split(/[^A-Za-z]+/).filter(Boolean);if(!tk.length||!tk.every(x=>catRe.test(x)))return false;if(/,/.test(t))return true;return S.some(o=>o!==s&&o.y0>s.y1&&o.y0<s.y1+mh*8&&o.x0-s.x0>mh*1.5)};
 const ttls=S.filter(isTtl).sort((a,b)=>a.y0-b.y0);
 if(ttls.length){const t1=ttls[0],nx=ttls.find(t=>t.y0>t1.y1+mh*2),end=nx?nx.y0-2:Infinity;
  let start=t1.y1-2;
  const hd=S.find(s=>/^nama$/i.test(s.text.trim())&&s.y0>t1.y1&&s.y0<Math.min(end,t1.y1+mh*8));if(hd)start=Math.max(start,hd.y1);
  S=S.filter(s=>s.y0>start&&s.y1<=end+mh)}
 S=S.filter(s=>!ocrNoise(s.text)).sort((a,b)=>a.y0-b.y0);
 // 3. gabung baris yang terbelah (rata kiri sama, jarak vertikal dekat) jadi satu sel
 const cells=[];
 S.forEach(s=>{const c=cells.find(c=>Math.abs(c.x0-s.x0)<mh*1.5&&s.y0-c.y1<mh*1.5&&s.y0>=c.y0),p={t:s.text,w:s.x1-s.x0};
  if(c){c.parts.push(p);c.y1=s.y1;c.x1=Math.max(c.x1,s.x1)}else cells.push({x0:s.x0,x1:s.x1,y0:s.y0,y1:s.y1,parts:[p]})});
 // 4. kolom = sel dengan x awal sama
 const cols=[];[...cells].sort((a,b)=>a.x0-b.x0).forEach(c=>{const k=cols.find(k=>Math.abs(k.x-c.x0)<mh*2);if(k){k.c.push(c);k.x=(k.x*(k.c.length-1)+c.x0)/k.c.length}else cols.push({x:c.x0,c:[c]})});
 cols.forEach(k=>{k.x=k.c.reduce((a,c)=>a+c.x0,0)/k.c.length});
 const big=cols.filter(k=>k.c.length>=(ttls.length?1:2)).sort((a,b)=>a.x-b.x);
 if(!big.length)return null;
 // kolom nama = kolom paling kiri yang punya >=2 sel; kolom alamat = kolom berikutnya di kanannya
 const mxc=Math.max(...big.map(k=>k.c.length)),left=big.find(k=>k.c.length>=Math.max(ttls.length?1:2,mxc*0.5))||big[0],right=big.find(k=>k.x>left.x+mh*3);
 const NOGLUE=/^(bu|ibu|ibuk|buk|pak|bapak|mbak|mba|mbk|mas|kak|hj|dik|om|rt|rw|no|jl|jln|gg|ds|kp|kec|rs|sd|sdn|smp|sma|mi|mts|ma)$/i;
 const build=(c,mx)=>{let t="";c.parts.forEach((p,i)=>{const x=p.t.trim(),m=i&&x.match(/^([A-Za-z]{1,3})(?=\d|\s|$)(.*)$/),pv=c.parts[i-1];
  if(m&&/[A-Za-z]$/.test(t)&&!NOGLUE.test(m[1])&&!/^r[tw]/i.test(x)&&pv.w>=mx*(m[1].length===1?0.7:0.88))t+=(t===t.toUpperCase()?m[1].toUpperCase():m[1])+(m[2]&&!/^\s/.test(m[2])?" ":"")+m[2];
  else t+=(i?" ":"")+x});return t.trim()};
 [left,right].forEach(k=>{if(!k)return;const mx=Math.max(...k.c.flatMap(c=>c.parts.map(p=>p.w)));k.c.forEach(c=>{c.text=build(c,mx)})});
 const nm=[...left.c].sort((a,b)=>a.y0-b.y0),ad=right?[...right.c].sort((a,b)=>a.y0-b.y0):[];
 if(nm.length<(ttls.length?1:2))return null;
 return nm.map((n,i)=>{const lo=n.y0-mh*1.5,hi=i+1<nm.length?nm[i+1].y0-mh*1.5:Infinity,o=ocrRow(n.text,ad.filter(a=>a.y0>=lo&&a.y0<hi).map(a=>a.text).join(" "),"");if(vocab)o.addr=ocrVocabFix(o.addr,vocab);return o}).filter(r=>r.name.length>=2&&/[A-Za-z]{2}/.test(r.name))};

// Mode tabel "Pelanggan" (Nama | Alamat | Action): baca per baris pakai posisi kata, abaikan header, ikon aksi, Previous/Next
const ocrIsTable=words=>{const t=(words||[]).map(w=>String(w.text||"").toLowerCase().replace(/[^a-z0-9]/g,""));
 const has=re=>t.some(x=>re.test(x));
 return (has(/^(filter|vfilter)$/)||has(/search$/)?1:0)+(has(/^(previous|next)$/)?1:0)+(has(/^act[il1]on$/)?1:0)+(t.includes("pelanggan")&&t.includes("home")?1:0)>=2};
const ocrTableRows=(words,vocab)=>{
 const ws=(words||[]).filter(w=>w&&w.text&&w.text.trim()&&w.bbox);
 if(ws.length<8||!ocrIsTable(ws))return null;
 const hs=ws.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||30,
  lc=w=>String(w.text).toLowerCase().replace(/[^a-z0-9]/g,"");
 // batas atas: di bawah header (Action / Nama / Alamat) atau "Search"; batas bawah: baris Previous/Next; batas kanan: sebelum kolom Action (jika ada)
 const sw=ws.filter(w=>/search$/.test(lc(w))),srY=sw.length?Math.max(...sw.map(w=>w.bbox.y1)):0,
  act=ws.filter(w=>/^act[il1]on$/.test(lc(w))&&w.bbox.y0>srY),hdr=ws.filter(w=>/^(nama|alamat|address)$/.test(lc(w))&&w.bbox.y0>srY),
  hdWords=act.length?act:hdr,top=hdWords.length?Math.max(...hdWords.map(w=>w.bbox.y1)):srY+mh*2.2,
  pv=ws.filter(w=>/^(previous|next)$/.test(lc(w))),bot=pv.length?Math.min(...pv.map(w=>w.bbox.y0))-2:Infinity,
  right=act.length?Math.min(...act.map(w=>w.bbox.x0))-mh*0.2:Infinity;
 const D=ws.filter(w=>w.bbox.y0>top&&w.bbox.y1<bot&&w.bbox.x0<right&&/[A-Za-z0-9]/.test(w.text)&&!/^(nama|alamat|action)$/i.test(w.text.trim()));
 if(D.length<2)return null;
 // 1. baris = kelompok kata nama/alamat yang sejajar; abaikan angka nomor urut di kiri saat mencari batas kolom
 const Da=D.filter(w=>/[A-Za-z]/.test(w.text));
 if(Da.length<2)return null;
 // pisahkan kolom nama dan alamat: celah horizontal terbesar per baris, ambil median
 const byY=Da.slice().sort((a,b)=>a.bbox.y0-b.bbox.y0),grp=[];
 byY.forEach(w=>{const g=grp.find(g=>Math.abs(g.y-w.bbox.y0)<mh*0.9);if(g){g.w.push(w);g.y=(g.y*(g.w.length-1)+w.bbox.y0)/g.w.length}else grp.push({y:w.bbox.y0,w:[w]})});
 const gaps=[];grp.forEach(g=>{const s=g.w.slice().sort((a,b)=>a.bbox.x0-b.bbox.x0);let bg=0,bx=null;for(let i=1;i<s.length;i++){const d=s[i].bbox.x0-s[i-1].bbox.x1;if(d>bg){bg=d;bx=(s[i].bbox.x0+s[i-1].bbox.x1)/2}}if(bx!=null&&bg>mh*1.5)gaps.push(bx)});
 if(!gaps.length)return null;gaps.sort((a,b)=>a-b);const B=gaps[gaps.length>>1];
 const nmW=D.filter(w=>(w.bbox.x0+w.bbox.x1)/2<B&&/[A-Za-z]/.test(w.text)&&!/^no$/i.test(w.text.trim())),adW=D.filter(w=>(w.bbox.x0+w.bbox.x1)/2>=B);
 // 2. baris nama: kata nama dengan y berdekatan
 const rows=[];nmW.slice().sort((a,b)=>a.bbox.y0-b.bbox.y0).forEach(w=>{const r=rows.find(r=>Math.abs(r.y-w.bbox.y0)<mh*0.9);if(r){r.w.push(w);r.y=(r.y*(r.w.length-1)+w.bbox.y0)/r.w.length}else rows.push({y:w.bbox.y0,w:[w],a:[]})});
 if(rows.length<1)return null;
 // 3. alamat dimasukkan ke baris nama terdekat (selisih y < setengah jarak antar baris)
 const pitch=rows.length>1?(rows[rows.length-1].y-rows[0].y)/(rows.length-1):mh*2.4;
 adW.forEach(w=>{let best=null,bd=1e9;rows.forEach(r=>{const d=Math.abs(w.bbox.y0-r.y);if(d<bd){bd=d;best=r}});if(best&&bd<pitch*0.6)best.a.push(w)});
 const J=r=>r.slice().sort((a,b)=>a.bbox.x0-b.bbox.x0).map(w=>w.text.trim()).join(" ").replace(/\s+/g," ").trim();
 return rows.map(r=>({nm:J(r.w),ad:J(r.a)})).filter(r=>(r.nm.match(/[A-Za-z]/g)||[]).length>=3||/[A-Za-z]{2}/.test(r.nm)&&r.ad.length>3).filter(r=>r.ad||(r.nm.match(/[A-Za-z]/g)||[]).length>=5).map(r=>{const o=ocrRow(r.nm,r.ad,"");o.name=o.name.replace(/([A-Za-z])ii\b/g,"$1i");if(vocab)o.addr=ocrVocabFix(o.addr,vocab);return o})};

// ===== Mode isi teks (cadangan): kenali nama dan alamat dari bentuk teksnya, tidak peduli kolom/layout =====
const OCR_ADDR_RE=/^(jl|jln|jalan|gg|gang|dsn|dusun|perum|perumahan|btn|lingk|lingkungan|kp|kampung|ds|desa|rt|rw|kec|kecamatan)\b/i,
 OCR_ADDR_SPLIT=/^(.+?)\s+((?:jl|jln|jalan|gg|gang|dsn|dusun|perum|perumahan|btn|lingk|lingkungan|kp|kampung|ds|desa)\b.*)$/i,
 OCR_ADDR_CONT=/^(kec|kecamatan|kab|kabupaten|kota|kel|kelurahan|ds|desa|rt|rw)\b/i,
 OCR_UIW=/^(pelanggan|yakult|lady|home|filter|search|new|action|previous|next|nama|alamat|address|no|kunjungan|beranda|rumah|pasar|sekolah|kantor|ruko|toko|cancel|simpan|batal|tambah|daftar|total|jumlah|keterangan|catatan|potensi|sub|edit|hapus|delete|menu|profil|laporan|data)$/i,
 OCR_TTLW=/^(bu|ibu|ibuk|buk|pak|bapak|mbak|mba|mbk|mas|kak|hj|dik|om)$/i;
// kamus nama jalan dari data pelanggan yang sudah ada di aplikasi
const ocrVocab=cust=>{const v=new Set();(cust||[]).forEach(c=>String(c&&c.street||"").split(/[\s.,\/-]+/).forEach(w=>{const t=w.toLowerCase().replace(/[^a-z]/g,"");if(t.length>=5&&!/^(jalan|perum|perumahan|dusun|lingkungan|kampung)$/.test(t))v.add(t)}));return v};
const ocrEd1=(a,b)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;if(a.length===b.length)return a.slice(i+1)===b.slice(i+1);return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i)};
const ocrVocabFix=(addr,v)=>{if(!v||!v.size||!addr)return addr;
 const P=String(addr).split(/([\s.,\/-]+)/),L=x=>x.toLowerCase().replace(/[^a-z]/g,""),U=x=>x.toUpperCase();
 for(let i=0;i<P.length;i+=2){const t=L(P[i]);if(!t)continue;
  if(i+2<P.length&&P[i+1]===" "){const j=L(P[i]+P[i+2]);if(j.length>=5&&v.has(j)&&!v.has(t)){P[i]=U(j);P[i+1]="";P[i+2]="";continue}}
  if(t.length>=5&&!v.has(t)){for(const w of v){if(ocrEd1(t,w)){P[i]=U(w);break}}}}
 return P.join("").replace(/\s+/g," ").trim()};
// koreksi dari perbaikan manual pengguna (tersimpan di HP)
const OCR_LK="bk_ocr_learn_v1",ocrL=s=>String(s||"").trim().toLowerCase();
const ocrLearnGet=()=>{try{return JSON.parse(localStorage.getItem(OCR_LK)||"{}")||{}}catch(e){return{}}};
const ocrLearnApply=rows=>{const m=ocrLearnGet();if(!Object.keys(m).length)return rows;return rows.map(r=>{const n=m["n|"+ocrL(r.name)],a=m["a|"+ocrL(r.addr)];return(n||a)?{...r,name:n||r.name,addr:a||r.addr}:r})};
const ocrLearnSave=rows=>{try{const m=ocrLearnGet();rows.forEach(r=>{if(r.n0!=null&&ocrL(r.n0)&&r.name.trim()&&ocrL(r.n0)!==ocrL(r.name))m["n|"+ocrL(r.n0)]=r.name.trim();if(r.a0!=null&&ocrL(r.a0)&&r.addr.trim()&&ocrL(r.a0)!==ocrL(r.addr))m["a|"+ocrL(r.a0)]=r.addr.trim()});
 const k=Object.keys(m);if(k.length>400)k.slice(0,k.length-400).forEach(x=>{delete m[x]});localStorage.setItem(OCR_LK,JSON.stringify(m))}catch(e){}};
const ocrContentRows=(words,vocab)=>{
 const ws=(words||[]).filter(w=>w&&w.text&&w.text.trim()&&w.bbox);if(ws.length<4)return null;
 const hs=ws.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||30;
 // 1. kata -> baris -> segmen (celah horizontal besar = beda sel)
 const lines=[];ws.slice().sort((a,b)=>(a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1)).forEach(w=>{const cy=(w.bbox.y0+w.bbox.y1)/2,L=lines.find(l=>Math.abs(l.cy-cy)<mh*0.9);if(L){L.w.push(w);L.cy=(L.cy*(L.w.length-1)+cy)/L.w.length}else lines.push({cy,w:[w]})});
 const segs=[];lines.forEach(l=>{l.w.sort((a,b)=>a.bbox.x0-b.bbox.x0);let c=null;l.w.forEach(w=>{if(c&&(w.bbox.x0-c.x1<mh*0.9||(/^(jl|jln|ji|j1)\.?$/i.test(c.t.join(" "))&&w.bbox.x0-c.x1<mh*2.5))){c.t.push(w.text);c.x1=w.bbox.x1;c.y0=Math.min(c.y0,w.bbox.y0);c.y1=Math.max(c.y1,w.bbox.y1)}else{c={x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1,t:[w.text]};segs.push(c)}})});
 // 2. beri label dari isi teks
 const items=[];
 const isAddr=t=>{const x=t.trim();if(!x)return false;if(OCR_ADDR_RE.test(x))return true;if(/^j[l1]{1,2}n?[.\s-]*[A-Za-z]{3,}/i.test(x)&&!/^(jl|jln)$/i.test(x))return true;if(/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(x)&&/[A-Za-z]{3,}/.test(x))return true;
  const tk=x.split(/[\s.,\/-]+/).map(a=>a.toLowerCase().replace(/[^a-z]/g,"")).filter(Boolean);return !!vocab&&vocab.size>0&&tk.some(a=>vocab.has(a))&&!tk.some(a=>OCR_TTLW.test(a))};
 const nameInfo=t=>{const x=t.replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g,"").trim();if(x.length<2||x.length>32||/\d/.test(x))return null;const tk=x.split(/\s+/);if(tk.length>4)return null;
  const al=(x.match(/[A-Za-z]/g)||[]).length;if(al/x.replace(/\s/g,"").length<0.85)return null;if(tk.every(a=>OCR_UIW.test(a.replace(/[^A-Za-z]/g,""))))return null;
  const ti=tk.some(a=>OCR_TTLW.test(a.replace(/[^A-Za-z]/g,"")))||/^[A-Za-z]{3,}(ibu|mbak|bapak)$/i.test(tk[tk.length-1]);return{titled:ti,text:x}};
 segs.forEach(s=>{let t=s.t.join(" ").replace(/(?<=[A-Za-z])[\]|!](?=[A-Za-z]|\s|$)/g,"I").replace(/(^|[\s-])J[I1|!](?=[\s.][A-Za-z])/g,"$1Jl").replace(/\s+/g," ").trim();if(t.length<2||ocrNoise(t)||/^(previous|next|filter|search|action|home|new)\b/i.test(t.replace(/^[^A-Za-z]+/,"")))return;
  const mk=(txt,x0,x1,kind,extra)=>items.push({...extra,text:txt,x0,x1,y0:s.y0,y1:s.y1,cy:(s.y0+s.y1)/2,kind});
  const sp=t.match(OCR_ADDR_SPLIT);
  if(sp&&!isAddr(sp[1])&&nameInfo(sp[1])){const ni=nameInfo(sp[1]),w=(s.x1-s.x0)/Math.max(1,t.length),cut=s.x0+w*sp[1].length;mk(ni.text,s.x0,cut,"name",{titled:ni.titled});mk(sp[2],cut,s.x1,"addr");return}
  if(isAddr(t)){mk(t.replace(/^[^A-Za-z0-9]+/,""),s.x0,s.x1,"addr");return}
  const ni=nameInfo(t);if(ni)mk(ni.text,s.x0,s.x1,"name",{titled:ni.titled})});
 // 3. sambung lanjutan alamat (mis. "Kec Ambulu" di bawah alamat)
 const A=items.filter(i=>i.kind==="addr").sort((a,b)=>a.cy-b.cy),dead=new Set();
 A.forEach(a=>{if(!OCR_ADDR_CONT.test(a.text))return;const p=A.filter(o=>o!==a&&!dead.has(o)&&o.cy<a.cy&&a.cy-o.cy<mh*2.4&&Math.abs(o.x0-a.x0)<mh*4).pop();if(p){p.text+=" "+a.text;p.x1=Math.max(p.x1,a.x1);p.y1=a.y1;dead.add(a)}});
 const addr=A.filter(a=>!dead.has(a)),names=items.filter(i=>i.kind==="name");
 // 4. pasangkan nama dengan alamat terdekat (sebaris, atau nama tepat di atas alamat)
 const pairs=[];names.forEach((n,ni)=>addr.forEach((a,ai)=>{const dy=a.cy-n.cy,adx=Math.abs(a.x0-n.x0);let c=Infinity;
  if(Math.abs(dy)<mh*1.2)c=Math.abs(dy)*0.5+(a.x0<n.x0?mh*6:0)+Math.max(0,a.x0-n.x1)*0.05;
  else if(dy>0&&dy<mh*3.6&&adx<mh*4)c=dy+adx*0.3+mh;
  else if(dy<0&&dy>-mh*3.6&&adx<mh*4)c=-dy+adx*0.3+mh*2.5;
  if(c<Infinity)pairs.push({c,ni,ai})}));
 pairs.sort((a,b)=>a.c-b.c);const nu=new Set(),au=new Set(),link=new Map();
 pairs.forEach(p=>{if(nu.has(p.ni)||au.has(p.ai))return;nu.add(p.ni);au.add(p.ai);link.set(p.ni,p.ai)});
 const pool=names.map((n,i)=>i).filter(i=>!nu.has(i)&&!names[i].titled),p2=[];
 names.forEach((n,ni)=>{if(nu.has(ni)||!n.titled)return;pool.forEach(pi=>{const a=names[pi],dy=a.cy-n.cy,adx=Math.abs(a.x0-n.x0);let c=Infinity;
  if(Math.abs(dy)<mh*1.2&&a.x0>=n.x0)c=Math.abs(dy)*0.5+Math.max(0,a.x0-n.x1)*0.05;else if(dy>0&&dy<mh*3.6&&adx<mh*4)c=dy+adx*0.3+mh;if(c<Infinity)p2.push({c,ni,pi})})});
 p2.sort((a,b)=>a.c-b.c);const gone=new Set(),extra=new Map();
 p2.forEach(p=>{if(nu.has(p.ni)||gone.has(p.pi))return;nu.add(p.ni);gone.add(p.pi);extra.set(p.ni,names[p.pi].text)});
 // 5. susun baris: nama tanpa alamat hanya diterima kalau ada gelar (Bu/Pak/Mbak/...)
 const out=[];
 names.forEach((n,ni)=>{if(gone.has(ni))return;const ai=link.get(ni);if(ai==null&&!n.titled)return;out.push({y:n.cy,x:n.x0,nm:n.text,ad:ai!=null?addr[ai].text:(extra.get(ni)||"")})});
 addr.forEach((a,ai)=>{if(au.has(ai))return;if(OCR_ADDR_RE.test(a.text)&&/^(jl|jln|jalan|gg|gang)\b/i.test(a.text))out.push({y:a.cy,x:a.x0,nm:"",ad:a.text})});
 out.sort((a,b)=>a.y-b.y||a.x-b.x);
 const rows=out.map(r=>{const o=ocrRow(r.nm,r.ad,"");o.addr=ocrVocabFix(o.addr,vocab);o.name=o.name.replace(/([A-Za-z])ii\b/g,"$1i");o.addr=o.addr.replace(/^J[i1|!](?=[\s.])/,"Jl").replace(/['"`|\s]+$/,"");o.warn=!o.name||!o.addr;return o});
 return rows.length?rows:null};

// Apakah teks ini berbentuk alamat? Dipakai untuk menilai hasil parser lama
const ocrLooksAddr=(t,v)=>{const x=String(t||"").trim();if(!x)return false;if(OCR_ADDR_RE.test(x)||/^j[l1i|!]{1,2}n?[.\s-]+[A-Za-z]{3,}/i.test(x))return true;if(/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(x)&&/[A-Za-z]{3,}/.test(x))return true;
 const tk=x.split(/[\s.,\/-]+/).map(a=>a.toLowerCase().replace(/[^a-z]/g,"")).filter(Boolean);return !!v&&v.size>0&&tk.some(a=>v.has(a))&&!tk.some(a=>OCR_TTLW.test(a))};
// nilai kualitas hasil: baris "bagus" = ada nama yang bukan alamat dan ada alamat yang tidak mirip nama
const ocrRowsGood=(rows,v)=>(rows||[]).filter(r=>{const n=String(r.name||"").trim(),a=String(r.addr||"").trim();return n.length>=2&&a&&!ocrLooksAddr(n,v)&&(ocrLooksAddr(a,v)||/\d/.test(a)||a.split(/\s+/).length>=2)}).length;
const ocrSuspicious=(rows,v)=>{const n=(rows||[]).length;return !n||ocrRowsGood(rows,v)<n*0.6};

const ocrLoadLib=()=>window.Tesseract?Promise.resolve(window.Tesseract):new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";sc.onload=()=>window.Tesseract?res(window.Tesseract):rej(new Error("lib"));sc.onerror=()=>rej(new Error("lib"));document.head.appendChild(sc)});
const ocrPrep=async(f,up,bin)=>{const bm=await createImageBitmap(f);try{const sc=up&&Math.min(bm.width,bm.height)<1500?Math.min(2,6000/Math.max(bm.width,bm.height)):Math.min(1,3200/Math.max(bm.width,bm.height)),w=Math.round(bm.width*sc),h=Math.round(bm.height*sc),cv=document.createElement("canvas");cv.width=w;cv.height=h;const cx=cv.getContext("2d");cx.drawImage(bm,0,0,w,h);const im=cx.getImageData(0,0,w,h),d=im.data;let lo=255,hi=0;for(let i=0;i<d.length;i+=4){const g=d[i]*.299+d[i+1]*.587+d[i+2]*.114;d[i]=d[i+1]=d[i+2]=g;if(g<lo)lo=g;if(g>hi)hi=g}const r=Math.max(1,hi-lo),hg=new Array(256).fill(0);for(let i=0;i<d.length;i+=4){const v=(d[i]-lo)*255/r;d[i]=d[i+1]=d[i+2]=v;hg[Math.min(255,v|0)]++}
 if(bin){const tot=d.length/4;let sa=0;for(let t=0;t<256;t++)sa+=t*hg[t];let sb=0,wb=0,bv=-1,th=128;for(let t=0;t<256;t++){wb+=hg[t];if(!wb)continue;const wf=tot-wb;if(!wf)break;sb+=t*hg[t];const mb=sb/wb,mf=(sa-sb)/wf,v=wb*wf*(mb-mf)*(mb-mf);if(v>bv){bv=v;th=t}}for(let i=0;i<d.length;i+=4){const v=d[i]>th?255:0;d[i]=d[i+1]=d[i+2]=v}}
 cx.putImageData(im,0,0);return cv}finally{try{bm.close()}catch(e){}}};
const ocrRead=async(f,onP,up,bin)=>{const T=await ocrLoadLib(),lg={logger:m=>{if(onP&&m.status==="recognizing text")onP(m.progress)}};let w;try{w=await T.createWorker("ind",1,lg)}catch(e){w=await T.createWorker("eng",1,lg)}try{if(bin){try{await w.setParameters({tessedit_pageseg_mode:"6"})}catch(e){}}let cv=await ocrPrep(f,up,bin),r=await w.recognize(cv);if(!up&&ocrIsTable(r.data.words)&&cv.width<1500){cv=await ocrPrep(f,true);r=await w.recognize(cv)}return{text:r.data.text||"",words:r.data.words||[]}}finally{try{await w.terminate()}catch(e){}}};
function App(){
 const[vw,setVw]=useState(typeof window!=="undefined"?window.innerWidth:400);useEffect(()=>{const f=()=>setVw(window.innerWidth);window.addEventListener("resize",f);window.addEventListener("orientationchange",f);return()=>{window.removeEventListener("resize",f);window.removeEventListener("orientationchange",f)}},[]);const wide=vw>=768,desk=vw>=1024;
 const bkBoxRef=React.useRef(null),rbBoxRef=React.useRef(null),rbTouch=React.useRef(null);const[bkW,setBkW]=useState(0);
 const[S,setS]=useState(()=>{try{const j=localStorage.getItem(KEY);if(j){const o=JSON.parse(j);if(!o.noDummyV1){const ref=new Set();Object.values(o.days||{}).forEach(d=>{Object.keys(d.tx||{}).forEach(k=>ref.add(k.split("|")[1]));Object.values(d.sv||{}).forEach(v=>Object.keys((v&&v.data&&v.data.tx)||{}).forEach(k=>ref.add(k)))});o.customers=(o.customers||[]).filter(c=>!(/^(c[1-8]|d\d+)$/.test(c.id)&&!ref.has(c.id)));Object.entries(o.pdms||{}).forEach(([k,r])=>{const q=r.pdm||{},b=r.bb||{};if(q.YO===100&&q.OM===60&&q.OS===40&&q.YT===30&&b.YO===30&&b.OM===10&&b.OS===5&&b.YT===5&&r.fromSesi==="Sore"&&r.toSesi==="Pagi"&&!Object.keys(o.days||{}).some(d=>d>=r.fromDate&&d<=r.toDate&&Object.keys((o.days[d]||{}).sv||{}).length))delete o.pdms[k]});o.noDummyV1=1}if(!o.radV2){if(!o.radius||o.radius<=3)o.radius=15;o.radV2=1}if(!o.capV1){const U=v=>typeof v==="string"?v.toUpperCase():v;(o.customers||[]).forEach(c=>{c.name=U(c.name);c.grp=U(c.grp);c.street=U(c.street)});o.capV1=1}if(!o.noInstIbV1)stripInstIb(o);return o}}catch(e){}return seedFull()});
 const initActDate=(st)=>{const ym=st&&st.activeYm,TD0=today();if(ym&&ym!==TD0.slice(0,7)){const[yy,mm]=ym.split("-").map(Number);return ym+"-"+String(new Date(yy,mm,0).getDate()).padStart(2,"0")}return TD0};
 const[pg,setPg]=useState("Beranda"),[date,setDate]=useState(()=>initActDate(S)),[slot,setSlot]=useState(()=>HARI[new Date().getDay()]+" "+sesiNow());
 const[toast,setToast]=useState(null),[ask,setAsk]=useState(null),[askTxt,setAskTxt]=useState(""),[askChk,setAskChk]=useState(false),[form,setForm]=useState(null),[pbModal,setPbModal]=useState(null),[geoBusy,setGeoBusy]=useState(false),[geoStat,setGeoStat]=useState(""),[wilRes,setWilRes]=useState([]),[desaOpen,setDesaOpen]=useState(false),[kecPick,setKecPick]=useState(false),[q,setQ]=useState(""),[cat,setCat]=useState(""),[showOff,setShowOff]=useState(false);
 const geoRef=React.useRef({w:null,t:null,best:null,seq:0,n:0,t0:0});
 const[gps,setGps]=useState({s:"Belum aktif",acc:null}),[np,setNp]=useState({fromDate:today(),fromSesi:"Sore",toDate:addDays(today(),1),toSesi:"Pagi",...z()}),[editPdm,setEditPdm]=useState(null);
 const kpTouch=React.useRef({d:0,z:1}).current;
 const[qs,setQs]=useState(false),[qc,setQc]=useState(""),[qp,setQp]=useState("OM"),[evf,setEvf]=useState(false),[kpl,setKpl]=useState(false),[kpz,setKpz]=useState(1),[kpFull,setKpFull]=useState(false),[rbh,setRbh]=useState(()=>HARI[new Date().getDay()]+" "+sesiNow()),[rbc,setRbc]=useState(""),[rbYm,setRbYm]=useState(null),[rbFlip,setRbFlip]=useState(null),[rbStick,setRbStick]=useState(null),[rbAct,setRbAct]=useState("aktif"),[rbx,setRbx]=useState({}),[bdt,setBdt]=useState("gab"),[bdSet,setBdSet]=useState(false),[bdSum,setBdSum]=useState(false),[bdSumD,setBdSumD]=useState(""),[srgD,setSrgD]=useState(null),[pkOpen,setPkOpen]=useState(-1),[bioEdit,setBioEdit]=useState(false),[jc,setJcS]=useState(loadJ),jcRef=useRef(null),sRef=useRef(null),jsync=useRef(null),[bioFoto,setBioFoto]=useState(()=>{try{return localStorage.getItem(FOTO_KEY)||""}catch(e){return ""}});
 const[sideOpen,setSideOpen]=useState(true),[bkSel,setBkSel]=useState(false),[petaBlk,setPetaBlk]=useState(""),[petaTab,setPetaTab]=useState("peta"),[petaBm,setPetaBm]=useState(false);
 const[plgQ,setPlgQ]=useState(""),[plgBlk,setPlgBlk]=useState(""),[plgCat,setPlgCat]=useState(""),[plgSt,setPlgSt]=useState("aktif"),[plgGps,setPlgGps]=useState(""),[epick,setEpick]=useState(null),[foto,setFoto]=useState(null),[realImp,setRealImp]=useState(null);
 const[storageWarn,setStorageWarn]=useState(false),[online,setOnline]=useState(typeof navigator!=="undefined"?navigator.onLine:true),[swReady,setSwReady]=useState(typeof window!=="undefined"?!!(window.__bkOfflineReady||(navigator.serviceWorker&&navigator.serviceWorker.controller)):false),[chartDay,setChartDay]=useState(null),[chartSpan,setChartSpan]=useState("7"),[evalCmp,setEvalCmp]=useState("auto"),[evalCat,setEvalCat]=useState(""),[evDaySel,setEvDaySel]=useState(null),[evWeekIdx,setEvWeekIdx]=useState(null),[evMissCat,setEvMissCat]=useState(""),[evWeekCat,setEvWeekCat]=useState(""),[evDayDet,setEvDayDet]=useState(false),[evWeekDet,setEvWeekDet]=useState(false);
 useEffect(()=>{const el=bkBoxRef.current;if(!el)return;const u=()=>setBkW(el.clientWidth||0);u();if(typeof ResizeObserver!=="undefined"){const ro=new ResizeObserver(u);ro.observe(el);return()=>ro.disconnect()}},[pg,bkSel,vw]);
 useEffect(()=>{const u=()=>setOnline(true),d=()=>setOnline(false),sw=()=>setSwReady(true);window.addEventListener("online",u);window.addEventListener("offline",d);window.addEventListener("bk-offline-ready",sw);return()=>{window.removeEventListener("online",u);window.removeEventListener("offline",d);window.removeEventListener("bk-offline-ready",sw)}},[]);
 /* Simpan ke HP ditunda 0,6 detik supaya tidak berat tiap ketukan (penting di HP entri); dipaksa simpan saat aplikasi ditutup / pindah aplikasi */
 useEffect(()=>{const f=S.bio&&S.bio.foto;if(!f)return;try{localStorage.setItem(FOTO_KEY,f)}catch(e){return}setBioFoto(f);upd(n=>{n.bio={ts:(n.bio&&n.bio.ts)||Date.now()}})},[S.bio&&S.bio.foto]);
 useEffect(()=>{let done=false;const save=()=>{if(done)return;done=true;try{localStorage.setItem(KEY,JSON.stringify(S));setStorageWarn(false)}catch(e){try{const p=pruneTracks(S);localStorage.setItem(KEY,JSON.stringify(p));setStorageWarn(false)}catch(e2){setStorageWarn(true)}}},t=setTimeout(save,600),vis=()=>{if(document.visibilityState==="hidden")save()};window.addEventListener("pagehide",save);document.addEventListener("visibilitychange",vis);return()=>{clearTimeout(t);window.removeEventListener("pagehide",save);document.removeEventListener("visibilitychange",vis)}},[S]);
 useEffect(()=>{const ym=today().slice(0,7),exp=monthsWithData(S).filter(x=>!inWindow(x,ym));
  if(!exp.length){if(!S.retV1)setS(s0=>({...s0,retV1:1}));return}
  const nm=exp.map(x=>{const[yy,mm]=x.split("-").map(Number);return BLN[mm-1]+" "+yy}).join(", ");
  if(S.retV1){upd(n=>{pruneRetention(n,ym,purgeYm)});say("Data "+nm+" dihapus otomatis (lebih dari 2 bulan dari bulan ini)");return}
  setAsk({t:`Ada data BK ${nm} yang sudah lebih dari 2 bulan dari bulan ini. Mulai sekarang aplikasi hanya menyimpan maksimal 5 bulan (2 bulan sebelum sampai 2 bulan sesudah bulan ini) supaya HP tidak berat, dan data yang lebih lama dihapus otomatis. Simpan dulu ke PDF/Excel lewat menu Pengaturan bila masih dibutuhkan.`,confirmCheck:"Saya sudah menyimpan datanya, hapus data lama",okLabel:"Hapus data lama",ok:()=>{upd(n=>{pruneRetention(n,ym,purgeYm);n.retV1=1});say("Data "+nm+" dihapus")}});
 },[]);
 useEffect(()=>{setRbYm(null)},[S.activeYm]);
 useEffect(()=>{const fx=[];manualPdmList(S).forEach(c=>{let any=false;Object.keys(S.days).forEach(d=>["Pagi","Sore"].forEach(se=>{if(inCyc(c,sk(d,se))&&(S.days[d].sv||{})[se])any=true}));if(!any)return;const b=cycBB(S,c);if(P.some(p=>((c.rec.bb||{})[p]||0)!==b[p]))fx.push([c.key,b])});
  if(fx.length)upd(n=>{fx.forEach(([k,b])=>{if(n.pdms[k])n.pdms[k].bb={...b}})})},[S.days,S.pdms]);
 const stopGeo=()=>{const g=geoRef.current;g.seq=(g.seq||0)+1;if(g.w!=null){try{navigator.geolocation.clearWatch(g.w)}catch(e){}g.w=null}if(g.t){clearTimeout(g.t);g.t=null}};
 useEffect(()=>()=>stopGeo(),[]);
 useEffect(()=>{if(!form||!online){setWilRes([]);if(!form)setDesaOpen(false);return}
  const qd=(form.desa||"").trim();if(qd.length<3){setWilRes([]);return}
  let dead=false;const tm=setTimeout(async()=>{
   try{const r=await fetch("https://nominatim.openstreetmap.org/search?q="+encodeURIComponent(qd)+"&countrycodes=id&format=jsonv2&addressdetails=1&limit=15&accept-language=id");
    if(!r.ok||dead)return;const js=await r.json();if(dead||!Array.isArray(js))return;
    const out=[];js.forEach(x=>{const a=x.address||{};
     const d=cleanWil(a.village||a.suburb||a.neighbourhood||a.hamlet||a.quarter||(x.display_name||"").split(",")[0]||"");
     const k=cleanWil(a.city_district||a.district||a.subdistrict||a.municipality||"");
     const c=cleanCity(a.city||a.town||a.regency||a.county||a.state_district||"");
     if(d&&(k||c))out.push({desa:d,kecamatan:k,kota:c})});
    setWilRes(out)}catch(e){}},350);
  return()=>{dead=true;clearTimeout(tm)}},[form?.desa,online]);
 const say=(m,ok=true)=>{setToast({m,ok});setTimeout(()=>setToast(null),3000)};
 const upd=fn=>setS(s=>{const n=JSON.parse(JSON.stringify(s));fn(n);return n});
 const TD=today(),actYm=S.activeYm||TD.slice(0,7),D=getD(S,date),run=!!(S.days[TD]&&S.days[TD].session.on),blk=slot,sesi=slot.split(" ")[1],allPdms=manualPdmList(S),cy=cyc(S,sk(date,sesi)),CS=cycSales(S,cy,true),SV=cycSales(S,cy),RC={reg:SV.reg,ib:SV.ib,pdm:cy?cy.rec.pdm:z(),bb:cy?cy.rec.bb:z()},RL={...RC,reg:CS.reg,ib:CS.ib},
  sd=slotData(D,sesi),sv=(D.sv||{})[sesi],cySl=cy?cycSlots(cy,TD>date?TD:date):[{d:date,se:sesi}],svOf=x=>((getD(S,x.d).sv||{})[x.se]),dirtyN=cySl.filter(x=>JSON.stringify(slotData(getD(S,x.d),x.se))!==JSON.stringify(svOf(x)?svOf(x).data:{tx:{},ib:[]})).length,dirty=dirtyN>0,svAt=Math.max(0,...cySl.map(x=>(svOf(x)||{}).at||0));
 const jmIssues=[];{const seen=new Set();cySl.concat({d:date,se:sesi}).forEach(x=>{const skey=x.d+"|"+x.se;if(seen.has(skey))return;seen.add(skey);const dx=getD(S,x.d);Object.entries(dx.jm||{}).forEach(([k,v])=>{const[se0,cc0]=k.split("|");if(se0!==x.se||cc0==="Toko"||cc0==="IB")return;const er=jmErr(se0,v);if(er)jmIssues.push({d:x.d,se:se0,cc:cc0,msg:er.msg})})})}
 const stockMode=hasStock(cy),sisaNeg=stockMode?summary(RL).filter(x=>x.Sisa<0):[];
 const jumpPdm=c=>{const sl=cycSlots(c,TD>c.fromDate?TD:c.fromDate),sn=sesiNow(),hit=sl.find(x=>x.d===TD&&x.se===sn)||sl.find(x=>x.d===TD)||sl[0]||{d:c.fromDate,se:c.fromSesi,h:HARI[new Date(c.fromDate+"T00:00:00").getDay()]};setDate(hit.d);setSlot(hit.h+" "+hit.se);setBkSel(false);setPg("BK")};

 const goEditBk=d=>{setDate(d);setSlot(rbh);setBkSel(false);setPg("BK")};
 const askSave=()=>{if(jmIssues.length)return say(`Tidak bisa disimpan: ${jmIssues[0].cc} (${jmIssues[0].se}) — ${jmIssues[0].msg}`,false);
  if(sisaNeg.length)return say(`Tidak bisa disimpan: Sisa botol minus (${sisaNeg.map(x=>x.Produk+" "+x.Sisa).join(", ")}). Kurangi input atau tambah PDM.`,false);
  const sl=z();cySl.forEach(x=>{const dx=slotData(getD(S,x.d),x.se);Object.values(dx.tx).forEach(t=>P.forEach(p=>sl[p]+=t[p]||0));dx.ib.forEach(b=>P.forEach(p=>sl[p]+=b[p]||0))});
  const pd=cy?cy.rec.pdm:z(),sisa=P.map(p=>Math.max(0,(pd[p]||0)-sl[p]));
  setAsk({t:`Simpan semua BK ${cy?"periode "+pdmLabel(cy):slot} (${cySl.length} sesi) sekaligus? Terjual: ${P.map(p=>p+" "+sl[p]).join(", ")} botol (reguler + IB).`+(cy&&stockMode?` Sisa botol (${P.map((p,i)=>p+" "+sisa[i]).join(", ")}) otomatis jadi BB. `:" ")+(cy?`Setelah disimpan, masuk Breakdown & Realisasi di tanggal akhir periode.`:`Tanggal ini belum masuk periode; tutup periode di BD&Real agar terhitung.`),
   ok:()=>{upd(n=>{cySl.forEach(x=>{const d0=n.days[x.d]||newDay(),dx=slotData(d0,x.se),had=d0.sv&&d0.sv[x.se];if(!(Object.keys(dx.tx).length||dx.ib.length||dx.jm||had))return;
     const d=dayOf(n,x.d);d.sv=d.sv||{};d.sv[x.se]={at:Date.now(),data:JSON.parse(JSON.stringify(dx))}});
    if(cy&&stockMode){const rec=n.pdms[cy.key],cc=pdmList(n).find(c=>c.key===cy.key);if(rec&&cc){const ss=cycSales(n,cc);rec.bb=rec.bb||z();P.forEach(p=>{rec.bb[p]=Math.max(0,(rec.pdm[p]||0)-ss.reg[p]-ss.ib[p])})}}});
    say(cy&&stockMode?`BK ${cySl.length} sesi tersimpan. Sisa ${sum(P.reduce((o,p,i)=>({...o,[p]:sisa[i]}),{}))} botol jadi BB`:cy?`BK ${cySl.length} sesi tersimpan`:"BK "+slot+" tersimpan dan masuk realisasi")}})};
 const hasSessData=cySl.some(x=>{const dx=getD(S,x.d),h0=x.h||HARI[new Date(x.d+"T00:00:00").getDay()];return Object.keys(dx.tx||{}).some(k=>k.startsWith(x.se+"|"))||(dx.ib||[]).some(b=>b.sesi===x.se)||Object.keys(dx.jm||{}).some(k=>k.startsWith(x.se+"|")&&(dx.jm[k].a||dx.jm[k].b))||!!(dx.sv&&dx.sv[x.se])||S.customers.some(c=>c.pbDate===x.d&&(c.block===h0+" "+x.se||(c.block||"").split(" ")[1]===x.se))});
 const askDelBk=()=>{
  let bot=0;
  cySl.forEach(x=>{const dx=slotData(getD(S,x.d),x.se);bot+=Object.values(dx.tx).reduce((a,t)=>a+sum(t),0)+dx.ib.reduce((a,b)=>a+sum(b),0)});
  const scopeTxt=cy?`1 periode ${pdmLabel(cy)} (${cySl.length} sesi)`:`sesi ${slot} (${ds(date)})`;
  setAsk({
   t:`Hapus semua data BK ${scopeTxt} — ${fmt(bot)} botol (reguler + IB), status kunjungan, jam, dan realisasinya? Daftar pelanggan tetap aman.`,
   okLabel:cy?"Hapus 1 Periode":"Hapus Data",
   ok:()=>{
    upd(n=>{
     cySl.forEach(x=>{
      const d0=n.days&&n.days[x.d],h0=x.h||HARI[new Date(x.d+"T00:00:00").getDay()];
      if(d0){
       Object.keys(d0.tx||{}).forEach(k=>{if(k.startsWith(x.se+"|"))delete d0.tx[k]});
       d0.ib=(d0.ib||[]).filter(b=>b.sesi!==x.se);
       if(d0.jm)Object.keys(d0.jm).forEach(k=>{if(k.startsWith(x.se+"|"))delete d0.jm[k]});
       if(d0.sv)delete d0.sv[x.se];
      }
      n.customers.forEach(c=>{if(c.pbDate===x.d&&(c.block===h0+" "+x.se||(c.block||"").split(" ")[1]===x.se)){c.pbDate=null;c.pbType=null}});
     });
     if(cy&&stockMode&&n.pdms[cy.key]){
      const rec=n.pdms[cy.key],cc=pdmList(n).find(c=>c.key===cy.key);
      if(rec&&cc){const ss=cycSales(n,cc);rec.bb=rec.bb||z();P.forEach(p=>{rec.bb[p]=Math.max(0,(rec.pdm[p]||0)-ss.reg[p]-ss.ib[p])})}
     }
    });
    say(`Data BK ${scopeTxt} dihapus`);
   }
  });
 };
 const onPos=(lat,lng,acc,sim)=>{
  if(!sim&&acc!=null&&acc>MAX_GPS_ACC)return;
  setS(s=>{
   const d0=getD(s,TD),t=Date.now(),se=sesiNow(new Date(t)),l=d0.track[d0.track.length-1],minStep=sim?2:Math.max(8,Math.min(20,(acc||10)*0.6)),hyst=Math.max(5,Math.min(15,(acc||10)*0.5));
   const addTr=!l||dist(l,{lat,lng})>=minStep||(t-l.t>60000&&dist(l,{lat,lng})>=4);
   const detOps=[];
   s.customers.forEach(c=>{
    if(c.inst||c.lat==null||!isCustActiveOn(c,TD))return;
    const dk=se+"|"+c.id,e=d0.det[dk]||(!d0.det[c.id]?null:isPagiAt(d0.det[c.id].in)===(se==="Pagi")?d0.det[c.id]:null),dsC=dist(c,{lat,lng});
    if(dsC<=s.radius){if(!e)detOps.push({dk,act:"in"});else if(e.out||!d0.det[dk])detOps.push({dk,e,act:"re"})}
    else if(e&&!e.out&&dsC>s.radius+hyst)detOps.push({dk,e,act:"out"});
   });
   if(!addTr&&!detOps.length)return s;
   const n=JSON.parse(JSON.stringify(s)),d=dayOf(n,TD);
   if(addTr)d.track.push({t,lat,lng,acc,sim:!!sim});
   let ord=Object.keys(d.det).filter(k=>k.startsWith(se+"|")||(!k.includes("|")&&isPagiAt(d.det[k].in)===(se==="Pagi"))).length;
   detOps.forEach(op=>{
    if(op.act==="in"){ord++;d.det[op.dk]={in:t,out:null,o:ord}}
    else if(op.act==="re"){const ref=d.det[op.dk]||d.det[op.dk.split("|")[1]]||{...op.e};ref.out=null;d.det[op.dk]=ref}
    else if(op.act==="out"){const ref=d.det[op.dk]||d.det[op.dk.split("|")[1]]||{...op.e};ref.out=t;d.det[op.dk]=ref}
   });
   return n;
  })};
 useEffect(()=>{
  if(!run){setGps({s:"Belum aktif",acc:null});return}
  if(!navigator.geolocation){setGps({s:"GPS tidak tersedia di browser ini",acc:null});return}
  setGps({s:"Mencari sinyal GPS...",acc:null});
  const id=navigator.geolocation.watchPosition(p=>{const acc=p.coords.accuracy;setGps({s:acc>MAX_GPS_ACC?"Sinyal lemah (disaring)":"Aktif",acc});onPos(p.coords.latitude,p.coords.longitude,acc)},
   e=>setGps({s:e.code===1?"Izin lokasi ditolak":"GPS gagal: "+e.message,acc:null}),{enableHighAccuracy:true,maximumAge:2000,timeout:15000});
  return()=>navigator.geolocation.clearWatch(id)},[run]);
 const mulai=()=>{upd(n=>{dayOf(n,TD).session={on:true,start:Date.now(),end:null}});say("Sesi kerja dimulai. Meminta izin lokasi...")};
 const selesai=()=>{upd(n=>{const d=dayOf(n,TD);d.session.on=false;d.session.end=Date.now()});say("Sesi selesai. GPS dihentikan.")};
 const warnStock=(p,add)=>{if(!stockMode)return;const tot=CS.reg[p]+CS.ib[p]+add;if(tot>RC.pdm[p])say(cy?`Penjualan ${p} (${tot}) melebihi PDM (${RC.pdm[p]})`:"Periode untuk tanggal ini belum dibuat",false)};
 const setJm=(cc,k,v)=>upd(n=>{const d=dayOf(n,date);d.jm=d.jm||{};const kk=sesi+"|"+cc;d.jm[kk]={...(d.jm[kk]||{}),[k]:v}});
 const setTx=(id,patch,p)=>{
  if(p)warnStock(p,patch[p]-((D.tx[sesi+"|"+id]||{})[p]||0));
  upd(n=>{const cu=n.customers.find(z0=>z0.id===id),t=dayOf(n,date).tx,k=sesi+"|"+id,x={st:"",m:"",...t[k],...patch};
   if(patch.st)P.forEach(w=>x[w]=0);else if(P.some(w=>patch[w]>0))x.st="";
   if(sum(x)===0)x.pb=false;
   else if(cu&&cu.pbDate){if(date===cu.pbDate){x.pb=true;x.pbType=cu.pbType||"baru"}else if(date>=addDays(cu.pbDate,7))x.pb=false}
   t[k]=x})};
 const pdmRealCheck=(fd,fs,td,ts,vals)=>{
  const cand={fromDate:fd,fromSesi:fs,toDate:td,toSesi:ts,from:sk(fd,fs),to:sk(td,ts),inc:true};
  const cs=cycSales(S,cand,false),realV=Object.fromEntries(P.map(p=>[p,(cs.reg[p]||0)+(cs.ib[p]||0)])),realTot=sum(realV),pdmTot=sum(vals),shortP=P.filter(p=>(+vals[p]||0)<realV[p]);
  return{realV,realTot,pdmTot,shortP,tooSmall:pdmTot<realTot||shortP.length>0};
 };
 const addPdm=()=>{if(!np.fromDate||!np.toDate)return say("Pilih hari mulai & sampai PDM",false);if(sk(np.toDate,np.toSesi)<sk(np.fromDate,np.fromSesi))return say("Hari selesai PDM tidak boleh sebelum hari mulai",false);if(sum(np)<=0)return say("Isi minimal satu produk",false);
  const pk=sk(np.fromDate,np.fromSesi);if(S.pdms[pk]||(np.fromSesi==="Sore"&&S.pdms[np.fromDate]))return say("PDM untuk hari mulai & sesi ini sudah ada",false);
  const chk=pdmRealCheck(np.fromDate,np.fromSesi,np.toDate,np.toSesi,np);
  if(chk.tooSmall)return say(`PDM tidak bisa disimpan: lebih kecil dari Real BK (${chk.shortP.map(p=>`${p} ${fmt(np[p]||0)} < ${fmt(chk.realV[p])}`).join(", ")})`,false);
  upd(n=>{const r=newPdm();r.fromDate=np.fromDate;r.fromSesi=np.fromSesi;r.toDate=np.toDate;r.toSesi=np.toSesi;P.forEach(p=>{r.pdm[p]=np[p];r.bb[p]=Math.max(0,(np[p]||0)-chk.realV[p])});n.pdms[pk]=r});
  setNp(p=>({...p,...z()}));say(`PDM disimpan (${slotLbl(np.fromDate,np.fromSesi)} → ${slotLbl(np.toDate,np.toSesi)})`)};
 const openForm=c=>{
  stopGeo();
  const isEdit=S.customers.some(x=>x.id===c.id),tx0=isEdit&&c.block===blk?(D.tx[sesi+"|"+c.id]||{}):{};
  setWilRes([]);setDesaOpen(false);setKecPick(false);setGeoBusy(false);setGeoStat("");
  setForm({desa:"",kecamatan:"",kota:"",...c,wasActive:!!c.active,gpsAcc:null,tx:{...z(),m:"",pb:!isEdit&&!c.isAwal,...tx0}})};
 const plgIn=(m,awal)=>openForm({id:"c"+Date.now(),name:"",cats:[m.cats[0]],block:m.block,street:m.street||"",desa:m.desa||"",kecamatan:m.kecamatan||"",kota:m.kota||"",rt:m.rt||"",rw:m.rw||"",no:m.no||"",lat:m.lat==null?null:m.lat,lng:m.lng==null?null:m.lng,active:true,grp:m.grp,klas:m.klas||"",member:true,isAwal:!!awal});
 const resolveStreet=async(lat,lng)=>{
  if(typeof navigator!=="undefined"&&!navigator.onLine)return{st:"",no:"",ds0:"",kc0:"",kt0:"",okGeo:false};
  let st="",no="",ds0="",kc0="",kt0="",okGeo=false;
  const pickRoad=a=>a&&(a.road||a.street||a.pedestrian||a.footway||a.residential||a.path||a.road_reference||a.trunk||a.primary||a.secondary||a.tertiary||a.unclassified||"");
  const fetchJ=(u,ms=5500)=>{const ac=typeof AbortController!=="undefined"?new AbortController():null,tm=ac?setTimeout(()=>ac.abort(),ms):null;return fetch(u,ac?{signal:ac.signal}:{}).then(r=>r.ok?r.json():null).finally(()=>{if(tm)clearTimeout(tm)})};
  try{
   const[rNom,rPho]=await Promise.allSettled([
    fetchJ(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1&accept-language=id`),
    fetchJ(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`)
   ]);
   if(rNom.status==="fulfilled"&&rNom.value&&rNom.value.address){
    const a=rNom.value.address;okGeo=true;
    st=pickRoad(a);no=a.house_number||"";
    ds0=cleanWil(a.village||a.suburb||a.neighbourhood||a.hamlet||a.quarter||"");
    kc0=cleanWil(a.city_district||a.district||a.subdistrict||a.municipality||"");
    kt0=cleanCity(a.city||a.town||a.regency||a.county||a.state_district||"")}
   if(rPho.status==="fulfilled"&&rPho.value&&Array.isArray(rPho.value.features)&&rPho.value.features[0]){
    const fp=rPho.value.features[0].properties||{};okGeo=true;
    if(!st)st=fp.street||(fp.osm_key==="highway"?fp.name:"")||"";
    if(!no&&fp.housenumber)no=fp.housenumber;
    if(!ds0)ds0=cleanWil(fp.locality||fp.district||"");
    if(!kc0)kc0=cleanWil(fp.county||fp.district||"");
    if(!kt0)kt0=cleanCity(fp.city||fp.state||"")}
   if(!st){
    const[rNom15,rOvp]=await Promise.allSettled([
     fetchJ(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=15&addressdetails=1&accept-language=id`),
     fetchJ("https://overpass-api.de/api/interpreter?data="+encodeURIComponent(`[out:json][timeout:5];way(around:450,${lat},${lng})["highway"]["name"];out center tags 12;`),6500)
    ]);
    if(rOvp.status==="fulfilled"&&rOvp.value&&Array.isArray(rOvp.value.elements)&&rOvp.value.elements.length){
     const rank={trunk:0,primary:1,secondary:2,tertiary:3,residential:4,unclassified:5};
     const sorted=[...rOvp.value.elements].filter(e=>e.tags&&e.tags.name&&e.center).sort((u,v)=>{
      const du=dist({lat,lng},{lat:u.center.lat,lng:u.center.lon}),dv=dist({lat,lng},{lat:v.center.lat,lng:v.center.lon});
      return Math.abs(du-dv)<45?(rank[u.tags.highway]??6)-(rank[v.tags.highway]??6):du-dv});
     if(sorted[0]){st=sorted[0].tags.name;okGeo=true}}
    if(!st&&rNom15.status==="fulfilled"&&rNom15.value&&rNom15.value.address){
     const a15=rNom15.value.address;okGeo=true;
     st=pickRoad(a15)||cleanWil(a15.neighbourhood||a15.hamlet||a15.quarter||a15.suburb||"")}}
  }catch(e){}
  return{st,no,ds0,kc0,kt0,okGeo}};
 const geoSet=fn=>{if(geoRef.current.tgt==="foto")setFoto(p=>{if(!p)return p;const n=fn({lat:p.lat==null?null:p.lat,lng:p.lng==null?null:p.lng,gpsAcc:p.gpsAcc,gpsAt:p.gpsAt,street:p.newStreet||"",no:p.newNo||"",desa:p.newDesa||"",kecamatan:p.newKec||"",kota:p.newKota||""});return{...p,lat:n.lat,lng:n.lng,gpsAcc:n.gpsAcc,gpsAt:n.gpsAt,newStreet:n.street,newNo:n.no,newDesa:n.desa,newKec:n.kecamatan,newKota:n.kota}});else setForm(f=>!f?f:fn(f))};
 const finishGeo=async fix=>{
  stopGeo();
  const seq=geoRef.current.seq;
  if(!fix){setGeoBusy(false);setGeoStat("");return}
  const acc=Math.round(fix.acc),now=Date.now();
  setGeoStat("Mencari nama jalan & wilayah...");
  const{st,no,ds0,kc0,kt0,okGeo}=await resolveStreet(fix.lat,fix.lng);
  if(seq!==geoRef.current.seq)return;
  geoSet(f=>({...f,lat:fix.lat,lng:fix.lng,gpsAcc:acc,gpsAt:now,
   street:st||f.street||"",
   no:(!f.no&&no)?no:f.no,
   desa:ds0||f.desa||"",
   kecamatan:kc0||f.kecamatan||"",
   kota:kt0||f.kota||""}));
  setGeoBusy(false);setGeoStat("");
  say(st?`Titik GPS (±${acc} m) & jalan "${st}" terisi otomatis`:okGeo?`Titik GPS tersimpan (±${acc} m). Nama jalan belum tersedia, silakan ketik manual`:`Titik GPS tersimpan (±${acc} m). Gagal cari jalan otomatis, isi alamat manual`)};
 const grabLocForForm=t=>{if(!navigator.geolocation)return say("GPS tidak tersedia di browser ini",false);
  stopGeo();const g=geoRef.current;g.tgt=t==="foto"?"foto":"form";g.best=null;g.n=0;g.t0=Date.now();setGeoBusy(true);setGeoStat("Mencari sinyal GPS presisi tinggi...");
  g.w=navigator.geolocation.watchPosition(p=>{
   const acc=p.coords.accuracy,fix={lat:p.coords.latitude,lng:p.coords.longitude,acc},b=g.best;
   g.n=(g.n||0)+1;
   if(!b||acc<=b.acc){g.best=fix;
    geoSet(f=>({...f,lat:fix.lat,lng:fix.lng,gpsAcc:Math.round(acc),gpsAt:Date.now()}))}
   const bestAcc=Math.round((g.best||fix).acc),elap=Date.now()-(g.t0||Date.now());
   setGeoStat(`Akurasi saat ini ±${bestAcc} m`+(bestAcc<=5?" · Titik sangat akurat!":" · mengkalibrasi agar lebih presisi..."));
   if(acc<=5||(g.best&&g.best.acc<=10&&g.n>=2&&elap>=4500))finishGeo(g.best)},
  e=>{if(g.best)finishGeo(g.best);else{stopGeo();setGeoBusy(false);setGeoStat("");say("Gagal ambil lokasi GPS: "+e.message,false)}},
  {enableHighAccuracy:true,maximumAge:0,timeout:20000});
  g.t=setTimeout(()=>{if(g.best)finishGeo(g.best);else{stopGeo();setGeoBusy(false);setGeoStat("");say("Sinyal GPS belum didapat, coba pindah ke area terbuka",false)}},15000)};
 const saveForm=()=>{if(form.pickInst&&!form.member)return say("Pilih instansi dulu, atau pilih instansi baru",false);if(!form.name.trim())return say("Nama pelanggan wajib diisi",false);if(!form.cats.length)return say("Pilih minimal satu potensi",false);{const gc=GRPC[form.cats[0]],iN=gc&&(form.inst||(!S.customers.some(x=>x.id===form.id)&&!form.member));{const kk=KLS[form.cats[0]];if(kk&&!form.member&&!form.klas&&(form.inst||!S.customers.some(x=>x.id===form.id)))return say("Pilih klasifikasi "+KLN[form.cats[0]]+" dulu",false)}if(gc&&!iN&&form.active!==false&&!(form.grp||"").trim())return say("Isi nama "+gc.n+" dulu (plg masuk ke dalam "+gc.n+")",false)}
  const{tx,gpsAcc,wasActive,isAwal,fromMenu,member,pickInst,pq,extra:xb,...raw}=form,isEdit=S.customers.some(x=>x.id===raw.id),instNew=!!GRPC[raw.cats[0]]&&!!(raw.inst||(!isEdit&&!member)),noTx=!!(isAwal||fromMenu||instNew),totBot=noTx?0:sum(tx||{});
  const offDate=raw.active?null:(isEdit&&wasActive?date:(raw.offDate||null));
  const txSe=raw.block.split(" ")[1]||sesi;
  let txDt=date;
  if(raw.block!==blk){const cd=cycDays(),hit=cd.slots.find(x=>x.h+" "+x.se===raw.block);
   if(hit)txDt=hit.d;else{const d=new Date(date+"T00:00:00");d.setDate(d.getDate()-(d.getDay()-HARI.indexOf(raw.block.split(" ")[0])+7)%7);txDt=iso(d)}}
  const isPb=!noTx&&totBot>0&&(!!tx.pb||!isEdit),pbDate=noTx?(isEdit?(raw.pbDate||null):null):(!isEdit?txDt:isPb?txDt:(raw.pbDate||null)),pbType=noTx?(isEdit?(raw.pbType||null):null):(!isEdit?"baru":isPb?(tx.pbType||"baru"):(raw.pbType||null));
  const cust={...raw,offDate,pbDate,pbType,name:raw.name.trim().toUpperCase(),grp:(instNew?raw.name.trim():(raw.grp||"").trim()).toUpperCase(),street:(raw.street||"").trim().toUpperCase(),desa:cleanWil(raw.desa||""),kecamatan:cleanWil(raw.kecamatan||""),kota:cleanCity(raw.kota||""),rt:(raw.rt||"").trim(),rw:(raw.rw||"").trim(),no:(raw.no||"").trim(),...(instNew?{inst:true,jabatan:""}:{})};
  const hasTx=!noTx&&tx&&(totBot>0||String(tx.m||"").trim());
  if(!noTx&&tx&&totBot>0){const prev=(getD(S,txDt).tx[txSe+"|"+cust.id])||{};P.forEach(p=>{const add=(tx[p]||0)-(prev[p]||0);if(add>0)warnStock(p,add)})}
  upd(n=>{const i=n.customers.findIndex(x=>x.id===cust.id),old=i<0?null:n.customers[i];
   i<0?n.customers.push(cust):n.customers[i]=cust;
   if(!isEdit&&!member&&xb&&xb.length)xb.forEach((b,bi)=>{if(b===cust.block)return;n.customers.push({...JSON.parse(JSON.stringify(cust)),id:cust.id+"_"+(bi+1),block:b,pbDate:null,pbType:null})});
   if(instNew&&old&&old.inst)n.customers.forEach(x=>{if(!x.inst&&x.id!==cust.id&&x.grp===old.grp&&x.cats[0]===old.cats[0]){x.grp=cust.grp;["street","desa","kecamatan","kota","rt","rw","no","lat","lng","block","klas"].forEach(k=>{x[k]=cust[k]})}});
   if(!noTx&&(hasTx||dayOf(n,txDt).tx[txSe+"|"+cust.id])){const t=dayOf(n,txDt).tx,k=txSe+"|"+cust.id;
    t[k]={YO:+tx.YO||0,OM:+tx.OM||0,OS:+tx.OS||0,YT:+tx.YT||0,st:"",m:tx.m||"",pb:isPb,...(isPb?{pbType:pbType||"baru"}:{})}}});
  stopGeo();setForm(null);say(instNew?(isEdit?"Instansi disimpan":"Instansi disimpan · tap + Plg untuk tambah plg di dalamnya"):isAwal?((!cust.active&&offDate)?`Nonaktif dicatat · hilang dari BK mulai ${ds(addDays(offDate,7))}`:`Pelanggan awal area disimpan (${cust.block})`):isPb?"Pelanggan & transaksi PB disimpan":(!cust.active&&offDate)?`Nonaktif dicatat · hilang dari BK mulai ${ds(addDays(offDate,7))}`:hasTx?"Pelanggan & transaksi awal disimpan":"Pelanggan disimpan")};
 const sim=()=>{if(!run)return say("Tekan Mulai Kerja dulu",false);const se=sesiNow(),d0=getD(S,TD),c=S.customers.find(x=>x.lat!=null&&x.block.endsWith(se)&&!getDet(d0,x.id,se))||S.customers.find(x=>x.lat!=null&&!getDet(d0,x.id,se));
  if(!c)return say("Semua titik pelanggan sudah terdeteksi");setGps({s:"Simulasi (demo)",acc:5});onPos(c.lat,c.lng,5,true);say("Posisi simulasi: "+c.name)};

 const DashStat=()=>{const R=monStats(S,actYm),[y,m]=actYm.split("-").map(Number),pv=iso(new Date(y,m-2,1)).slice(0,7),cur=actYm===TD.slice(0,7),k=cur?+TD.slice(8):R.n,
   PM=monStats(S,pv),lyk2=(y-1)+"-"+String(m).padStart(2,"0"),LYB=monStats(S,lyk2),
   sOf=k0=>(S.bdset||{})[k0]||{},bdst=sOf(actYm),akm=R.tot,lastDayAct=(()=>{for(let i=R.days.length-1;i>=0;i--)if(R.days[i]>0)return i+1;return 0})(),dD=lastDayAct||dashDiv(actYm),avgD=dD?akm/dD:0,
   f1=x=>new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(x),
   bbp=akm>0?R.bb/akm*100:0,rbp=R.plg>0?R.rb/R.plg*100:0,bDays=R.days,mxRaw=Math.max(0,...bDays),
   mxIdx=mxRaw>0?bDays.indexOf(mxRaw):-1,mxD=mxIdx>=0?actYm+"-"+String(mxIdx+1).padStart(2,"0"):null,
   mxLbl=mxD?HARI[new Date(mxD+"T00:00:00").getDay()].slice(0,3)+" "+(mxIdx+1)+" "+BLS[m-1]+" · "+fmt(mxRaw)+" btl":"Belum ada",
   lastActIdx=(()=>{for(let i=bDays.length-1;i>=0;i--)if(bDays[i]>0)return i;return -1})(),
   end7=lastActIdx>=0?lastActIdx:(cur?Math.max(0,Math.min(R.n-1,k-1)):R.n-1),
   start7=Math.max(0,end7-6),
   chartIndices=chartSpan==="7"?Array.from({length:end7-start7+1},(_,j)=>start7+j):Array.from({length:R.n},(_,j)=>j),
   mxVis=Math.max(1,...chartIndices.map(i=>bDays[i]||0)),
   selD=chartDay&&chartDay.startsWith(actYm+"-")?chartDay:null,selIdx=selD?Math.max(0,Math.min(R.n-1,+selD.slice(8)-1)):null,
   rp=x=>"Rp "+fmt(Math.round(x)),KD=kompCalc(S.komp,akm,avgD),lt=KD.bruto,lb=labaCfg(S.komp),lbN=Object.fromEntries(P.map(p=>[p,Math.max(0,(R.vr[p]||0)-(R.tk[p]||0))])),lbt=P.reduce((a0,p)=>a0+lbN[p]*(+lb[p]||0),0),komp=KD.net,tgD=+bdst.tgt||0,avB=(X,k0)=>{const ld=(()=>{for(let i=X.days.length-1;i>=0;i--)if(X.days[i]>0)return i+1;return 0})();return X.tot>0&&X.act>=10&&ld?X.tot/ld:0},pAvg=avB(PM,pv)||(+bdst.lm||0),lyA=avB(LYB,lyk2)||(+bdst.ly||0),
   dE=cur?TD:actYm+"-"+String(R.n).padStart(2,"0"),plgN=S.customers.filter(c=>c.cats[0]==="Rumah"&&isCustActiveOn(c,dE)).length,
   bkDates=bkDatesOf(S,actYm),defEvD=bkDates.length?bkDates[bkDates.length-1]:null,
   actEvD=(evDaySel&&bkDates.includes(evDaySel))?evDaySel:defEvD,evDIdx=actEvD?bkDates.indexOf(actEvD):-1,
   weeks=rrkWeeks(actYm,R.n),lastWeekWithData=(()=>{for(let i=weeks.length-1;i>=0;i--){if(weeks[i].days.some(d0=>bkDates.includes(d0)))return i}return weeks.length-1})(),
   evWk=(typeof evWeekIdx==="string"&&evWeekIdx.startsWith(actYm+"|"))?+evWeekIdx.split("|")[1]:null,weekOfDay=d0=>weeks.findIndex(w=>w.days.includes(d0)),
   actWIdx=(evWk!=null&&evWk>=0&&evWk<weeks.length)?evWk:(actEvD&&weekOfDay(actEvD)>=0?weekOfDay(actEvD):Math.max(0,lastWeekWithData)),
   T=(l,v,s,c)=><div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2 min-w-0"><div className="text-[11px] font-medium text-slate-600 truncate">{l}</div><div className={"text-base font-bold tabular-nums leading-snug mt-0.5 truncate "+(c||"text-slate-900")}>{v}</div>{s&&<div className="text-[10.5px] text-slate-500 mt-0.5 leading-tight">{s}</div>}</div>,
   Bars=(rows)=>{const M=Math.max(1,...rows.map(r=>r[1]));return<div className="space-y-1.5">{rows.map(([l,v])=><div key={l}><div className="flex justify-between items-baseline text-xs mb-0.5"><span className="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span className="w-2.5 h-2.5 rounded-sm shrink-0" style={catSw(l)}/>{l}</span><span className="tabular-nums font-semibold text-slate-900">{fmt(v)} <span className="font-normal text-slate-600">({R.tot?Math.round(v/R.tot*100):0}%)</span></span></div><div className="h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:(v>0?Math.max(2,v/M*100):0)+"%",...catSw(l)}}/></div></div>)}</div>},
   sd=x=>(x>=0?"+":"")+f1(x)+" btl/hr";
  return<div className="space-y-3">
   <div className={cardCls+" space-y-3.5"}>
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
     <h2 className="text-sm font-bold text-slate-900">Ringkasan Bulan Ini</h2>
     <span className="text-xs font-bold text-red-700">{BLN[m-1]} {y}</span>
    </div>

    <div className="grid grid-cols-3 gap-2">
     {T("Total Terjual",fmt(akm)+" btl",dD+" hari berjalan")}
     {T("Rata-rata / Hari",f1(avgD)+" btl","tertinggi "+fmt(mxRaw))}
     {T("BB (Kembali)",fmt(R.bb)+" btl",f1(bbp)+"% terjual")}
    </div>

    <div className="grid grid-cols-3 gap-2">
     {T("vs Bln Lalu",pAvg>0?f1(avgD/pAvg*100)+"%":"–",pAvg>0?sd(avgD-pAvg):"blm ada data",pAvg>0?(avgD>=pAvg?"text-emerald-700":"text-red-700"):"text-slate-900")}
     {T("vs Target",tgD?f1(avgD/tgD*100)+"%":"–",tgD?sd(avgD-tgD):"atur di BD&Real",tgD?(avgD>=tgD?"text-emerald-700":"text-red-700"):"text-slate-900")}
     {T("vs Thn Lalu",lyA>0?f1(avgD/lyA*100)+"%":"–",lyA>0?sd(avgD-lyA):"blm ada data",lyA>0?(avgD>=lyA?"text-emerald-700":"text-red-700"):"text-slate-900")}
    </div>

    <div className="pt-2 border-t border-slate-200 space-y-1.5">
     <div className="flex flex-wrap items-baseline justify-between gap-1">
      <span className="text-xs font-bold text-slate-800">Kunjungan Rumah</span>
      <span className="text-xs text-slate-700 tabular-nums">Yang beli (RB vs PLG): <b className="text-emerald-700">{f1(rbp)}%</b> <span className="text-[11px] text-slate-500">({fmt(R.rb)}/{fmt(R.plg)})</span></span>
     </div>
     <div className="grid grid-cols-4 gap-1.5 text-center">
      {[["PLG",plgN,"rumah aktif"],["RK",R.rk,"dikunjungi"],["RA",R.ra,"ketemu org"],["RB",R.rb,"beli"]].map(([lb0,val,sub])=><div key={lb0} className="rounded-lg bg-slate-50 border border-slate-200 px-1.5 py-1.5 min-w-0">
       <div className="text-[10.5px] font-bold text-slate-600">{lb0}</div>
       <div className="text-base font-extrabold tabular-nums text-slate-900 leading-tight">{fmt(val)}</div>
       <div className="text-[9.5px] text-slate-500 truncate">{sub}</div>
      </div>)}
     </div>
    </div>

    <div className="pt-2 border-t border-slate-200 space-y-2">
     <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs font-bold text-slate-800">Perkiraan Pendapatan</span>
      <span className="text-[11px] text-slate-500 tabular-nums">Pengali ×{fmt(KD.pg)}</span>
     </div>
     <div className="grid grid-cols-2 gap-2">
      <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 min-w-0">
       <div className="text-[11px] font-semibold text-emerald-900">Kompensasi Bersih</div>
       <div className="text-base font-extrabold tabular-nums text-emerald-800 mt-0.5 truncate">{rp(komp)}</div>
       <div className="text-[10px] text-emerald-800/80 mt-0.5 truncate">Kotor {rp(lt)}</div>
      </div>
      <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-2 min-w-0">
       <div className="text-[11px] font-semibold text-sky-900">Laba Harian</div>
       <div className="text-base font-extrabold tabular-nums text-sky-800 mt-0.5 truncate">{rp(lbt)}</div>
       <div className="text-[10px] text-sky-800/80 mt-0.5 truncate">{fmt(sum(lbN))} btl non-toko</div>
      </div>
     </div>
     <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
      <span>Total Laba + Kompensasi Kotor</span>
      <b className="tabular-nums text-slate-900">{rp(lbt+lt)}</b>
     </div>
    </div>

    <div className="pt-2 border-t border-slate-200 space-y-2">
     <div className="flex items-center justify-between gap-2 flex-wrap">
      <div>
       <div className="text-xs font-bold text-slate-800">Grafik Penjualan Harian</div>
       <div className="text-[11px] text-slate-500">Tertinggi: {mxLbl}</div>
      </div>
      <div className="grid grid-cols-2 gap-0.5 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold shrink-0">
       <button type="button" onClick={()=>setChartSpan("7")} className={"px-2.5 py-1 rounded-md transition-colors "+(chartSpan==="7"?"bg-white text-red-700 shadow-sm":"text-slate-600")}>7 Hari</button>
       <button type="button" onClick={()=>setChartSpan("all")} className={"px-2.5 py-1 rounded-md transition-colors "+(chartSpan==="all"?"bg-white text-red-700 shadow-sm":"text-slate-600")}>1 Bulan</button>
      </div>
     </div>
     <div className={chartSpan==="all"?"overflow-x-auto pb-1":""}>
      <div style={chartSpan==="all"?{minWidth:Math.max(560,R.n*19)}:undefined}>
       <div className="grid items-stretch h-36 border-b-2 border-slate-400" style={{gridTemplateColumns:`repeat(${chartIndices.length},minmax(0,1fr))`}}>
        {chartIndices.map(i=>{const v=bDays[i]||0,dStr=actYm+"-"+String(i+1).padStart(2,"0"),isSel=selIdx===i,isTd=cur&&i+1===k,dc=R.dayCat[i]||{};
         return<button key={i} type="button" onClick={()=>setChartDay(isSel?null:dStr)} title={"Tgl "+(i+1)+": "+fmt(v)+" btl"} className={"h-full flex flex-col justify-end items-center focus:outline-none "+(chartSpan==="7"?"px-1.5":"px-[2px] ")+(isSel?"bg-slate-100/90":"")}>
          {v>0&&chartSpan==="7"&&<span className="text-[10px] font-bold tabular-nums text-slate-700 mb-0.5 leading-none shrink-0">{fmt(v)}</span>}
          <div className={"w-full flex items-end "+(chartSpan==="7"?"h-28":"h-32")}>
           {v>0&&<div className={"w-full flex flex-col-reverse rounded-t-sm overflow-hidden "+(isSel?"ring-2 ring-slate-800":isTd?"ring-1 ring-red-700":"")} style={{height:Math.max(5,v/mxVis*100)+"%"}}>
            {CAT_COLS.map(([cname])=>{const q=dc[cname]||0;if(!q)return null;return<div key={cname} style={{height:(q/v*100)+"%",...catSw(cname,true)}}/>})}
           </div>}
          </div>
         </button>})}
       </div>
       <div className="grid" style={{gridTemplateColumns:`repeat(${chartIndices.length},minmax(0,1fr))`}}>
        {chartIndices.map(i=>{const dStr=actYm+"-"+String(i+1).padStart(2,"0"),dow=new Date(dStr+"T00:00:00").getDay(),isSel=selIdx===i,isTd=cur&&i+1===k;
         return<button key={i} type="button" onClick={()=>setChartDay(isSel?null:dStr)} className="flex flex-col items-center focus:outline-none pb-0.5">
          <span className={"w-px h-1.5 "+(isTd?"bg-red-700":"bg-slate-400")}/>
          {chartSpan==="7"&&<span className={"text-[9.5px] leading-tight "+(dow===0?"text-red-600 font-semibold":"text-slate-500")}>{HARI[dow].slice(0,3)}</span>}
          <span className={"mt-0.5 text-[10px] leading-tight tabular-nums px-1 rounded "+(isSel?"bg-slate-900 text-white font-bold":isTd?"bg-red-700 text-white font-bold":dow===0?"text-red-600 font-semibold":"text-slate-700 font-medium")}>{i+1}</span>
         </button>})}
       </div>
      </div>
     </div>
     <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-600">
      {CAT_COLS.slice(0,7).map(([cname])=><span key={cname} className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm shrink-0" style={catSw(cname)}/>{cname}</span>)}
     </div>
     {selIdx!==null&&(()=>{const dSel=actYm+"-"+String(selIdx+1).padStart(2,"0"),det=dayBkDetail(S,dSel,actYm),
       rankCats=Object.entries(det.cats).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([cat,tot])=>({cat,tot,pct:det.tot?tot/det.tot*100:0})),
       mxC=Math.max(1,...rankCats.map(x=>x.tot));
      return<div className="rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-xs text-slate-800 space-y-2">
       <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-1.5">
        <div><div className="font-bold text-slate-900">Rincian {tgl(dSel)}</div>
         <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">Pagi: <b className="text-slate-900">{fmt(det.se.Pagi)}</b> · Sore: <b className="text-slate-900">{fmt(det.se.Sore)}</b></div></div>
        <div className="text-right shrink-0"><div className="text-sm font-extrabold tabular-nums text-slate-900">{fmt(det.tot)} btl</div>
         <button type="button" onClick={()=>setChartDay(null)} className="text-[10.5px] font-semibold text-slate-500 underline">Tutup</button></div>
       </div>
       {rankCats.length===0?<div className="text-[11px] text-slate-500 py-1">Belum ada penjualan pada tanggal ini.</div>
        :<div className="space-y-1.5">{rankCats.map(rc=><div key={rc.cat} className="space-y-0.5">
         <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900"><span className="w-2.5 h-2.5 rounded-sm shrink-0" style={catSw(rc.cat)}/>{rc.cat}</span>
          <span className="tabular-nums font-bold text-slate-900">{fmt(rc.tot)} btl <span className="font-normal text-slate-600">({f1(rc.pct)}%)</span></span>
         </div>
         <div className="h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:Math.max(3,rc.tot/mxC*100)+"%",...catSw(rc.cat)}}/></div>
        </div>)}</div>}
      </div>})()}
     {selIdx===null&&<div className="text-[11px] text-slate-500">Ketuk salah satu batang/tanggal untuk melihat jualan per potensi hari itu.</div>}
    </div>

    <div className="pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
     <div><div className="text-xs font-bold text-slate-800 mb-2">Penjualan per Potensi</div>{Bars(CATS.concat("IB").map(c=>[c,R.cat[c]||0]))}</div>
     <div><div className="text-xs font-bold text-slate-800 mb-2">Penjualan per Varian</div>{akm>0?(()=>{const VN={OM:"Mangga",OS:"Stroberi",YO:"Yakult",YT:"Light"},r=15.9155,cx=21,cy=21;let acc=0;const sl=P.map(p=>{const v=R.vr[p]||0,pc=v/akm*100,a0=acc;acc+=pc;return{p,v,pc,a0}}).filter(x=>x.v>0);return<div className="flex items-center gap-3.5"><svg viewBox="0 0 42 42" className="w-32 h-32 shrink-0" role="img" aria-label="Diagram bulat penjualan per varian">{sl.length===1?<circle cx={cx} cy={cy} r={r} fill="none" stroke={PC[sl[0].p]} strokeWidth="9"/>:sl.map(x=><circle key={x.p} cx={cx} cy={cy} r={r} fill="none" stroke={PC[x.p]} strokeWidth="9" strokeDasharray={x.pc+" "+(100-x.pc)} strokeDashoffset={25-x.a0} />)}{sl.filter(x=>x.pc>=6).map(x=>{const a=(x.a0+x.pc/2)/100*2*Math.PI-Math.PI/2;return<text key={"t"+x.p} x={cx+r*Math.cos(a)} y={cy+r*Math.sin(a)} textAnchor="middle" dominantBaseline="central" fontSize="3.4" fontWeight="700" fill="#fff">{Math.round(x.pc)}%</text>})}<text x={cx} y={cy-1} textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#0f172a">{fmt(akm)}</text><text x={cx} y={cy+3.6} textAnchor="middle" fontSize="2.6" fill="#475569">botol</text></svg><div className="flex-1 min-w-0 space-y-1.5">{P.map(p=>{const v=R.vr[p]||0;return<div key={p} className="flex items-center gap-1.5 text-xs"><span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{background:PC[p]}}/><span className="font-semibold text-slate-800">{p}</span><span className="text-slate-600 truncate">{VN[p]}</span><span className="ml-auto tabular-nums font-semibold text-slate-900 whitespace-nowrap">{fmt(v)} <span className="font-normal text-slate-600">({Math.round(v/akm*100)}%)</span></span></div>})}</div></div>})():<div className="text-xs text-slate-600">Belum ada penjualan di bulan ini.</div>}</div>
    </div>
   </div>

   <div className={cardCls+" space-y-3"}>
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
     <div><h2 className="text-sm font-bold text-slate-900">Evaluasi Harian</h2><div className="text-[11px] text-slate-600">{actEvD?tgl(actEvD):"Belum ada BK tersimpan bulan ini"}</div></div>
     {bkDates.length>0&&<div className="flex items-center gap-1 shrink-0">
      <button type="button" disabled={evDIdx<=0} onClick={()=>{setEvDaySel(bkDates[evDIdx-1]);setEvWeekIdx(null);setEvalCat("");setEvalCmp("auto");setEvMissCat("")}} className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 disabled:opacity-35">◀</button>
      <select value={actEvD} onChange={e=>{setEvDaySel(e.target.value);setEvWeekIdx(null);setEvalCat("");setEvalCmp("auto");setEvMissCat("")}} className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900">
       {[...bkDates].reverse().map(d0=><option key={d0} value={d0}>{ds(d0)}{d0===defEvD?" (Akhir)":""}</option>)}
      </select>
      <button type="button" disabled={evDIdx<0||evDIdx>=bkDates.length-1} onClick={()=>{setEvDaySel(bkDates[evDIdx+1]);setEvWeekIdx(null);setEvalCat("");setEvalCmp("auto");setEvMissCat("")}} className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 disabled:opacity-35">▶</button>
     </div>}
    </div>
    {!actEvD?<div className="text-xs text-slate-600">Simpan BK minimal 1 sesi untuk melihat rekap &amp; evaluasi harian.</div>:(()=>{
     const evD=dayEval(S,actYm,actEvD),dc=evD.cur,
      useDir="prev",
      cmp=evD[useDir],
      missRows=CATS.map(c=>{const g=dc.miss[c];if(!g)return null;const nTot=g.kosong.length+g.tolak.length+g.noVisit.length+g.zero.length;if(!nTot)return null;return{cat:c,g,nTot}}).filter(Boolean),
      rbPct=dc.plg?Math.round(dc.rb/dc.plg*100):0,
      prevCmp=evD.prev,
      mainCats=prevCmp.hasOther?(prevCmp.diff<0?prevCmp.catDiffs.filter(x=>x.diff<0).sort((a,b)=>a.diff-b.diff):prevCmp.catDiffs.filter(x=>x.diff>0).sort((a,b)=>b.diff-a.diff)).slice(0,3):[],
      kendShort=missRows.map(({cat:mc,g,nTot})=>{
       if(mc==="Rumah"){const p=[];if(g.kosong.length)p.push(`${g.kosong.length} rumah kosong`);if(g.tolak.length)p.push(`${g.tolak.length} ada orang, tidak beli`);if(g.noVisit.length)p.push(`${g.noVisit.length} belum didatangi`);return p.length?`Rumah ${p.join(", ")}`:null}
       return `${mc} ${nTot} tidak beli`;
      }).filter(Boolean),
      pickImp=arr=>{const sig=arr.filter(x=>Math.abs(x.diff)>=10);return (sig.length?sig:arr).slice(0,5)},
      availCats=[...new Set([...cmp.stops,...cmp.downs,...cmp.ups].filter(x=>Math.abs(x.diff)>=10).map(x=>x.cat))],
      activeCat=availCats.includes(evalCat)?evalCat:"",fCat=x=>!activeCat||x.cat===activeCat,
      stopsF=pickImp(cmp.stops.filter(fCat)),downsF=pickImp(cmp.downs.filter(fCat)),upsF=pickImp(cmp.ups.filter(fCat));
     return<div className="space-y-2.5 text-xs text-slate-800">
      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
       <div className="text-xs text-slate-700">Total hari ini: <b className="text-slate-900">{fmt(dc.tot)} botol</b> <span className="text-[11px] text-slate-500 tabular-nums">(Pagi {fmt(dc.se.Pagi)} · Sore {fmt(dc.se.Sore)})</span></div>
       {dc.pbN>0&&<span className="shrink-0 text-[11px] font-bold text-amber-800">Pelanggan baru: {dc.pbN} (+{dc.pbBot} botol)</span>}
      </div>
      <div className="space-y-1">
       <div className="flex items-center justify-between"><span className="text-[11px] font-bold text-slate-700">Kunjungan Rumah</span><span className={"text-[11px] font-bold tabular-nums "+(rbPct>=80?"text-emerald-700":rbPct>=60?"text-amber-700":"text-red-700")}>{rbPct}% rumah beli · {rbPct>=80?"Bagus":rbPct>=60?"Cukup":"Perlu ditingkatkan"}</span></div>
       <div className="grid grid-cols-4 gap-1.5 text-center">
        {[["Jadwal",dc.plg,"rumah (PLG)"],["Didatangi",dc.rk,"rumah (RK)"],["Ada orang",dc.ra,"rumah (RA)"],["Beli",dc.rb,"rumah (RB)"]].map(([lb0,val,sub])=><div key={lb0} className="rounded-lg bg-slate-50 border border-slate-200 px-1.5 py-1.5">
         <div className="text-[10.5px] font-bold text-slate-600">{lb0}</div>
         <div className="text-base font-extrabold tabular-nums text-slate-900 leading-tight">{fmt(val)}</div>
         <div className="text-[9.5px] text-slate-500">{sub}</div>
        </div>)}
       </div>
       <div className="text-[11px] text-slate-600 leading-snug">Dari {fmt(dc.plg)} rumah di jadwal, {fmt(dc.rk)} didatangi, {fmt(dc.ra)} ada orang, dan {fmt(dc.rb)} membeli.</div>
      </div>

      <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-2 space-y-1">
       <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-sky-900">Ringkasan Hari Ini</span>
        {prevCmp.hasOther&&<span className={"text-[11px] font-bold tabular-nums "+(prevCmp.diff>0?"text-emerald-700":prevCmp.diff<0?"text-red-700":"text-slate-700")}>{prevCmp.diff>0?"Naik":prevCmp.diff<0?"Turun":"Sama"} {fmt(Math.abs(prevCmp.diff))} botol dibanding {ds(prevCmp.targetD)}{prevCmp.beforeTot>0?` (${fmt(prevCmp.beforeTot)} botol)`:""}</span>}
       </div>
       {prevCmp.hasOther&&mainCats.length>0&&<div className="text-[11px] text-sky-950 leading-snug">• {prevCmp.diff<0?"Paling turun di":"Paling naik di"} {mainCats.map(c=>`${c.cat} (${c.diff>0?"+":""}${fmt(c.diff)} botol)`).join(", ")}.</div>}
       {!prevCmp.hasOther&&evD.rankCats.length>0&&<div className="text-[11px] text-sky-950 leading-snug">• Penjualan terbanyak dari {evD.rankCats[0].cat} ({Math.round(evD.rankCats[0].pct)}% · {fmt(evD.rankCats[0].tot)} botol).</div>}
       {kendShort.length>0&&<div className="text-[11px] text-sky-950 leading-snug">• Yang belum beli: {kendShort.join(" · ")}.</div>}
      </div>

      <button type="button" onClick={()=>setEvDayDet(v=>!v)} className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-between">
       <span>{evDayDet?"Tutup rincian":"Lihat siapa saja yang belum beli"}</span>
       <span>{evDayDet?"▲":"▼"}</span>
      </button>

      {evDayDet&&<div className="pt-1 border-t border-slate-200 space-y-2.5">
       {missRows.length>0&&<div className="space-y-1">
        <div className="flex items-center justify-between"><span className="text-[11px] font-bold text-slate-700">Yang belum beli, per jenis tempat</span><span className="text-[10px] text-slate-500">Ketuk untuk lihat nama</span></div>
        <div className="space-y-1">{missRows.map(({cat:mc,g,nTot})=>{const isOpen=evMissCat===mc,parts=[];
          if(g.kosong.length)parts.push(`${g.kosong.length} rumah kosong`);
          if(g.tolak.length)parts.push(`${g.tolak.length} ada orang, tidak beli`);
          if(g.noVisit.length)parts.push(`${g.noVisit.length} belum didatangi`);
          if(g.zero.length)parts.push(`${g.zero.length} tidak beli`);
          const allList=[...g.kosong.map(x=>({...x,tag:"Rumah kosong",cls:"bg-amber-100 text-amber-800"})),...g.tolak.map(x=>({...x,tag:"Ada orang, tidak beli",cls:"bg-rose-100 text-rose-800"})),...g.noVisit.map(x=>({...x,tag:"Belum didatangi",cls:"bg-slate-200 text-slate-800"})),...g.zero.map(x=>({...x,tag:"Tidak beli",cls:"bg-slate-100 text-slate-700"}))];
          return<div key={mc} className="rounded-lg border border-slate-200 bg-slate-50/70 overflow-hidden">
           <button type="button" onClick={()=>setEvMissCat(isOpen?"":mc)} className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 shrink-0"><span className="w-2.5 h-2.5 rounded-sm shrink-0" style={catSw(mc)}/>{mc} ({nTot})</span>
            <span className="text-[11px] text-slate-700 text-right">{parts.join(" · ")}</span>
           </button>
           {isOpen&&<div className="border-t border-slate-200 bg-white px-2.5 py-1 space-y-1 max-h-40 overflow-y-auto">
            {allList.map((it,ii)=><div key={it.id+"-"+ii} className="flex items-center justify-between gap-2 text-[11px] py-0.5 border-b border-slate-100 last:border-b-0">
             <span className="min-w-0 truncate"><b className="text-slate-900">{it.name}</b>{it.grp&&<span className="text-slate-500"> · {it.grp}</span>} <span className="text-[10px] text-slate-500">({it.se})</span></span>
             <span className={"shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded "+it.cls}>{it.tag}</span>
            </div>)}
           </div>}
          </div>})}</div>
       </div>}

       <div className="space-y-2">
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
         <span className="text-[11px] font-bold text-slate-700">Dibanding hari yang sama</span>
         <span className="px-2 py-0.5 rounded-md bg-white text-red-700 shadow-sm text-[10.5px] font-semibold">vs Minggu lalu ({ds(evD.prev.targetD)})</span>
        </div>
        {!cmp.hasOther?<div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">Belum ada BK tersimpan pada {tgl(cmp.targetD)}.</div>:<>
         <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
          <span>{ds(useDir==="next"?actEvD:cmp.targetD)} ({fmt(cmp.beforeTot)}) → {ds(useDir==="next"?cmp.targetD:actEvD)} ({fmt(cmp.afterTot)})</span>
          <b className={cmp.diff>0?"text-emerald-700":cmp.diff<0?"text-red-700":"text-slate-700"}>{cmp.diff>0?"+":""}{fmt(cmp.diff)} btl</b>
         </div>
         {cmp.catDiffs.filter(cd=>cd.diff!==0).length>0&&<div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] tabular-nums">{cmp.catDiffs.filter(cd=>cd.diff!==0).map(cd=><span key={cd.cat} className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm shrink-0" style={catSw(cd.cat)}/><span>{cd.cat}</span> <b className={cd.diff<0?"text-rose-700":"text-emerald-700"}>{cd.diff>0?"+":""}{cd.diff}</b></span>)}</div>}
         {availCats.length>1&&<div className="flex flex-wrap gap-1">
          <button type="button" onClick={()=>setEvalCat("")} className={"text-[10.5px] font-semibold px-2 py-0.5 rounded-md border "+(!activeCat?"bg-slate-800 text-white border-slate-800":"bg-white text-slate-700 border-slate-300")}>Semua</button>
          {availCats.map(c=><button key={c} type="button" onClick={()=>setEvalCat(activeCat===c?"":c)} className={"text-[10.5px] font-semibold px-2 py-0.5 rounded-md border "+(activeCat===c?"bg-slate-800 text-white border-slate-800":"bg-white text-slate-700 border-slate-300")}>{c}</button>)}
         </div>}
         <div className="space-y-1.5">
          {stopsF.length>0&&<div className="rounded-lg bg-rose-50/70 border border-rose-200 p-2 space-y-1">
           <div className="text-[11px] font-bold text-rose-900">Hari ini tidak beli ({stopsF.length} orang)</div>
           {stopsF.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-rose-200/70 pt-1">
            <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat}{x.st?" · "+x.st:""})</span></span>
            <span className="shrink-0 tabular-nums font-bold text-rose-700">{fmt(x.before)}→0 (−{fmt(x.before)})</span>
           </div>)}
          </div>}
          {downsF.length>0&&<div className="rounded-lg bg-amber-50/70 border border-amber-200 p-2 space-y-1">
           <div className="text-[11px] font-bold text-amber-900">Beli lebih sedikit ({downsF.length} orang)</div>
           {downsF.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-amber-200/70 pt-1">
            <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat})</span></span>
            <span className="shrink-0 tabular-nums font-bold text-amber-800">{fmt(x.before)}→{fmt(x.after)} ({fmt(x.diff)})</span>
           </div>)}
          </div>}
          {upsF.length>0&&<div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2 space-y-1">
           <div className="text-[11px] font-bold text-emerald-900">Beli lebih banyak / pelanggan baru ({upsF.length} orang)</div>
           {upsF.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-emerald-200/70 pt-1">
            <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat}{x.pb?" · PB":""})</span></span>
            <span className="shrink-0 tabular-nums font-bold text-emerald-700">{fmt(x.before)}→{fmt(x.after)} (+{fmt(x.diff)})</span>
           </div>)}
          </div>}
         </div>
        </>}
       </div>
      </div>}
     </div>})()}
   </div>

   <div className={cardCls+" space-y-3"}>
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
     <div><h2 className="text-sm font-bold text-slate-900">Evaluasi Mingguan (Senin–Minggu)</h2><div className="text-[11px] text-slate-600">{weeks[actWIdx]?`Minggu ${weeks[actWIdx].no}: ${ds(weeks[actWIdx].days[0])} – ${ds(weeks[actWIdx].days[weeks[actWIdx].days.length-1])} · vs hari yang sama`:""}</div></div>
     <span className="text-xs font-bold text-slate-700 shrink-0">Mgg {weeks[actWIdx]?weeks[actWIdx].no:1}</span>
    </div>
    <div className="flex flex-wrap gap-1.5">
     {weeks.map((wk,wi)=>{const hasW=wk.days.some(d0=>bkDates.includes(d0));return<button key={wk.no} type="button" onClick={()=>{setEvWeekIdx(actYm+"|"+wi);setEvWeekCat("")}} className={"px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border "+(wi===actWIdx?"bg-red-700 border-red-700 text-white":hasW?"bg-white border-slate-300 text-slate-800":"bg-slate-50 border-slate-200 text-slate-400")}>Mgg {wk.no} <span className="font-normal opacity-80">({wk.days[0].slice(8)}–{wk.days[wk.days.length-1].slice(8)})</span></button>})}
    </div>
    {(()=>{const we=weekEval(S,actYm,weeks,actWIdx);if(!we||!we.curFull.hasData)return<div className="text-xs text-slate-600">Belum ada data BK tersimpan pada minggu ini.</div>;
     const mxW=Math.max(1,...we.daily.map(x=>x.cur.tot),...we.daily.map(x=>x.prev.tot)),
      pickImp=arr=>{const sig=arr.filter(x=>Math.abs(x.diff)>=10);return (sig.length?sig:arr).slice(0,5)},
      availWC=[...new Set([...we.stops,...we.downs,...we.ups].filter(x=>Math.abs(x.diff)>=10).map(x=>x.cat))],
      actWC=availWC.includes(evWeekCat)?evWeekCat:"",fWC=x=>!actWC||x.cat===actWC,
      wStops=pickImp(we.stops.filter(fWC)),wDowns=pickImp(we.downs.filter(fWC)),wUps=pickImp(we.ups.filter(fWC)),
      rmCur=we.hasSameCmp?we.cur:we.curFull,
      rbPct=rmCur.plg?Math.round(rmCur.rb/rmCur.plg*100):0,prevRbPct=we.prev.plg?Math.round(we.prev.rb/we.prev.plg*100):0;
     return<div className="space-y-2.5 text-xs text-slate-800">
      <div className="grid grid-cols-2 gap-2">
       <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
        <div className="text-[11px] font-medium text-slate-600">Total Minggu Ini</div>
        <div className="text-lg font-extrabold tabular-nums text-slate-900 mt-0.5">{fmt(we.curFull.tot)} btl</div>
        <div className="text-[10.5px] text-slate-600">{we.curFull.actDays} hari · Pagi {fmt(we.curFull.se.Pagi)} · Sore {fmt(we.curFull.se.Sore)}</div>
       </div>
       <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
        <div className="text-[11px] font-medium text-slate-600">vs Hari Sama {we.hasSameCmp?`(${we.scopeLbl})`:""}</div>
        {we.hasSameCmp?<><div className={"text-lg font-extrabold tabular-nums mt-0.5 "+(we.diff>0?"text-emerald-700":we.diff<0?"text-red-700":"text-slate-900")}>{we.diff>0?"+":""}{fmt(we.diff)} btl</div>
         <div className="text-[10.5px] text-slate-600 tabular-nums">{we.pct!==null?(we.diff>=0?"+":"")+f1(we.pct)+"% · ":""}{fmt(we.prev.tot)} → {fmt(we.cur.tot)}</div></>
         :<div className="text-xs font-semibold text-slate-500 mt-1">Belum ada hari sama mgg lalu</div>}
       </div>
      </div>

      <div className="space-y-1.5">
       <div className="flex items-center justify-between text-[10.5px] text-slate-600">
        <span>Perbandingan per Hari</span>
        <span className="inline-flex items-center gap-2.5"><span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-600"/>Ini</span><span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-slate-400"/>Mgg Lalu</span></span>
       </div>
       <div className="grid gap-1 items-end" style={{gridTemplateColumns:`repeat(${we.daily.length},minmax(0,1fr))`}}>
        {we.daily.map(dy=>{const canTap=dy.cur.hasData;return<button key={dy.d} type="button" disabled={!canTap} onClick={()=>{if(canTap){setEvDaySel(dy.d);setEvWeekIdx(null)}}} title={canTap?`${dy.lbl} ${dy.tglNum}: ${fmt(dy.cur.tot)} btl`+(dy.matched?` (mgg lalu ${fmt(dy.prev.tot)})`:""):`${dy.lbl} ${dy.tglNum}: belum ada data`} className={"text-center space-y-0.5 focus:outline-none "+(!dy.cur.hasData?"opacity-45":"")}>
         <div className="text-[10px] font-bold tabular-nums text-slate-900">{dy.cur.tot>0?fmt(dy.cur.tot):"–"}</div>
         <div className="h-14 flex items-end justify-center gap-0.5 bg-slate-100 rounded-md p-0.5">
          {dy.cur.tot>0&&<div className="w-1/2 flex flex-col-reverse rounded-t-sm overflow-hidden" style={{height:Math.max(6,dy.cur.tot/mxW*100)+"%"}}>
           {CAT_COLS.map(([cname])=>{const q=dy.cur.cats[cname]||0;if(!q)return null;return<div key={cname} style={{height:(q/dy.cur.tot*100)+"%",...catSw(cname,true)}}/>})}
          </div>}
          {dy.prev.tot>0&&<div className="w-1/3 rounded-t-sm bg-slate-400/80" style={{height:Math.max(6,dy.prev.tot/mxW*100)+"%"}}/>}
         </div>
         <div className={"text-[10px] font-bold "+(dy.dw===0?"text-red-600":"text-slate-700")}>{dy.lbl} <span className="font-normal text-slate-500">{dy.tglNum}</span></div>
         <div className={"text-[9.5px] tabular-nums font-bold leading-none "+(dy.matched?(dy.diff>0?"text-emerald-700":dy.diff<0?"text-rose-700":"text-slate-500"):"text-slate-400")}>{dy.matched?(dy.diff>0?"+":"")+fmt(dy.diff):"\u00A0"}</div>
        </button>})}
       </div>
      </div>

      <div className="space-y-1">
       <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-bold text-slate-700">Rekap Rumah {we.hasSameCmp?`(${we.scopeLbl})`:"(Minggu Ini)"}</span><span className="text-[11px] text-slate-700 tabular-nums">RB vs PLG: {we.hasSameCmp&&we.prev.plg?<>{prevRbPct}% → <b className="text-emerald-700">{rbPct}%</b></>:<b className="text-emerald-700">{rbPct}%</b>}</span></div>
       <div className="grid grid-cols-4 gap-1.5 text-center">
        {[["PLG",rmCur.plg,we.prev.plg],["RK",rmCur.rk,we.prev.rk],["RA",rmCur.ra,we.prev.ra],["RB",rmCur.rb,we.prev.rb]].map(([lb0,v1,v0])=>{const dv=v1-v0;return<div key={lb0} className="rounded-lg bg-slate-50 border border-slate-200 px-1.5 py-1.5">
         <div className="text-[10.5px] font-bold text-slate-600">{lb0}</div>
         <div className="text-base font-extrabold tabular-nums text-slate-900 leading-tight">{fmt(v1)}</div>
         {we.hasSameCmp&&<div className={"text-[9.5px] tabular-nums font-semibold "+(dv>0?"text-emerald-700":dv<0?"text-rose-700":"text-slate-500")}>{dv>0?"+":""}{fmt(dv)}</div>}
        </div>})}
       </div>
      </div>

      {we.insights.length>0&&<div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-2 space-y-1">
       <div className="text-[11px] font-bold text-sky-900">Ringkasan Mingguan</div>
       {we.insights.slice(0,3).map((txt,idx)=><div key={idx} className="text-[11px] text-sky-950 leading-snug">• {txt}</div>)}
      </div>}

      {we.hasSameCmp&&<button type="button" onClick={()=>setEvWeekDet(v=>!v)} className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-between">
       <span>{evWeekDet?"Tutup Rincian Pelanggan":"Lihat Rincian Pelanggan (Hari Sama)"}</span>
       <span>{evWeekDet?"▲":"▼"}</span>
      </button>}

      {we.hasSameCmp&&evWeekDet&&<div className="pt-1 border-t border-slate-200 space-y-2.5">
       {we.catDiffs.filter(cd=>cd.diff!==0).length>0&&<div className="space-y-1">
        <div className="text-[11px] font-bold text-slate-700">Perubahan per Potensi ({we.scopeLbl})</div>
        <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] tabular-nums">{we.catDiffs.filter(cd=>cd.diff!==0).map(cd=><span key={cd.cat} className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm shrink-0" style={catSw(cd.cat)}/><span>{cd.cat}: {fmt(cd.before)}→{fmt(cd.after)}</span> <b className={cd.diff<0?"text-rose-700":"text-emerald-700"}>({cd.diff>0?"+":""}{fmt(cd.diff)})</b></span>)}</div>
       </div>}

       {(wStops.length>0||wDowns.length>0||wUps.length>0)&&<div className="space-y-1.5">
        <div className="text-[11px] font-bold text-slate-700">Pelanggan yang Berpengaruh</div>
        {availWC.length>1&&<div className="flex flex-wrap gap-1">
         <button type="button" onClick={()=>setEvWeekCat("")} className={"text-[10.5px] font-semibold px-2 py-0.5 rounded-md border "+(!actWC?"bg-slate-800 text-white border-slate-800":"bg-white text-slate-700 border-slate-300")}>Semua</button>
         {availWC.map(c=><button key={c} type="button" onClick={()=>setEvWeekCat(actWC===c?"":c)} className={"text-[10.5px] font-semibold px-2 py-0.5 rounded-md border "+(actWC===c?"bg-slate-800 text-white border-slate-800":"bg-white text-slate-700 border-slate-300")}>{c}</button>)}
        </div>}
        <div className="space-y-1.5">
         {wStops.length>0&&<div className="rounded-lg bg-rose-50/70 border border-rose-200 p-2 space-y-1">
          <div className="text-[11px] font-bold text-rose-900">Tidak beli (Top {wStops.length})</div>
          {wStops.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-rose-200/70 pt-1">
           <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat})</span></span>
           <span className="shrink-0 tabular-nums font-bold text-rose-700">{fmt(x.before)}→0 (−{fmt(x.before)})</span>
          </div>)}
         </div>}
         {wDowns.length>0&&<div className="rounded-lg bg-amber-50/70 border border-amber-200 p-2 space-y-1">
          <div className="text-[11px] font-bold text-amber-900">Beli lebih sedikit (Top {wDowns.length})</div>
          {wDowns.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-amber-200/70 pt-1">
           <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat})</span></span>
           <span className="shrink-0 tabular-nums font-bold text-amber-800">{fmt(x.before)}→{fmt(x.after)} ({fmt(x.diff)})</span>
          </div>)}
         </div>}
         {wUps.length>0&&<div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2 space-y-1">
          <div className="text-[11px] font-bold text-emerald-900">Naik / PB terbanyak (Top {wUps.length})</div>
          {wUps.map(x=><div key={x.key} className="flex items-center justify-between gap-2 text-[11px] border-t border-emerald-200/70 pt-1">
           <span className="min-w-0 truncate"><b className="text-slate-900">{x.name}</b> <span className="text-[10px] text-slate-600">({x.cat}{x.pb?" · PB":""})</span></span>
           <span className="shrink-0 tabular-nums font-bold text-emerald-700">{fmt(x.before)}→{fmt(x.after)} (+{fmt(x.diff)})</span>
          </div>)}
         </div>}
        </div>
       </div>}
      </div>}
     </div>})()}
   </div>
  </div>};

/* ---- Jadwal seragam (teks saja): isi manual per tanggal; nanti bisa diisi dari Joss lewat S.seragam.v ---- */
 /* ---- Biodata YL (paling atas Dashboard). Foto disimpan di S.bio.foto (+ S.bio.ts = waktu ubah, untuk sinkron ke Joss nanti).
    Saat terhubung ke Joss: foto default diambil dari Joss (kosong kalau di Joss kosong); perubahan dari BK dikirim balik. ---- */
 /* ---- Hubungkan ke Joss (opsional, bawaan mati). Detail aturan ada di jossSync.js ---- */
 const getJ=()=>jcRef.current||(jcRef.current=jc);
 const patchJ=p=>{jcRef.current={...getJ(),...p};try{localStorage.setItem(JKEY,JSON.stringify(jcRef.current))}catch(e){}setJcS(jcRef.current)};
 sRef.current=S;
 if(!jsync.current)jsync.current=createJossSync({getJ,patchJ,getS:()=>sRef.current,updS:upd,rekapRows:bkRekapRows});
 const jossSync=m=>jsync.current.sync(m);
 useEffect(()=>{if(!jc.on)return;const t=setTimeout(()=>jossSync(false),20000);return()=>clearTimeout(t)},[S,jc.on]);
 useEffect(()=>{const f=()=>{if(getJ().on)jossSync(false)};window.addEventListener("online",f);const t=setTimeout(f,3000);return()=>{window.removeEventListener("online",f);clearTimeout(t)}},[]);
 const JossCard=()=>{const c=jc,kc={...KPDEF,...(S.kp||{})},fld="w-full h-9 rounded-lg border border-slate-300 px-2 text-[13px] font-medium text-slate-900",
   st=!c.on?"Tidak terhubung. BK berjalan mandiri tanpa internet.":c.lastErr?"Gagal: "+c.lastErr:c.lastSync?"Tersinkron "+new Date(c.lastSync).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"Menunggu sinkron pertama…",
   needForce=c.on&&c.srvRev>0&&c.rev===0&&!!c.lastErr;
  const toggle=()=>{if(c.on){patchJ({on:false,lastErr:""});return}
   if(!jossUrl(c.url)){say("Alamat Joss harus diawali https://",false);return}
   if(!(c.yl||"").trim()||(c.token||"").length<8){say("Isi Kode YL dan token (minimal 8 karakter) dulu",false);return}
   patchJ({on:true,lastErr:""});setTimeout(()=>jossSync(true),200)};
  return<div className={cardCls+" space-y-2.5"}>
   <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-sm font-bold text-slate-900">Hubungkan ke Joss</h2><div className="text-[11px] text-slate-600 leading-snug">Opsional. Kalau mati, BK tetap berjalan mandiri tanpa internet seperti biasa.</div></div>
    <button type="button" role="switch" aria-checked={c.on} onClick={toggle} className={"shrink-0 w-12 h-7 rounded-full border transition-colors relative "+(c.on?"bg-emerald-600 border-emerald-600":"bg-slate-200 border-slate-300")}><span className={"absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all "+(c.on?"left-[22px]":"left-0.5")}/></button></div>
   <label className="block text-[11px] font-semibold text-slate-700">Alamat Joss<input value={c.url} onChange={e=>patchJ({url:e.target.value})} placeholder="https://alamat-joss-anda" inputMode="url" autoCapitalize="off" className={fld+" mt-0.5"}/></label>
   <div className="grid grid-cols-2 gap-2">
    <label className="block text-[11px] font-semibold text-slate-700">Kode YL<input value={c.yl} onChange={e=>patchJ({yl:e.target.value.trim()})} placeholder={kc.kode||"Y21000083"} autoCapitalize="off" className={fld+" mt-0.5"}/></label>
    <label className="block text-[11px] font-semibold text-slate-700">Token dari admin<input type="password" value={c.token} onChange={e=>patchJ({token:e.target.value.trim()})} placeholder="••••••••" autoCapitalize="off" className={fld+" mt-0.5"}/></label></div>
   <div className={"text-xs rounded-lg px-3 py-2 border "+(c.on&&c.lastErr?"bg-amber-50 border-amber-200 text-amber-900":"bg-slate-50 border-slate-200 text-slate-700")}>{st}{c.on&&(S.koreksiLog||[]).length>0&&<div className="mt-0.5 text-[11px] text-slate-600">Koreksi dari Joss yang sudah diterapkan: {(S.koreksiLog||[]).filter(x=>!x.skip).length}{(S.koreksiLog||[]).some(x=>x.skip)?" (dilewati: "+(S.koreksiLog||[]).filter(x=>x.skip).length+")":""}</div>}</div>
   <div className="flex flex-wrap gap-2">
    <button type="button" disabled={!c.on} onClick={()=>jossSync(true)} className="h-9 px-3 rounded-lg bg-slate-800 text-white text-xs font-semibold disabled:opacity-40 active:scale-95">Sinkron sekarang</button>
    {needForce&&<button type="button" onClick={()=>setAsk({t:"Data YL ini di Joss akan DITIMPA dengan data BK di HP ini. Lanjutkan hanya kalau data BK di HP ini yang benar.",okLabel:"Timpa",ok:()=>{patchJ({rev:c.srvRev,lastErr:""});setTimeout(()=>jossSync(true),100)}})} className="h-9 px-3 rounded-lg bg-red-700 text-white text-xs font-semibold active:scale-95">Timpa data di Joss</button>}
    <button type="button" onClick={()=>setAsk({t:"Putuskan koneksi dan hapus alamat, kode, serta token dari HP ini? Data BK tidak ikut terhapus.",okLabel:"Putuskan",ok:()=>{patchJ({...JDEF});say("Koneksi ke Joss dihapus")}})} className="h-9 px-3 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold active:scale-95">Reset koneksi</button></div>
  </div>};
 const saveFoto=d=>{try{if(d)localStorage.setItem(FOTO_KEY,d);else localStorage.removeItem(FOTO_KEY)}catch(e){say("Penyimpanan penuh, foto tidak tersimpan",false);return}setBioFoto(d);upd(n=>{n.bio={ts:Date.now()}})};
 const BioCard=()=>{const kc={...KPDEF,...(S.kp||{})},bo={foto:bioFoto},nm=(kc.nama||"").trim(),sub=[kc.kode,kc.area].filter(Boolean).join(" · "),ln=[kc.tku,kc.cabang].filter(Boolean);
  return<div className={cardCls+" !p-0 overflow-hidden flex items-stretch"}>
   <label className="relative shrink-0 w-[42%] max-w-[200px] min-h-[150px] bg-slate-100 cursor-pointer active:opacity-90" title="Ganti foto">
    {bo.foto?<img src={bo.foto} alt="Foto YL" className="absolute inset-0 w-full h-full object-cover"/>:<span className="absolute inset-0 flex items-center justify-center text-slate-400"><Icon n="user" s={52}/></span>}
    <span className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[10px] font-semibold text-center py-0.5">{bo.foto?"Ganti":"Tambah"}</span>
    <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;fotoSmall(f).then(d=>{saveFoto(d);say("Foto diperbarui")}).catch(()=>say("Foto tidak bisa dibaca",false))}}/>
   </label>
   <div className="min-w-0 flex-1 p-3.5 flex flex-col justify-center">
    <div className="font-bold text-[15px] leading-tight text-slate-900 break-words">{nm||"Nama belum diisi"}</div>
    {sub&&<div className="mt-0.5 text-xs font-semibold text-slate-700 break-words">{sub}</div>}
    {ln.map((t,i)=><div key={i} className="text-xs text-slate-600 break-words">{t}</div>)}
    {kc.hp&&<div className="text-xs text-slate-600 break-words">HP {kc.hp}</div>}
    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1"><button type="button" onClick={()=>setBioEdit(v=>!v)} className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2 py-0.5">{bioEdit?"Tutup":"Edit biodata"}</button>{bo.foto&&<button type="button" onClick={()=>saveFoto("")} className="text-[11px] font-semibold text-slate-600 underline">Hapus foto</button>}</div>
   </div></div>};
 const SeragamCard=()=>{const sg=(S.seragam&&S.seragam.items)||{},hari=sg[TD],fromJ=jc.on&&!!S.seragam&&S.seragam.src==="joss",open=srgD!==null&&!fromJ,days=Array.from({length:7},(_,i)=>addDays(TD,i));
  return<div className={cardCls}><div className="flex items-center justify-between gap-2"><div className="min-w-0 text-sm text-slate-700">Seragam hari ini: <b className={hari?"text-slate-900":"text-slate-500"}>{hari||"belum diatur"}</b></div>
   {fromJ?<span className="shrink-0 text-[11px] font-semibold text-emerald-700">dari Joss</span>:<button type="button" onClick={()=>setSrgD(open?null:Object.fromEntries(days.map(d=>[d,sg[d]||""])))} className="shrink-0 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">{open?"Tutup":"Atur"}</button>}</div>
   {open&&<div className="mt-2.5 space-y-1.5">{days.map(d=><label key={d} className="flex items-center gap-2 text-xs font-semibold text-slate-700"><span className="w-24 shrink-0">{HARI[new Date(d+"T00:00:00").getDay()].slice(0,3)} {ds(d)}</span><input value={srgD[d]||""} onChange={e=>{const v=e.target.value;setSrgD(x=>({...x,[d]:v}))}} placeholder="mis. Batik" className="flex-1 min-w-0 h-8 rounded-lg border border-slate-300 px-2 text-[13px] font-medium text-slate-900"/></label>)}
    <button type="button" onClick={()=>{const dr=srgD;upd(n=>{n.seragam=n.seragam||{v:0,items:{}};n.seragam.items=n.seragam.items||{};Object.entries(dr).forEach(([d,t])=>{const x=String(t||"").trim();if(x)n.seragam.items[d]=x;else delete n.seragam.items[d]});Object.keys(n.seragam.items).forEach(d=>{if(d<addDays(TD,-14))delete n.seragam.items[d]})});setSrgD(null);say("Jadwal seragam disimpan")}} className={btn+"w-full bg-emerald-700 hover:bg-emerald-800 text-white"}>Simpan</button></div>}</div>};
 const PKView=()=><div className="space-y-2">{PK_DATA.length===0?<div className={cardCls+" text-sm text-slate-700"}>Isi Product Knowledge belum ditanam. Isinya diisi di file <b>src/produkKnowledge.js</b>.</div>:PK_DATA.map((x,i)=><div key={i} className={cardCls+" !p-0 overflow-hidden"}><button type="button" onClick={()=>setPkOpen(pkOpen===i?-1:i)} className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left font-bold text-sm text-slate-900"><span>{x.judul}</span><span className="text-slate-500">{pkOpen===i?"−":"+"}</span></button>{pkOpen===i&&<ul className="px-4 pb-3 space-y-1.5 text-[13px] text-slate-800 list-disc pl-8">{(x.isi||[]).map((t,j)=><li key={j}>{t}</li>)}</ul>}</div>)}</div>;
 const Beranda=()=>{const curYm=actYm===TD.slice(0,7),D0=getD(S,TD),pill=run?["Sesi aktif sejak "+jam(D0.session.start),"bg-emerald-50 text-emerald-800 border-emerald-200"]:D0.session.end?["Selesai pukul "+jam(D0.session.end),"bg-slate-100 text-slate-800 border-slate-200"]:["Belum mulai","bg-amber-50 text-amber-900 border-amber-200"],
  needBackup=S.customers.length>0&&(!S.lastBackup||Date.now()-S.lastBackup>7*864e5),[ay,am]=actYm.split("-").map(Number),actLast=actYm+"-"+String(new Date(ay,am,0).getDate()).padStart(2,"0");
  return<div className="space-y-3">
   {BioCard()}
   {bioEdit&&PF("ident")}
   {storageWarn&&<div className="text-xs font-semibold bg-red-50 border border-red-300 text-red-900 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"><span>Penyimpanan browser penuh! Segera Backup data (.json) lalu hapus bulan lama jika perlu.</span><button type="button" onClick={()=>setPg("Eks")} className="shrink-0 bg-red-700 text-white px-2.5 py-1 rounded-lg">Backup</button></div>}
   {!storageWarn&&needBackup&&<div className="text-xs bg-sky-50 border border-sky-200 text-sky-900 rounded-xl px-3 py-2 flex items-center justify-between gap-2"><span>{S.lastBackup?"Backup terakhir lebih dari 7 hari lalu.":"Belum pernah backup data ke file .json."}</span><button type="button" onClick={()=>setPg("Eks")} className="shrink-0 font-bold text-sky-800 bg-white border border-sky-300 px-2.5 py-1 rounded-lg">Backup</button></div>}
   {!curYm&&<div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 flex items-center justify-between gap-2"><span>Bulan aktif masih <b>{BLN[am-1]} {ay}</b> (tgl update berhenti di tgl {actLast.slice(8)}). Klik <b>Pindah Bulan</b> di menu Pengaturan saat siap ganti bulan.</span><button type="button" onClick={()=>setPg("Eks")} className="shrink-0 font-bold text-amber-900 bg-white border border-amber-300 px-2.5 py-1 rounded-lg">Pengaturan</button></div>}
   <div className={cardCls}><div className="flex items-start justify-between gap-2"><div className="font-bold text-base text-slate-900">{curYm?tgl(TD):BLN[am-1]+" "+ay}</div><span className={"text-xs font-semibold rounded-md border px-2.5 py-1 whitespace-nowrap "+pill[1]}>{pill[0]}</span></div>
    <div className="grid grid-cols-2 gap-2.5 mt-3"><button disabled={run||!curYm} onClick={mulai} className={btn+"flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40"}><Icon n="play" s={16}/>Mulai Kerja</button>
     <button disabled={!run} onClick={selesai} className={btn+"flex items-center justify-center gap-2 bg-red-700 hover:bg-red-800 text-white disabled:opacity-40"}><Icon n="stop" s={16}/>Selesai Kerja</button></div>
    <div className="text-xs text-slate-600 mt-2.5 leading-relaxed">GPS: <b className="text-slate-800">{gps.s}</b>{gps.acc!=null&&" (±"+Math.round(gps.acc)+" m)"}. Sesi waktu: <b className="text-slate-800">{sesiNow()}</b> (Pagi s/d 14.30 · Sore &gt; 14.30). GPS bekerja langsung via satelit meski tanpa sinyal internet.</div>
    {!curYm&&<div className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">Pindah ke bulan berjalan ({BLN[+TD.slice(5,7)-1]} {TD.slice(0,4)}) di menu Pengaturan untuk memakai Mulai/Selesai Kerja hari ini.</div>}</div>
   {dirty&&<div className="text-xs font-medium bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2.5">Catatan BK siklus ini belum disimpan ({dirtyN} sesi berubah). Data tetap ada, tetapi belum masuk realisasi.</div>}
   {SeragamCard()}
   {DashStat()}
   </div>};

 const ibSum=src=>{const r=z();D.ib.filter(b=>b.sesi===sesi&&b.src===src).forEach(b=>P.forEach(p=>{r[p]+=b[p]||0}));return r},
  setIbN=(src,p,v)=>{const cur=ibSum(src)[p]||0;warnStock(p,v-cur);upd(n=>{const d=dayOf(n,date);let b=d.ib.find(x=>x.sesi===sesi&&x.src===src);if(!b){b={id:Date.now(),sesi,block:blk,src,...z()};d.ib.push(b)}b[p]=Math.max(0,(b[p]||0)+(v-cur))})},
  cycDays=()=>{const cyd=cy,mx=TD>date?TD:date,slots=cycSlots(cyd,mx);
   const pickD=(d,se)=>{const h=HARI[new Date(d+"T00:00:00").getDay()];setSlot(h+" "+se);setDate(d)};
   return{cyd,slots,pickD}},
  slotRow=CD=><div ref={el=>{if(el){const b=el.querySelector('[data-on="1"]');if(b)el.scrollLeft=Math.max(0,b.offsetLeft-el.clientWidth/2+b.offsetWidth/2)}}} className="flex items-stretch gap-1.5 overflow-x-auto nosb" style={{scrollbarWidth:"none"}}>
   {CD.slots.length===0?null:
    CD.slots.map(({d,se,h})=>{const on=d===date&&se===sesi,hasErr=jmIssues.some(x=>x.d===d&&x.se===se);return<button key={d+se} data-on={on?"1":"0"} onClick={()=>CD.pickD(d,se)} className={"relative shrink-0 min-w-[92px] rounded-lg px-2.5 py-1.5 text-center leading-tight border transition-colors active:scale-[0.98] "+(on?"bg-red-700 border-red-700 text-white shadow-sm":hasErr?"bg-red-50 border-red-400 text-red-900":"bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800")}><div className="text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1">{h} {se}{hasErr&&<span className={"inline-block w-1.5 h-1.5 rounded-full "+(on?"bg-amber-300":"bg-red-600")}/>}</div><div className={"text-[11px] tabular-nums mt-0.5 whitespace-nowrap "+(on?"text-red-100":hasErr?"text-red-700":"text-slate-500")}>{ds(d)}</div></button>})}</div>;
 const QuickSheet=()=>{const qsCats=CATS.filter(k=>S.customers.some(c=>!c.inst&&c.block===blk&&isCustActiveOn(c,date)&&c.cats.includes(k))),
   effCat=qsCats.length===0?"IB":qsCats.length===1?"":(cat==="IB"||qsCats.includes(cat)?cat:""),
   bq=effCat==="IB"?[]:S.customers.filter(c=>!c.inst&&c.block===blk&&isCustActiveOn(c,date)&&(!effCat||c.cats.includes(effCat))).sort(custSort),
   ibi=x=>({id:"ib:"+x,name:"IB "+x,cats:["IB"],ibsrc:x}),
   legIbs=(!effCat||effCat==="IB"?IBP:[]).filter(x=>sum(ibSum(x))>0).map(ibi),
   lst=[...bq,...(!effCat||effCat==="IB"?[...legIbs,...IBG.map(ibi)]:[])],c=lst.find(x=>x.id===qc)||lst[0],t=c?(c.ibsrc?ibSum(c.ibsrc):(D.tx[sesi+"|"+c.id]||{})):{},ci=c?lst.indexOf(c):-1,
   hb=Math.round((document.querySelector('[data-bk-top]')||document.querySelector("header")||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom),
   potItems=qsCats.length===0?[{v:"IB",l:"IB"}]:qsCats.length===1?[{v:"",l:qsCats[0]}]:[{v:"",l:"Semua"},...qsCats.map(o=>({v:o,l:o})),{v:"IB",l:"IB"}],
   setN=v=>{if(c)(c.ibsrc?setIbN(c.ibsrc,qp,v):setTx(c.id,{[qp]:v},qp))},go=i=>{if(lst.length){setQc(lst[(i+lst.length)%lst.length].id);setQp("OM")}},
   chip="rounded-lg text-sm font-semibold active:scale-95 transition-transform ";
  return<div className="fixed inset-x-0 bottom-0 z-40 flex justify-center bg-black/40" style={{top:hb}}><div className="bg-white text-slate-900 rounded-t-2xl shadow-xl border-t border-slate-200 w-full max-w-md flex flex-col h-full">
   <div className="shrink-0 px-3.5 py-2 flex justify-between items-center border-b border-slate-200"><b className="text-sm text-slate-900 truncate">Input Cepat · {blk} ({ds(date)})</b><button onClick={()=>setQs(false)} className="text-slate-700 font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs">Tutup</button></div>
   <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-2">
    <div className="flex gap-1.5 items-start">
     <div className="w-[80px] shrink-0"><div className="text-[11px] font-semibold text-slate-600 text-center mb-1">Potensi</div>
      <Wheel items={potItems} value={effCat} onChange={v=>setCat(v)} rows={7} h={32} cls="border border-slate-300"/></div>
     <div className="flex-1 min-w-0"><div className="flex justify-between items-center px-1 mb-1 text-[11px] font-semibold text-slate-600"><span>Pelanggan ({lst.length})</span><span>Transaksi</span></div>
      {lst.length?<Wheel align="left" items={lst.map(x=>{const svTx=(((D.sv||{})[sesi]||{}).data||{}).tx||{},tx=x.ibsrc?ibSum(x.ibsrc):(D.tx[sesi+"|"+x.id]||svTx[x.id]||{}),ps=P.filter(p=>(tx[p]||0)>0),pbt=x.ibsrc?null:pbInfo(x,date,tx),nm=x.ibsrc?x.name:(x.name+(x.jabatan?" · "+x.jabatan:"")+(effCat||qsCats.length<=1?"":" ("+x.cats[0]+")")),l=pbt?<span className="inline-flex items-center gap-1 max-w-full min-w-0"><span className="truncate">{nm}</span><span className="shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-amber-100 text-amber-800 leading-none">{pbt==="refresh"?"PB-R":"PB"}</span></span>:nm,r=ps.length?<span className="inline-flex items-center gap-1">{ps.map(p=><span key={p} className={"px-1 py-0.5 rounded border text-[11px] font-bold tabular-nums leading-none "+TXC[p]}>{p}:{tx[p]}</span>)}</span>:(tx.st||""),rc=ps.length?"":(tx.st?"inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-bold "+SC[tx.st]:"");return{v:x.id,l,r,rc}})} value={c.id} onChange={v=>{setQc(v);setQp("OM")}} rows={7} h={32} cls="border border-slate-300"/>:<div className="rounded-xl border border-slate-300 text-xs text-slate-600 p-3 flex items-center justify-center text-center" style={{height:224}}>Tidak ada pelanggan aktif di {blk}{effCat?" ("+effCat+")":""}.</div>}</div></div>
    {c&&<><div className="grid grid-cols-4 gap-1.5">{P.map(p=><button key={p} onClick={()=>setQp(p)} className={"rounded-lg py-1 border-2 transition-colors "+(qp===p?"bg-white shadow-sm":"border-slate-200 bg-slate-50")} style={qp===p?{borderColor:PC[p]}:{}}><div className="text-xs font-bold" style={{color:PC[p]}}>{p}</div><div className="text-base font-bold tabular-nums text-slate-900 leading-tight">{t[p]||0}</div></button>)}</div>
     <div className="grid grid-cols-5 gap-1.5">{Array.from({length:20},(_,i)=>(i+1)*5).map(n=><button key={n} onClick={()=>setN(n)} className={chip+"h-9 border tabular-nums "+((t[qp]||0)===n?"bg-red-700 border-red-700 text-white":"bg-slate-50 border-slate-200 text-slate-800")}>{n}</button>)}</div></>}</div>
   {c&&<div className="shrink-0 px-3 pt-2 border-t border-slate-200 bg-white space-y-1.5" style={{paddingBottom:"max(10px,env(safe-area-inset-bottom))"}}>
    <div className="flex items-center gap-1.5"><button onClick={()=>setN(0)} className={chip+"h-10 px-3.5 bg-slate-100 border border-slate-300 text-slate-800"}>0</button>
     <input type="number" inputMode="numeric" min="0" placeholder={"Ketik jumlah "+qp} value={t[qp]||""} onFocus={e=>e.target.select()} onChange={e=>setN(Math.max(0,parseInt(e.target.value)||0))} className="flex-1 min-w-0 h-10 text-center tabular-nums text-base font-bold border border-slate-300 rounded-lg bg-white text-slate-900"/>
     {c.ibsrc?null:["N","-","X"].map(x=>{const on=t.st===x;return<button key={x} onClick={()=>setTx(c.id,{st:t.st===x?"":x})} className={chip+"h-10 w-10 border "+(on?SC[x]+" border-transparent":"bg-slate-100 border-slate-300 text-slate-800")}>{x}</button>})}</div>
    <div className="grid grid-cols-4 gap-1.5"><button onClick={()=>go(ci-1)} className={chip+"h-10 bg-slate-100 border border-slate-300 text-slate-800"}>◀</button><button onClick={()=>go(ci+1)} className={chip+"h-10 col-span-3 bg-red-700 hover:bg-red-800 text-white text-sm"}>Berikut ▶ <span className="text-xs font-normal opacity-90">{ci+1}/{lst.length}</span></button></div></div>}</div></div>};

 const bkCats=CATS.filter(k=>S.customers.some(c=>c.block===blk&&(showOff||isCustActiveOn(c,date))&&c.cats.includes(k))),
   bkCurCat=bkCats.length===0?"IB":bkCats.length===1?"":(cat==="IB"||bkCats.includes(cat)?cat:"");
 const BKTop=()=>{const st=summary(RL),CD=cycDays(),tt=k=>st.reduce((a,x)=>a+x[k],0),sc="min-w-0 flex-1 h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-900 bg-white";
  return<div data-bk-top="1" className="bg-white border-b border-slate-200 px-2.5 py-2 space-y-2 shrink-0">
   {CD.slots.length>0?slotRow(CD):<div className="flex items-center gap-1.5">{["Pagi","Sore"].map(se=>{const h=HARI[new Date(date+"T00:00:00").getDay()],s2=h+" "+se,on=sesi===se;return<button key={se} type="button" onClick={()=>setSlot(s2)} className={"flex-1 rounded-lg px-2.5 py-1.5 text-center leading-tight border transition-colors active:scale-[0.98] "+(on?"bg-red-700 border-red-700 text-white shadow-sm":"bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800")}><div className="text-xs font-bold">{s2}</div><div className={"text-[11px] tabular-nums "+(on?"text-red-100":"text-slate-500")}>{ds(date)}</div></button>})}</div>}
   <div className="flex items-center gap-1.5">
    <select value={bkCurCat} onChange={e=>setCat(e.target.value)} className={sc}>
     {bkCats.length===0?<option value="IB">IB</option>
      :bkCats.length===1?<option value="">{bkCats[0]}</option>
      :<><option value="">Semua potensi</option>{bkCats.map(o=><option key={o}>{o}</option>)}<option value="IB">IB</option></>}
    </select>
    <button onClick={()=>setPbModal({tab:"menu",cat:bkCurCat||(bkCats.length===1?bkCats[0]:""),srcBlk:"",targetBlk:blk,cid:"",tx:{...z(),m:""},q:""})} className="h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-red-700 font-semibold text-xs px-2.5 flex items-center gap-1 whitespace-nowrap"><Icon n="plus" s={14}/>PB</button>
    <button onClick={()=>setQs(true)} className="h-9 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-2.5 flex items-center gap-1 whitespace-nowrap"><Icon n="list" s={14}/>Cepat</button></div>
   {allPdms.length>0&&<div className="flex items-center gap-2 px-0.5"><span className="text-[11px] font-medium text-slate-600 shrink-0">Periode</span>
    <select value={cy?cy.key:""} onChange={e=>{const c=allPdms.find(x=>x.key===e.target.value);if(c)jumpPdm(c)}} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800">
     {!cy&&<option value="">— Pilih periode —</option>}
     {[...allPdms].reverse().map(c=><option key={c.key} value={c.key}>{pdmLabel(c)}</option>)}
    </select></div>}
   {!cy&&<div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 leading-snug">Tanggal ini belum masuk periode. Tutup periode di menu BD&amp;Real agar penjualannya terhitung.</div>}
   <table className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-lg text-xs text-center overflow-hidden"><thead><tr className="text-slate-600 border-b border-slate-200 bg-slate-100"><th className="py-1"/>{P.map(p=><th key={p} className="py-1" style={{color:PC[p]}}>{p}</th>)}<th className="py-1">Total</th></tr></thead>
    <tbody>{stockMode?<><tr className="border-b border-slate-200"><td className="text-left pl-2 py-1 font-semibold text-slate-700">PDM</td>{P.map(p=><td key={p} className="font-semibold tabular-nums">{fmt(RC.pdm[p])}</td>)}<td className="font-bold tabular-nums">{fmt(tt("PDM"))}</td></tr>
     <tr><td className="text-left pl-2 py-1 font-semibold text-slate-700">Sisa</td>{st.map(x=><td key={x.Produk} className={"font-bold tabular-nums "+(x.Sisa<0?"text-red-700 bg-red-50":"text-emerald-700")}>{fmt(x.Sisa)}</td>)}<td className={"font-bold tabular-nums "+(tt("Sisa")<0?"text-red-700 bg-red-50":"text-slate-900")}>{fmt(tt("Sisa"))}</td></tr></>:<><tr className="border-b border-slate-200"><td className="text-left pl-2 py-1 font-semibold text-slate-700">Terjual</td>{st.map(x=><td key={x.Produk} className="font-semibold tabular-nums">{fmt(x.Total)}</td>)}<td className="font-bold tabular-nums">{fmt(tt("Total"))}</td></tr>
     <tr><td className="text-left pl-2 py-1 font-semibold text-slate-700">BB</td>{P.map(p=><td key={p} className="font-bold tabular-nums text-slate-900">{fmt(RC.bb[p])}</td>)}<td className="font-bold tabular-nums text-slate-900">{fmt(sum(RC.bb))}</td></tr></>}</tbody></table></div>};

const BKPick=()=><div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 w-full max-w-5xl mx-auto">
  <div className={cardCls+" !p-3 flex items-center justify-between gap-3"}>
   <div className="min-w-0"><div className="text-sm font-bold text-slate-900">Pilih Tgl PDM</div><div className="text-xs text-slate-600 mt-0.5">Pilih tgl PDM yang mau diinput BK-nya.</div></div>
  </div>
  {allPdms.length?[...allPdms].reverse().map(c=><button key={c.key} type="button" onClick={()=>jumpPdm(c)} className={cardCls+" !p-3 w-full text-left active:scale-[0.99] "+(cy&&cy.key===c.key?"!border-red-300 !bg-red-50":"")}><div className="text-sm font-bold text-slate-900">{pdmLabel(c)}</div><div className="text-[11px] text-slate-600 mt-0.5">{cycSlots(c).length} sesi · {fmt(sum(c.rec.pdm))} botol</div></button>)
   :<div className={cardCls+" !p-3 space-y-2"}><div className="text-xs text-slate-700">Belum ada PDM.</div><button type="button" onClick={()=>setPg("PDM")} className={btn+"w-full bg-red-700 hover:bg-red-800 text-white"}>Buka Input PDM</button></div>}</div>;
 const BK=()=>{const matchQ=c=>(c.name+" "+c.street+" "+(c.desa||"")+" "+(c.kecamatan||"")+" "+(c.kota||"")+" "+(c.grp||"")+" "+(c.jabatan||"")).toLowerCase().includes(q.toLowerCase()),
  list=bkCurCat==="IB"?[]:S.customers.filter(c=>c.block===blk&&(showOff||isCustActiveOn(c,date))&&(!bkCurCat||c.cats.includes(bkCurCat))&&matchQ(c)).sort(custSort),
  secs=[];
  list.forEach(c=>{const cc=c.cats[0];let s=secs[secs.length-1];if(!s||s.cc!==cc){s={cc,items:[]};secs.push(s)}s.items.push(c)});
  const G={display:"grid",gridTemplateColumns:(wide?"minmax(190px,1.4fr) repeat(4,minmax(50px,0.5fr)) repeat(3,minmax(34px,0.3fr)) minmax(90px,0.9fr) 34px":"144px repeat(4,50px) repeat(3,34px) 64px 34px"),gap:"4px",alignItems:"center",width:wide?"100%":"max-content",minWidth:"max-content"},
  hdrW=bkW>0?bkW:(wide?"100%":Math.max(280,vw-18)),
  secWrap={width:wide?"100%":"max-content",minWidth:"100%"},
  HW_CAT={position:"sticky",top:32,left:0,zIndex:18,width:hdrW},
  HW_INST={position:"sticky",left:0,zIndex:12,width:hdrW},
  ibRow=src=>{const v=ibSum(src),sub={Jalan:"Ketemu di jalan",Keramaian:"Keramaian",Pasar:"Pasar (lama)",Kantor:"Kantor (lama)",Ruko:"Ruko (lama)"}[src];return<div key={"ib"+src} style={G} className="border-b border-slate-200 bg-sky-50/40 py-1"><div style={{position:"sticky",left:0,zIndex:10}} className="bg-sky-50 border-r border-slate-200 leading-tight pl-2 pr-1.5 min-w-0"><div className="text-[13px] font-semibold truncate text-sky-800">IB {src}</div><div className="text-[11px] text-slate-600 truncate">{sub}</div></div>{P.map(p=><Num key={p} c="py-1 text-base h-9" v={v[p]} on={x=>setIbN(src,p,x)}/>)}{Array.from({length:5},(_,i)=><div key={i}/>)}</div>},
  legIbs=IBP.filter(k=>sum(ibSum(k))>0);
  return<div ref={bkBoxRef} className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex-1 min-h-0 overflow-auto">
   <div style={{position:"sticky",left:0,width:hdrW}} className="flex items-center gap-2.5 p-2 border-b border-slate-200 bg-white"><input placeholder="Cari nama pelanggan, jalan, atau desa..." value={q} onChange={e=>setQ(e.target.value)} className="flex-1 min-w-0 border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white text-slate-900 focus:outline-none focus:border-red-600"/>
    <label className="text-xs font-medium text-slate-700 whitespace-nowrap flex items-center gap-1"><input type="checkbox" checked={showOff} onChange={e=>setShowOff(e.target.checked)}/> nonaktif</label></div>
   <div style={{...G,position:"sticky",top:0,zIndex:25,height:32}} className="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-700 text-center">
    <div style={{position:"sticky",left:0,zIndex:35}} className="bg-slate-100 border-r border-slate-200 text-left pl-2 h-full flex items-center">Pelanggan</div>{P.map(p=><div key={p} style={{color:PC[p]}}>{p}</div>)}{["N","-","X"].map(s=><div key={s}>{s}</div>)}<div>Tanda</div><div/></div>
   {list.length===0&&bkCurCat!=="IB"&&<div style={{position:"sticky",left:0,width:hdrW}} className="text-sm text-slate-600 p-4">Tidak ada pelanggan di {blk} dengan filter ini.</div>}
   {secs.map(sec=>{const cc=sec.cc,noJam=cc==="Toko"||cc==="IB",J=(D.jm||{})[sesi+"|"+cc]||{},er=noJam?null:jmErr(sesi,J),tiBase="h-6 w-[82px] rounded px-1 text-[11px] font-semibold tabular-nums ",tiOk=tiBase+"border border-slate-300 bg-white text-slate-900",tiBad=tiBase+"border-2 border-red-600 bg-red-50 text-red-900 focus:outline-none",cntPlg=sec.items.filter(x=>!x.inst).length;
    return<div key={"sec-"+cc} style={secWrap}>
     <div style={HW_CAT} className={"px-2.5 py-1 text-xs font-bold flex flex-wrap items-center gap-x-2 gap-y-1 "+(er?"bg-red-50 text-red-900 border-y-2 border-red-500":(CC[cc]||"bg-slate-100 text-slate-900 border-y border-slate-200"))}><span className="whitespace-nowrap">{cc.toUpperCase()} · {cntPlg}</span>{!noJam&&<span className={"flex items-center gap-1 text-[11px] font-semibold "+(er?"text-red-800":"text-slate-700")}><span>Jam</span><input type="time" aria-label={"Jam mulai "+cc} value={J.a||""} onChange={e=>setJm(cc,"a",e.target.value)} className={er&&er.a?tiBad:tiOk}/><span>–</span><input type="time" aria-label={"Jam selesai "+cc} value={J.b||""} onChange={e=>setJm(cc,"b",e.target.value)} className={er&&er.b?tiBad:tiOk}/></span>}{er&&<span className="text-[11px] font-bold text-red-700 bg-white/90 border border-red-300 rounded px-1.5 py-0.5">⚠ {er.msg}</span>}</div>
     {sec.items.map((c,li)=>{const t=D.tx[sesi+"|"+c.id]||{},dt=getDet(D,c.id,sesi),sesEnded=D.session.end&&(sesi==="Pagi"?isPagiAt(D.session.start||D.session.end):!isPagiAt(D.session.end)),dl=dt?"Terdeteksi":sesEnded&&c.lat!=null?"Dilewati":null,act=isCustActiveOn(c,date),pendOff=!c.active&&act,pbt=pbInfo(c,date,t),pv=sec.items[li-1],ng=c.grp&&(!pv||pv.grp!==c.grp);
      return<React.Fragment key={c.id}>{ng&&<div style={HW_INST} className="px-2.5 py-1.5 text-xs font-semibold text-violet-900 bg-violet-50 border-b border-violet-200 flex items-center justify-between gap-2"><span className="min-w-0"><span className="block truncate">{c.grp}{c.klas&&<b className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-200 text-violet-900 align-middle">{c.klas}</b>}</span>{c.inst&&<span className="block truncate text-[11px] font-normal text-slate-600">{c.street} {c.rt}/{c.rw}{c.no?" No."+c.no:""}{c.desa?" · "+c.desa:""}</span>}</span><span className="flex gap-1.5 shrink-0">{c.inst&&<button type="button" onClick={()=>openForm(c)} title="Edit instansi" className="rounded-md bg-white border border-violet-300 text-violet-800 px-1.5 py-1 flex items-center active:scale-95"><Icon n="edit" s={14}/></button>}{GRPC[c.cats[0]]&&<button type="button" onClick={()=>plgIn(c)} className="rounded-md bg-violet-700 text-white text-[11px] font-bold px-2 py-1 active:scale-95">+ Plg</button>}</span></div>}{!c.inst&&<div style={G} className={"border-b border-slate-200 py-1 "+(act?"":"opacity-60")}>
       <div style={{position:"sticky",left:0,zIndex:10}} className="bg-white border-r border-slate-200 leading-tight pl-2 pr-1.5 min-w-0"><div onClick={()=>{setQc(c.id);setQp("OM");setQs(true)}} className="text-[13px] font-semibold text-slate-900 truncate cursor-pointer flex items-center gap-1"><span className="truncate">{c.name}</span>{pbt&&<span className="shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-amber-100 text-amber-800">{pbt==="refresh"?"PB-R":"PB"}</span>}{pendOff&&<span className="shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-slate-200 text-slate-700" title={"Pindah nonaktif "+ds(addDays(c.offDate,7))}>Off mgg dpn</span>}{dl&&<span className={"shrink-0 "+(dl==="Dilewati"?"text-amber-600":"text-emerald-600")} title={dl}>●</span>}</div>
        <div className="text-[11px] text-slate-600 truncate mt-0.5">{c.klas&&!c.grp?<b className="text-violet-800">{c.klas} · </b>:null}{c.jabatan?<b className="text-violet-800">{c.jabatan} · </b>:null}{c.street} {c.rt}/{c.rw} No.{c.no}{c.desa?" · "+c.desa:""}</div></div>
       {P.map(p=><Num key={p} c="py-1 text-base h-9" v={t[p]} on={v=>setTx(c.id,{[p]:v},p)}/>)}
       {["N","-","X"].map(s=>{const on=t.st===s;
        return<button key={s} onClick={()=>setTx(c.id,{st:t.st===s?"":s})} className={"h-9 rounded-lg text-sm font-bold border "+(on?SC[s]+" border-transparent":"bg-slate-50 border-slate-200 text-slate-700")}>{s}</button>})}
       <input value={t.m||""} placeholder="..." onChange={e=>setTx(c.id,{m:e.target.value})} className="w-full min-w-0 h-9 border border-slate-300 rounded-lg px-1.5 text-sm bg-white text-slate-900"/>
       <button onClick={()=>openForm(c)} title={c.lat==null?"Edit pelanggan & tandai GPS":"Edit pelanggan (titik GPS tersimpan)"} className={"h-9 rounded-lg flex items-center justify-center border "+(c.lat==null?"bg-slate-50 border-slate-200 text-slate-700":"bg-emerald-50 border-emerald-200 text-emerald-700")}><Icon n="edit" s={16}/></button></div>}</React.Fragment>})}
    </div>})}
   {((!bkCurCat||bkCurCat==="IB")&&!q)&&<div key="sec-ib-extra" style={secWrap}><div style={HW_CAT} className="px-2.5 py-1 text-xs font-bold text-sky-900 bg-sky-50 border-y border-sky-200">IB · Keramaian atau Ketemu di Jalan</div>{IBG.map(src=>ibRow(src))}{legIbs.map(src=>ibRow(src))}</div>}</div>};

 const SaveBar=()=>{const blocked=jmIssues.length>0||sisaNeg.length>0;return<div className={"rounded-xl border shadow-[0_1px_2px_rgba(15,23,42,0.04)] shrink-0 flex items-center justify-between gap-2 px-3 py-2 "+(blocked?"bg-red-50 border-red-300":"bg-white border-slate-200")}>
  <div className="text-xs leading-tight min-w-0">{jmIssues.length?<><b className="text-red-800">Tidak bisa disimpan · {jmIssues[0].cc} ({jmIssues[0].se})</b><div className="text-red-700">{jmIssues[0].msg}</div></>:sisaNeg.length?<><b className="text-red-800">Tidak bisa disimpan · Sisa botol minus</b><div className="text-red-700">{sisaNeg.map(x=>`${x.Produk} (${fmt(x.Sisa)})`).join(", ")} melebihi PDM</div></>:dirty?<><b className="text-amber-800">Belum disimpan{cySl.length>1?" · "+dirtyN+" sesi berubah":""}</b><div className="text-slate-600">Catatan tetap ada, belum jadi realisasi</div></>:svAt?<><b className="text-emerald-800">Tersimpan pukul {jam(svAt)}</b><div className="text-slate-600">Seluruh periode sudah jadi realisasi</div></>:<span className="text-slate-600">Belum ada transaksi</span>}</div>
  <div className="flex items-center gap-1.5 shrink-0">
   <button type="button" disabled={!hasSessData} onClick={askDelBk} title={cy?"Hapus data BK 1 periode ("+pdmLabel(cy)+")":"Hapus data BK "+slot+" ("+ds(date)+")"} className={btn+"bg-white hover:bg-red-50 text-red-700 border border-red-300 disabled:opacity-35 !py-2 !px-3 flex items-center gap-1 whitespace-nowrap"}><Icon n="trash" s={15}/>Hapus</button>
   <button disabled={!dirty||blocked} onClick={askSave} className={btn+"bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40 !py-2 flex items-center gap-1.5 whitespace-nowrap"}><Icon n="check" s={16}/>Simpan BK</button>
  </div></div>};

 const Pdm=()=>{const list=[...allPdms].reverse(),
   setFrom=(fd,fs)=>setNp(p=>{const k1=sk(fd,fs),k2=sk(p.toDate||fd,p.toSesi||"Pagi"),need=k2<k1;return{...p,fromDate:fd,fromSesi:fs,...(need?{toDate:fs==="Sore"?addDays(fd,1):fd,toSesi:fs==="Sore"?"Pagi":"Sore"}:{})}}),
   setEditFrom=(fd,fs)=>setEditPdm(p=>{if(!p)return p;const k1=sk(fd,fs),k2=sk(p.toDate||fd,p.toSesi||"Pagi"),need=k2<k1;return{...p,fromDate:fd,fromSesi:fs,...(need?{toDate:fs==="Sore"?addDays(fd,1):fd,toSesi:fs==="Sore"?"Pagi":"Sore"}:{})}}),
   npC={fromDate:np.fromDate,fromSesi:np.fromSesi,toDate:np.toDate,toSesi:np.toSesi,from:sk(np.fromDate,np.fromSesi),to:sk(np.toDate,np.toSesi),inc:true},
   npSlots=sk(np.toDate,np.toSesi)>=sk(np.fromDate,np.fromSesi)?cycSlots(npC):[],
   npChk=npSlots.length?pdmRealCheck(np.fromDate,np.fromSesi,np.toDate,np.toSesi,np):null,
   saveEditPdm=()=>{if(!editPdm)return;if(!editPdm.fromDate||!editPdm.toDate||sk(editPdm.toDate,editPdm.toSesi)<sk(editPdm.fromDate,editPdm.fromSesi))return say("Hari selesai PDM tidak boleh sebelum hari mulai",false);
    if(sum(editPdm)<=0)return say("Isi minimal satu produk",false);
    const nk=sk(editPdm.fromDate,editPdm.fromSesi);
    if(nk!==editPdm.key&&(S.pdms[nk]||(editPdm.fromSesi==="Sore"&&S.pdms[editPdm.fromDate]&&editPdm.key!==editPdm.fromDate)))return say("Sudah ada PDM di hari mulai & sesi ini",false);
    const chk=pdmRealCheck(editPdm.fromDate,editPdm.fromSesi,editPdm.toDate,editPdm.toSesi,editPdm);
    if(chk.tooSmall)return say(`PDM tidak bisa disimpan: lebih kecil dari Real BK (${chk.shortP.map(p=>`${p} ${fmt(editPdm[p]||0)} < ${fmt(chk.realV[p])}`).join(", ")})`,false);
    upd(n=>{const old=n.pdms[editPdm.key]||newPdm(),pdm={...old.pdm},bb={...old.bb};P.forEach(p=>{pdm[p]=+editPdm[p]||0;bb[p]=Math.max(0,pdm[p]-chk.realV[p])});const rec={...old,fromDate:editPdm.fromDate,fromSesi:editPdm.fromSesi,toDate:editPdm.toDate,toSesi:editPdm.toSesi,pdm,bb};delete n.pdms[editPdm.key];n.pdms[nk]=rec});
    setEditPdm(null);say("PDM diperbarui")};
  return<div className="space-y-3">
   <div className={cardCls+" space-y-3"}><div><h2 className="text-sm font-bold text-slate-900">Input PDM Baru</h2><p className="text-xs text-slate-600 mt-0.5">Pilih rentang hari &amp; sesi PDM (misal Kamis Sore → Jumat Pagi). Hari tersebut akan tampil otomatis di Input BK.</p></div>
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
     <div><div className="text-xs font-semibold text-slate-700 mb-1">Mulai PDM (Dari Hari &amp; Sesi)</div>
      <div className="flex gap-2"><input type="date" value={np.fromDate} onChange={e=>e.target.value&&setFrom(e.target.value,np.fromSesi)} className="flex-1 min-w-0 h-9 border border-slate-300 rounded-lg px-2.5 text-sm font-semibold bg-white text-slate-900"/>
       <div className="grid grid-cols-2 bg-white border border-slate-300 rounded-lg p-0.5 shrink-0">{["Pagi","Sore"].map(se=><button key={se} type="button" onClick={()=>setFrom(np.fromDate,se)} className={"px-2.5 py-1 rounded-md text-xs font-bold transition-colors "+(np.fromSesi===se?"bg-red-700 text-white":"text-slate-700 hover:bg-slate-100")}>{se}</button>)}</div></div></div>
     <div><div className="text-xs font-semibold text-slate-700 mb-1">Sampai PDM (Akhir Hari &amp; Sesi)</div>
      <div className="flex gap-2"><input type="date" value={np.toDate} min={np.fromDate} onChange={e=>e.target.value&&setNp({...np,toDate:e.target.value})} className="flex-1 min-w-0 h-9 border border-slate-300 rounded-lg px-2.5 text-sm font-semibold bg-white text-slate-900"/>
       <div className="grid grid-cols-2 bg-white border border-slate-300 rounded-lg p-0.5 shrink-0">{["Pagi","Sore"].map(se=><button key={se} type="button" onClick={()=>setNp({...np,toSesi:se})} className={"px-2.5 py-1 rounded-md text-xs font-bold transition-colors "+(np.toSesi===se?"bg-red-700 text-white":"text-slate-700 hover:bg-slate-100")}>{se}</button>)}</div></div></div>
     <div className={"rounded-lg px-2.5 py-2 text-xs border "+(npSlots.length?"bg-emerald-50 border-emerald-200 text-emerald-950":"bg-rose-50 border-rose-200 text-rose-900")}>
      {npSlots.length?<><div><b>Hari di Input BK ({npSlots.length} sesi):</b></div><div className="mt-0.5 text-[11px]">{npSlots.map(x=>x.h+" "+x.se+" "+ds(x.d)).join(" · ")}</div></>:"Hari selesai tidak boleh sebelum hari mulai."}
     </div>
     {npChk&&npChk.realTot>0&&<div className={"rounded-lg px-2.5 py-2 text-xs border "+(sum(np)>0&&npChk.tooSmall?"bg-rose-50 border-rose-300 text-rose-900":"bg-sky-50 border-sky-200 text-sky-950")}>
      <div><b>Real BK di rentang ini: {fmt(npChk.realTot)} btl</b> <span className="text-[11px]">({P.filter(p=>npChk.realV[p]>0).map(p=>`${p} ${fmt(npChk.realV[p])}`).join(" · ")})</span></div>
      {sum(np)>0&&npChk.tooSmall&&<div className="mt-0.5 text-[11px] font-semibold">PDM tidak bisa disimpan karena lebih kecil dari Real BK ({npChk.shortP.map(p=>`${p} min ${fmt(npChk.realV[p])}`).join(", ")}).</div>}
     </div>}
    </div>
    <div className="grid grid-cols-4 gap-2">{P.map(p=><label key={p} className="text-center text-xs font-bold" style={{color:PC[p]}}>{p}<Num v={np[p]} on={v=>setNp({...np,[p]:v})} c="mt-1 py-2 text-base"/></label>)}</div>
    <button onClick={addPdm} className={btn+"w-full bg-red-700 hover:bg-red-800 text-white"}>Simpan PDM</button></div>
   <div className={cardCls}><h2 className="text-sm font-bold text-slate-900">Riwayat PDM</h2>
    {list.length===0?<div className="text-sm text-slate-600 mt-2">Belum ada PDM.</div>:<div className="space-y-2.5 mt-2.5">{list.map(c=>{const sl=cycSlots(c),ed=editPdm&&editPdm.key===c.key,edChk=ed&&editPdm.fromDate&&editPdm.toDate&&sk(editPdm.toDate,editPdm.toSesi)>=sk(editPdm.fromDate,editPdm.fromSesi)?pdmRealCheck(editPdm.fromDate,editPdm.fromSesi,editPdm.toDate,editPdm.toSesi,editPdm):null;
     return<div key={c.key} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
       <div className="min-w-0"><div className="text-xs font-bold text-slate-900">{pdmLabel(c)}</div>
        <div className="text-[11px] text-slate-600 mt-0.5">{sl.length} sesi · Total <b>{fmt(sum(c.rec.pdm))}</b> botol</div></div>
       <div className="flex items-center gap-1.5 shrink-0">
        <button type="button" onClick={()=>jumpPdm(c)} className="text-[11px] font-bold px-2 py-1 rounded-lg bg-red-700 text-white">Input BK</button>
        <button type="button" onClick={()=>setEditPdm(ed?null:{key:c.key,fromDate:c.fromDate,fromSesi:c.fromSesi,toDate:c.toDate||c.fromDate,toSesi:c.toDate?c.toSesi:"Pagi",OM:c.rec.pdm.OM||0,OS:c.rec.pdm.OS||0,YO:c.rec.pdm.YO||0,YT:c.rec.pdm.YT||0})} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-800">{ed?"Batal":"Edit"}</button>
        <button type="button" onClick={()=>setAsk({t:`Hapus PDM ${pdmLabel(c)}?`,ok:()=>{upd(n=>{delete n.pdms[c.key]});say("PDM dihapus")}})} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-white border border-rose-200 text-rose-700">Hapus</button>
       </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 text-center text-xs bg-white rounded-lg border border-slate-200 py-1.5">{P.map(p=><div key={p}><span className="text-[10px] font-bold block" style={{color:PC[p]}}>{p}</span><b className="tabular-nums text-slate-900">{fmt(c.rec.pdm[p])}</b></div>)}</div>
      {ed&&<div className="rounded-lg bg-white border border-slate-300 p-2.5 space-y-2">
       <div className="flex items-center gap-1.5"><span className="text-[11px] font-semibold text-slate-600 w-12">Mulai</span><input type="date" value={editPdm.fromDate} onChange={e=>e.target.value&&setEditFrom(e.target.value,editPdm.fromSesi)} className="flex-1 min-w-0 h-8 border border-slate-300 rounded px-2 text-xs bg-white text-slate-900"/><select value={editPdm.fromSesi} onChange={e=>setEditFrom(editPdm.fromDate,e.target.value)} className="h-8 border border-slate-300 rounded px-1.5 text-xs font-semibold bg-white text-slate-900"><option>Pagi</option><option>Sore</option></select></div>
       <div className="flex items-center gap-1.5"><span className="text-[11px] font-semibold text-slate-600 w-12">Sampai</span><input type="date" value={editPdm.toDate} min={editPdm.fromDate} onChange={e=>e.target.value&&setEditPdm({...editPdm,toDate:e.target.value})} className="flex-1 min-w-0 h-8 border border-slate-300 rounded px-2 text-xs bg-white text-slate-900"/><select value={editPdm.toSesi} onChange={e=>setEditPdm({...editPdm,toSesi:e.target.value})} className="h-8 border border-slate-300 rounded px-1.5 text-xs font-semibold bg-white text-slate-900"><option>Pagi</option><option>Sore</option></select></div>
       <div className="pt-1 border-t border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700"><span>Transaksi PDM (botol)</span><span>Total: <b>{fmt(sum(editPdm))}</b> btl</span></div>
        <div className="grid grid-cols-4 gap-1.5">{P.map(p=><label key={p} className="text-center text-[11px] font-bold" style={{color:PC[p]}}>{p}<Num v={editPdm[p]} on={v=>setEditPdm({...editPdm,[p]:v})} c="mt-0.5 py-1.5 text-sm"/></label>)}</div>
       </div>
       {edChk&&edChk.realTot>0&&<div className={"rounded-lg px-2.5 py-1.5 text-[11px] border "+(edChk.tooSmall?"bg-rose-50 border-rose-300 text-rose-900":"bg-sky-50 border-sky-200 text-sky-950")}>
        <div><b>Real BK: {fmt(edChk.realTot)} btl</b> ({P.filter(p=>edChk.realV[p]>0).map(p=>`${p} ${fmt(edChk.realV[p])}`).join(" · ")})</div>
        {edChk.tooSmall&&<div className="font-semibold mt-0.5">Tidak bisa disimpan: kurang dari Real BK ({edChk.shortP.map(p=>`${p} min ${fmt(edChk.realV[p])}`).join(", ")}).</div>}
       </div>}
       <button type="button" onClick={saveEditPdm} className="w-full py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold">Simpan Perubahan</button>
      </div>}
     </div>})}</div>}</div></div>};

 const BD=()=>{const orig=bdt==="asli",B=bdBuild(S,actYm,orig),[by,bmn]=actYm.split("-").map(Number),pm=iso(new Date(by,bmn-2,1)).slice(0,7),lyk=(by-1)+"-"+String(bmn).padStart(2,"0"),
   st=(S.bdset||{})[actYm]||{},setBs=(k,v)=>upd(n=>{n.bdset=n.bdset||{};n.bdset[actYm]={...(n.bdset[actYm]||{}),[k]:v}}),setBd=(d,k,v)=>upd(n=>{n.bd=n.bd||{};n.bd[d]={...(n.bd[d]||{}),[k]:v}}),
   PM=bdBuild(S,pm,false),PY=bdBuild(S,lyk,false),akm=B.tv,dv=B.div,avg=dv?akm/dv:0,tg=+st.tgt||0,av=(X)=>X.div?X.tv/X.div:0,lm=(PM.cnt>=10?av(PM):0)||+st.lm||0,lyv=(PY.cnt>=10?av(PY):0)||+st.ly||0,sd1=x=>(x>0?"+":x<0?"−":"")+f1(Math.abs(x)),
   KD=kompCalc(S.komp,akm,avg),pg=KD.pg,komp=KD.net,
   f1=x=>new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(x),cl=x=>x==null?"text-slate-500":x>=0?"text-emerald-700":"text-red-700",
   vT=tg?avg/tg*100:null,vM=lm?avg/lm*100:null,vY=lyv?avg/lyv*100:null,gn=x=>x==null?"–":f1(x)+"%",pcf=x=>x==null?"":f1(x)+"%",
   T=(l,v,s,vc,sc,x)=><div className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 min-w-0"><div className="flex items-center justify-between gap-1 h-4 text-[10px] font-medium text-slate-600 leading-none"><span className="truncate">{l}</span>{x}</div>
    <div className="flex items-baseline justify-between gap-1 leading-tight"><b className={"text-[14px] tabular-nums truncate "+(vc||"text-slate-900")}>{v}</b>{s!=null&&<span className={"text-[10px] font-semibold tabular-nums shrink-0 "+(sc||"text-slate-500")}>{s}</span>}</div></div>,
   W=[70,44,44,44,44,54,40,40,40,40,50,52],tw=W.reduce((a,b)=>a+b,0),
   th="px-1 text-center font-bold border-b border-r border-slate-300 text-[11px] leading-tight text-slate-800",
   td="h-8 px-0.5 text-center tabular-nums border-b border-r border-slate-200 text-[13px] text-slate-900",
   cell=(r,bg,kind,p)=>{const val=kind==="b"?r.bb[p]:r.v[p];
    return r.real&&kind!=="b"?<td key={kind+p} className={td+" font-semibold "+bg}><span className={val?"":"text-slate-400"}>{fmt(val)}</span></td>:<td key={kind+p} className={td+" !px-0.5 "+bg}><BdIn v={val} on={x=>setBd(r.d,(kind==="b"?"b":"")+p,x)}/></td>},
   foot=["Total",...P.map(p=>fmt(B.T.v[p])),fmt(B.tv),...P.map(p=>fmt(B.T.bb[p])),fmt(B.tb),pcf(B.tv?B.tb/B.tv*100:null)];
  return<>
   <div className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-1.5 space-y-1.5 w-full max-w-5xl mx-auto">
    <div className="grid grid-cols-3 gap-1.5">
     {T("Akm",fmt(akm),"btl")}
     {T("Rata2 ÷",f1(avg),null,null,null,<span className="text-[10px] font-bold text-slate-600 tabular-nums shrink-0">{dv?"tgl 1–"+dv:"0 hr"}</span>)}
     {T("Kompensasi","Rp "+fmt(Math.round(komp)),null,"text-emerald-800 !text-[13px]",null,<span className="text-[10px] font-bold text-slate-700 tabular-nums">×{fmt(pg)}</span>)}</div>
    <div className="grid grid-cols-3 gap-1.5">
     {[["vs Tgt",vT==null?"–":f1(vT)+"%",tg?sd1(avg-tg):"",vT==null?"text-slate-500":vT>=100?"text-emerald-700":"text-red-700",tg?cl(avg-tg):""],
       ["vs Bln Lalu",gn(vM),lm?sd1(avg-lm):"",vM==null?"text-slate-500":vM>=100?"text-emerald-700":"text-red-700",lm?cl(avg-lm):""],["vs Th Lalu",gn(vY),lyv?sd1(avg-lyv):"",vY==null?"text-slate-500":vY>=100?"text-emerald-700":"text-red-700",lyv?cl(avg-lyv):""]].map(([l,v,sl,vc,sc])=><div key={l} className="rounded-lg bg-slate-50 border border-slate-200 px-1.5 py-1 min-w-0 text-center"><div className="text-[10px] font-medium text-slate-600 leading-none h-3.5 truncate">{l}</div><div className={"text-[13px] font-bold tabular-nums leading-tight truncate "+vc}>{v}</div><div className={"text-[10px] font-semibold tabular-nums leading-tight truncate "+sc}>{sl||"\u00A0"}</div></div>)}</div>
    <div className="flex items-center gap-1.5">
     <button type="button" onClick={()=>{setBdSet(false);setBdSum(v=>!v)}} title="Ringkasan per periode kunjungan" aria-label="Ringkasan per periode kunjungan" className={"h-8 shrink-0 rounded-lg border px-2.5 gap-1 inline-flex items-center text-xs font-bold whitespace-nowrap active:scale-95 "+(bdSum?"bg-red-700 border-red-700 text-white":"bg-red-50 border-red-200 text-red-700")}><Icon n="table" s={15}/>Periode</button>
     <div className="flex-1 min-w-0 grid grid-cols-2 gap-0.5 bg-slate-100 p-0.5 rounded-lg">{[["gab","Gabungan"],["asli","Asli BD"]].map(([k,l])=><button key={k} type="button" onClick={()=>setBdt(k)} className={"py-1.5 rounded-md text-[11px] font-semibold transition-colors "+(bdt===k?"bg-white text-red-700 shadow-sm":"text-slate-600 hover:text-slate-900")}>{l}</button>)}</div>
     <button type="button" onClick={()=>{setBdSum(false);setBdSet(v=>!v)}} title="Atur Target" aria-label="Atur Target" className={"h-8 px-2 gap-1 text-[11px] font-bold shrink-0 rounded-lg border flex items-center justify-center "+(bdSet?"bg-red-700 border-red-700 text-white":"bg-white border-slate-300 text-slate-700")}><Icon n="sliders" s={16}/>Target</button></div></div>
   <div className="relative flex-1 min-h-0 flex flex-col gap-1.5 w-full max-w-5xl mx-auto">
    {bdSet&&<div className="absolute inset-x-0 mx-auto w-full max-w-2xl top-0 z-[60] bg-white rounded-xl border border-slate-300 shadow-lg p-3 space-y-3 max-h-full overflow-y-auto">
     <div className="flex items-center justify-between"><b className="text-sm text-slate-900">Atur Target &amp; Pembanding</b><button type="button" onClick={()=>setBdSet(false)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Tutup</button></div>
     <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
      <div className="text-xs font-bold text-slate-800">Target &amp; pembanding (rata2 per hari)</div>
      <div className="grid grid-cols-3 gap-2"><label className="text-[11px] font-semibold text-slate-700">Target/hari<Num v={st.tgt} on={v=>setBs("tgt",v)} c="mt-1 py-1.5 text-sm"/></label><label className="text-[11px] font-semibold text-slate-700">Rata2 bln lalu<Num v={st.lm} on={v=>setBs("lm",v)} c="mt-1 py-1.5 text-sm"/></label><label className="text-[11px] font-semibold text-slate-700">Rata2 th lalu<Num v={st.ly} on={v=>setBs("ly",v)} c="mt-1 py-1.5 text-sm"/></label></div>
      <div className="text-[11px] text-slate-600">Rata2 bulan lalu dan tahun lalu hanya dipakai bila belum ada arsip bulan tersebut di aplikasi. Pengaturan kompensasi &amp; laba harian ada di menu Profil.</div></div></div>}
    {bdSum&&(()=>{const BR=orig?bdBuild(S,actYm,false):B,rr=BR.rows.filter(r=>r.real&&r.ck.length),all=pdmList(S),lbl=r=>{const cs=all.filter(c=>r.ck.includes(c.key));return cs.length?cs.map(pdmLabel).join(" + "):"Tgl "+r.n},
      selD=bdSumD==="all"||rr.some(r=>r.d===bdSumD)?bdSumD:(rr.length?rr[rr.length-1].d:""),
      pick=selD==="all"?rr:rr.filter(r=>r.d===selD),cyc=all.filter(c=>pick.some(r=>r.ck.includes(c.key))),ST=bdPeriodStat(S,cyc),
      CL=[["Rumah","Rumah"],["Pasar","Pasar"],["Sekolah","Sekolah"],["Kantor","Kantor"],["Ruko","Ruko"],["Toko","Toko"],["IB","IB"],["Lain","Lainnya"]].filter(([k])=>k!=="Lain"||sum(ST.cat.Lain)>0),
      tc="px-1 py-1 text-center tabular-nums border-b border-slate-200 text-[12px] text-slate-900";
     return<div className="absolute inset-x-0 mx-auto w-full max-w-2xl top-0 z-[60] bg-white rounded-xl border border-slate-300 shadow-lg p-3 space-y-2.5 max-h-full overflow-y-auto">
      <div className="flex items-center justify-between"><b className="text-sm text-slate-900">Ringkasan Periode Kunjungan</b><button type="button" onClick={()=>setBdSum(false)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Tutup</button></div>
      {rr.length===0?<div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-3">Belum ada periode yang sudah direalisasikan di bulan ini. Simpan BK satu siklus PDM dulu.</div>:<>
       <select value={selD} onChange={e=>setBdSumD(e.target.value)} className="w-full h-9 rounded-lg border border-slate-300 bg-white text-[13px] font-semibold text-slate-900 px-2">{rr.map(r=><option key={r.d} value={r.d}>{String(r.n).padStart(2,"0")} {r.hari.slice(0,3)} · {lbl(r)}</option>)}<option value="all">Semua periode bulan ini</option></select>
       <div className="grid grid-cols-4 gap-1.5">{[["PLG",ST.plg],["RK",ST.rk],["RA",ST.ra],["RB",ST.rb]].map(([l,v])=><div key={l} className="rounded-lg bg-slate-50 border border-slate-200 py-1.5 text-center"><div className="text-[10px] font-semibold text-slate-600 leading-none">{l}</div><b className="text-[16px] tabular-nums text-slate-900">{fmt(v)}</b></div>)}</div>
       <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full border-collapse"><thead><tr className="bg-slate-100"><th className="px-1.5 py-1 text-left text-[11px] font-bold text-slate-800">PJL</th>{P.map(p=><th key={p} className="px-1 py-1 text-[11px] font-bold" style={{color:PC[p]}}>{p}</th>)}<th className="px-1 py-1 text-[11px] font-bold text-slate-800">Total</th></tr></thead>
        <tbody>{CL.map(([k,l])=><tr key={k}><td className={tc+" !text-left pl-1.5 font-semibold"}>{l}</td>{P.map(p=><td key={p} className={tc}><span className={ST.cat[k][p]?"":"text-slate-300"}>{ST.cat[k][p]?fmt(ST.cat[k][p]):"–"}</span></td>)}<td className={tc+" font-bold"}>{fmt(sum(ST.cat[k]))}</td></tr>)}</tbody>
        <tfoot><tr className="bg-slate-200"><td className="px-1.5 py-1 text-left text-[12px] font-bold text-slate-900">Total</td>{P.map(p=><td key={p} className="px-1 py-1 text-center tabular-nums text-[12px] font-bold text-slate-900">{fmt(ST.tot[p])}</td>)}<td className="px-1 py-1 text-center tabular-nums text-[12px] font-bold text-slate-900">{fmt(sum(ST.tot))}</td></tr></tfoot></table></div>
       <div className="text-[11px] text-slate-600">Angka PJL dalam botol. PLG = jumlah pelanggan rumah yang terjadwal di periode ini; RK, RA, RB sama dengan hitungan Dashboard.</div></>}
     </div>})()}
    <div className="isolate relative z-0 bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex-1 min-h-0 overflow-auto w-full max-w-5xl mx-auto">
     <table className="border-separate border-spacing-0" style={{tableLayout:"fixed",width:wide?"100%":tw,minWidth:tw}}><colgroup>{W.map((w,i)=><col key={i} style={{width:w}}/>)}</colgroup>
      <thead>
       <tr><th rowSpan="2" style={{position:"sticky",left:0,top:0,zIndex:40}} className={th+" bg-slate-100 text-left pl-1.5"}>TGL</th>
        <th colSpan="5" style={{position:"sticky",top:0,zIndex:30,height:24}} className={th+" bg-sky-50 !text-sky-900"}>{orig?"BREAKDOWN":"BD & REAL"}</th>
        <th colSpan="5" style={{position:"sticky",top:0,zIndex:30,height:24}} className={th+" bg-rose-50 !text-rose-900"}>BB</th>
        <th rowSpan="2" style={{position:"sticky",top:0,zIndex:30}} className={th+" bg-slate-100"}>% BB</th></tr>
       <tr>{[0,1].map(g=><React.Fragment key={g}>{P.map(p=><th key={p} style={{position:"sticky",top:24,zIndex:30,height:24,color:PC[p]}} className={th+" "+(g?"bg-rose-50":"bg-sky-50")}>{p}</th>)}<th style={{position:"sticky",top:24,zIndex:30,height:24}} className={th+" "+(g?"bg-rose-50":"bg-sky-50")}>Tot</th></React.Fragment>)}</tr></thead>
      <tbody>{B.rows.map((r,ri)=>{const bg=r.real?"bg-emerald-50":r.today?"bg-red-50":ri%2?"bg-slate-50":"bg-white";
       return<tr key={r.d}>
        <td style={{position:"sticky",left:0,zIndex:20}} className={td+" !text-left pl-1.5 whitespace-nowrap "+bg}><b>{String(r.n).padStart(2,"0")}</b> <span className={"text-[10px] font-medium "+(r.hari==="Minggu"?"text-red-600":"text-slate-500")}>{r.hari.slice(0,3)}</span>{r.real&&<span className="ml-0.5 text-[8px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded px-0.5 align-middle">R</span>}</td>
        {P.map(p=>cell(r,bg,"v",p))}<td className={td+" font-bold "+bg}>{r.tv?fmt(r.tv):""}</td>
        {P.map(p=>cell(r,bg,"b",p))}<td className={td+" font-bold "+bg}>{r.tb?fmt(r.tb):""}</td>
        <td className={td+" text-[12px] "+bg}>{pcf(r.pc)}</td></tr>})}</tbody>
      <tfoot><tr>{foot.map((t,i)=><td key={i} style={{position:"sticky",bottom:0,zIndex:i===0?30:15,...(i===0?{left:0}:{})}} className="h-8 px-0.5 text-center font-bold tabular-nums text-[13px] bg-slate-200 text-slate-900 border-t-2 border-slate-300 border-r border-slate-300">{i===0?<span className="inline-flex items-center gap-1.5">Total<input type="checkbox" aria-label="Bagi dengan tanggal terakhir bulan ini" checked={!!(S.bdDivEom&&S.bdDivEom[actYm])} onChange={()=>upd(n=>{n.bdDivEom=n.bdDivEom||{};if(n.bdDivEom[actYm])delete n.bdDivEom[actYm];else n.bdDivEom[actYm]=true})} className="w-4 h-4 accent-red-700"/></span>:t}</td>)}</tr></tfoot></table></div></div></>};

 const DAYS=HARI.slice(1).concat(HARI[0]);
 const rbGoDay=(h,dir)=>{const cur=rbh.split(" ")[0];if(h===cur)return;const di=DAYS.indexOf(h),ci=DAYS.indexOf(cur);setRbFlip({dir:dir||(di>=ci?1:-1),k:Date.now()});setRbStick(null);setRbh(h+" Pagi")};
 const RBTop=()=>{const vYm=rbYm||actYm,nowYm=TD.slice(0,7),wn=retWindow(nowYm),lo=wn.min<actYm?wn.min:actYm,hi2=wn.max>actYm?wn.max:actYm,hasD=monthsWithData(S),gone=hasD.length>=RET_MAX?hasD[0]:null,exp=expiringNextMonth(S,nowYm),ymL=x=>BLN[+x.slice(5)-1]+" "+x.slice(0,4),sc="min-w-0 w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-[11.5px] font-semibold text-slate-900 bg-white";
  return<div className="bg-white border-b border-slate-200 px-2 py-1.5 space-y-1 shrink-0">
   <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-1">
    <div className="rounded-lg border border-red-200 bg-red-50 text-xs font-bold text-red-700 flex items-center whitespace-nowrap overflow-hidden"><button type="button" aria-label="Bulan sebelumnya" disabled={vYm<=lo} onClick={()=>setRbYm(shiftYm(vYm,-1))} className="px-2 py-1.5 text-sm font-extrabold disabled:opacity-25 active:bg-red-100">◀</button><span title={hasD.includes(vYm)?"":"Belum ada data BK"} className={"px-0.5 text-center "+(hasD.includes(vYm)?"":"opacity-50")}>{BLS[+vYm.slice(5)-1]} {vYm.slice(0,4)}</span><button type="button" aria-label="Bulan berikutnya" disabled={vYm>=hi2} onClick={()=>setRbYm(shiftYm(vYm,1))} className="px-2 py-1.5 text-sm font-extrabold disabled:opacity-25 active:bg-red-100">▶</button></div>
    <select aria-label="Potensi" value={rbc} onChange={e=>setRbc(e.target.value)} className={sc}><option value="">Semua potensi</option>{CATF.map(o=><option key={o}>{o}</option>)}</select>
    <select aria-label="Status pelanggan" value={rbAct} onChange={e=>setRbAct(e.target.value)} className={sc}><option value="aktif">Plg Aktif</option><option value="semua">Semua Plg</option><option value="nonaktif">Nonaktif</option></select>
    <button type="button" aria-label="Upload PDF / Excel" title="Upload PDF / Excel" onClick={openRealImp} className="rounded-lg bg-red-700 hover:bg-red-800 text-white px-2.5 flex items-center justify-center active:scale-95"><Icon n="upload" s={17}/></button></div>
   <div className="grid grid-cols-7 gap-1">
    {DAYS.map(h=>{const on=rbh.split(" ")[0]===h;
     return<button key={h} type="button" onClick={()=>rbGoDay(h)} title={h} className={"py-1.5 px-0.5 rounded-md border text-[11px] sm:text-xs font-bold text-center whitespace-nowrap transition-colors active:scale-95 "+(on?"bg-red-700 border-red-700 text-white shadow-sm":"bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100")}>{h.slice(0,3)}</button>})}
   </div>
   {(gone||exp.length>0)&&<div className="rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-1.5 text-[11px] leading-snug text-amber-950 flex items-center gap-2"><span className="flex-1">{gone?<><b>Penyimpanan BK penuh (maks. 5 bulan).</b> Bulan terlama ({ymL(gone)}) akan terhapus otomatis bila ada bulan baru.</>:<><b>{exp.map(ymL).join(", ")}</b> akan terhapus otomatis bulan depan (lebih dari 2 bulan).</>} Simpan dulu sebagian bulan sebagai PDF/Excel.</span><button type="button" onClick={()=>setPg("Eks")} className="shrink-0 rounded-md bg-amber-600 text-white font-bold px-2 py-1 active:scale-95">Ekspor</button></div>}</div>};

 const RB=()=>{const vYm=rbYm||actYm;const[y,m]=vYm.split("-").map(Number),hi=HARI.indexOf(rbh.split(" ")[0]),hrNm=rbh.split(" ")[0],SES=["Pagi","Sore"],wd=[];
  for(let i=1,n=new Date(y,m,0).getDate();i<=n;i++){const x=new Date(y,m-1,i);if(x.getDay()===hi)wd.push(iso(x))}
  const cols=wd,isEx=d=>!!(d&&rbx[d]),anyEx=cols.some(isEx),rbRef=vYm===TD.slice(0,7)?TD:vYm+"-"+String(new Date(y,m,0).getDate()).padStart(2,"0"),
   otherMonths=(()=>{const mp=new Map();Object.keys(S.days||{}).forEach(d=>{const ym0=d.slice(0,7);if(ym0===vYm)return;const dt=new Date(d+"T00:00:00");if(isNaN(dt)||dt.getDay()!==hi)return;let bt=0,any0=false;SES.forEach(se0=>{const sv0=((S.days[d]||{}).sv||{})[se0];if(!sv0)return;Object.values((sv0.data&&sv0.data.tx)||{}).forEach(t=>{bt+=sum(t)});((sv0.data&&sv0.data.ib)||[]).forEach(b=>{bt+=sum(b)});if(Object.keys((sv0.data&&sv0.data.tx)||{}).length>0)any0=true});if(bt>0||any0){const o=mp.get(ym0)||{ym:ym0,bot:0,dates:[]};o.bot+=bt;o.dates.push(ds(d));mp.set(ym0,o)}});return[...mp.values()].sort((a,b)=>b.ym.localeCompare(a.ym))})(),
   rows=rbc==="IB"?[]:S.customers.filter(c=>!c.inst&&c.block.split(" ")[0]===hrNm&&(!rbc||c.cats.includes(rbc))&&(rbAct==="aktif"?isCustActiveOn(c,rbRef):rbAct==="nonaktif"?!isCustActiveOn(c,rbRef):true)).sort((a,b)=>(a.block.endsWith("Sore")?1:0)-(b.block.endsWith("Sore")?1:0)||custSort(a,b)),
   ibS=(d,pr,ses)=>{const r=z();if(!d)return r;(ses?[ses]:SES).forEach(se=>{const v=((S.days[d]||{}).sv||{})[se];if(v)v.data.ib.forEach(b=>{if(!(pr||(x=>ibIn(rbc,x)))(b.src))return;P.forEach(p=>r[p]+=b[p]||0)})});return r},
   hasLegCat=(k,se)=>cols.some(d=>sum(ibS(d,x=>x===k,se))>0),
   cuS=d=>{const r=z();rows.forEach(c=>{const t=rbCell(S,c,d);if(t)P.forEach(p=>r[p]+=t[p]||0)});return r},
   exW=desk?(vw>=1280?50:46):wide?42:36,colW=desk?74:wide?64:52,
   cg=cols.flatMap(d=>isEx(d)?[exW,exW,exW,exW]:[colW]),
   c0=anyEx?(desk?(vw>=1280?240:200):wide?170:112):(desk?(vw>=1280?260:210):wide?185:(cols.length>=5?102:114)),
   tw=c0+cg.reduce((a,b)=>a+b,0),
   tdc="border-b border-slate-200 py-1.5 text-center tabular-nums text-slate-800",stk={position:"sticky",left:0},bl=p=>p===P[0]?" border-l border-slate-200":"",
   ibTr=(lb,pr,key,se)=><tr key={key}><td style={{...stk,zIndex:10}} className="bg-sky-50 border-b border-r border-slate-200 pl-2 py-1.5 text-[12px] font-bold text-sky-800">{lb}</td>{cols.map((d,i)=>{const r=ibS(d,pr,se);return isEx(d)?P.map(p=><td key={i+p} className={tdc+bl(p)+" bg-sky-50/40"}>{r[p]||""}</td>):<td key={i} className={tdc+" border-l border-slate-100 bg-sky-50/40"}>{d&&sum(r)>0?sum(r):""}</td>})}</tr>;
  const rbScr=e=>{const el=e.currentTarget,th=(el.querySelector("thead")||{}).offsetHeight||0,top=el.getBoundingClientRect().top+th;let cat=null,grp=null,cc=null;
   el.querySelectorAll("tr[data-h]").forEach(r=>{if(r.getBoundingClientRect().top>top+0.5)return;if(r.dataset.h==="cat"){cat=r.dataset.t;cc=r.dataset.c;grp=null}else grp=r.dataset.t});
   const nx=cat?{cat,cc,grp,th}:null;setRbStick(o=>(!o&&!nx)||(o&&nx&&o.cat===nx.cat&&o.grp===nx.grp&&o.th===nx.th)?o:nx)},
   dIdx=DAYS.indexOf(hrNm),
   rbTs=e=>{const t=e.touches[0];rbTouch.current={x:t.clientX,y:t.clientY,dx:0,lock:null}},
   rbTm=e=>{const r=rbTouch.current,el=rbBoxRef.current;if(!r||!el)return;const t=e.touches[0],dx=t.clientX-r.x,dy=t.clientY-r.y;
    if(r.lock===null&&(Math.abs(dx)>12||Math.abs(dy)>12))r.lock=Math.abs(dx)>Math.abs(dy)*1.4?"x":"y";
    if(r.lock!=="x")return;
    const atL=el.scrollLeft<=1,atR=el.scrollLeft+el.clientWidth>=el.scrollWidth-1;
    if((dx>0&&!atL)||(dx<0&&!atR)){r.lock="y";return}
    const next=dx<0,can=next?dIdx<DAYS.length-1:dIdx>0;r.dx=dx;
    const a=Math.max(-1,Math.min(1,dx/el.offsetWidth))*(can?1:0.25);
    el.style.transition="none";el.style.transformOrigin="center center";
    el.style.transform="translateX("+Math.round(a*el.offsetWidth*0.35)+"px)";el.style.opacity=String(1-Math.abs(a)*0.5)},
   rbTe=()=>{const r=rbTouch.current,el=rbBoxRef.current;rbTouch.current=null;if(!r||!el||r.lock!=="x")return;
    const next=r.dx<0,can=next?dIdx<DAYS.length-1:dIdx>0,go=can&&Math.abs(r.dx)>el.offsetWidth*0.22;
    if(go){el.style.transition="transform .16s ease-in,opacity .16s";el.style.transform="translateX("+Math.round((next?-1:1)*el.offsetWidth*0.4)+"px)";el.style.opacity="0";
     setTimeout(()=>rbGoDay(DAYS[dIdx+(next?1:-1)],next?1:-1),150)}
    else{el.style.transition="transform .22s ease-out,opacity .22s,box-shadow .22s";el.style.transform="";el.style.opacity=""}};
  return<>{otherMonths.length>0&&<div className="shrink-0 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-amber-950"><span className="font-semibold">Arsip {rbh} bulan lain:</span>{otherMonths.map(om=>{const[yy,mm]=om.ym.split("-").map(Number);return<button type="button" key={om.ym} onClick={()=>setRbYm(om.ym)} className="rounded-md bg-white border border-amber-300 px-2 py-0.5 font-bold text-amber-900 active:scale-95">{BLS[mm-1]} {yy} ({om.dates.join(", ")} · {fmt(om.bot)} btl) →</button>})}</div>}<div key={rbFlip?rbFlip.k:"0"} ref={rbBoxRef} onTouchStart={rbTs} onTouchMove={rbTm} onTouchEnd={rbTe} onTouchCancel={rbTe} onScroll={rbScr} style={{touchAction:"pan-y pinch-zoom",animation:rbFlip?(rbFlip.dir>0?"bkInR":"bkInL")+" .34s cubic-bezier(.2,.7,.2,1)":undefined,backfaceVisibility:"hidden"}} className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex-1 min-h-0 overflow-auto">
   {rbStick&&<div style={{position:"sticky",top:rbStick.th,left:0,height:0,zIndex:25,pointerEvents:"none"}}><div style={{width:"100%"}} className="shadow-sm"><div className={"px-2 py-1 text-xs font-bold "+(CC[rbStick.cc]||"bg-slate-100 text-slate-900")}>{rbStick.cat}</div>{rbStick.grp&&<div className="px-2 py-1 text-xs font-semibold text-violet-900 bg-violet-50 border-b border-violet-200">{rbStick.grp}</div>}</div></div>}
   {rows.length===0&&rbc!=="IB"?<div className="text-sm text-slate-600 p-4">Tidak ada pelanggan {rbAct==="aktif"?"aktif ":rbAct==="nonaktif"?"nonaktif ":""}di {rbh}{rbc?" dengan potensi "+rbc:""}.</div>:
   <table className="border-separate border-spacing-0 text-xs w-full" style={{tableLayout:"fixed",width:"100%",minWidth:anyEx?tw:"100%"}}>
    <colgroup><col style={{width:c0}}/>{anyEx?cg.map((w,i)=><col key={i} style={{width:w}}/>):cols.map((_,i)=><col key={i}/>)}</colgroup>
    <thead><tr><th style={{...stk,top:0,zIndex:30}} className="bg-slate-100 border-b border-r border-slate-200 text-left pl-2 pr-1 text-xs text-slate-700">Pelanggan</th>
     {cols.map((d,i)=>{const ex=isEx(d);return<th key={i} colSpan={ex?4:1} style={{position:"sticky",top:0,zIndex:20}} className="bg-slate-100 py-1.5 px-0.5 border-b border-l border-slate-200">
      <button disabled={!d} onClick={()=>setRbx({...rbx,[d]:!ex})} className="w-full leading-tight active:scale-95"><div className="text-[10px] font-medium text-slate-600">Mgg {i+1}</div><div className="text-[11px] sm:text-xs font-bold text-slate-900 whitespace-nowrap">{d?ds(d)+(ex?" ◂":" ▸"):"–"}</div></button>
      {d&&<button type="button" onClick={()=>goEditBk(d)} title="Edit BK tanggal ini" aria-label={"Edit BK "+d} className="mt-0.5 mb-0.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 active:scale-95"><Icon n="edit" s={11}/>Edit</button>}
      {ex?<div className="grid grid-cols-4 text-[10px] font-bold mt-0.5">{P.map(p=><span key={p} style={{color:PC[p]}}>{p}</span>)}</div>:<div className="text-[10px] font-normal text-slate-600">Total</div>}</th>})}</tr></thead>
    <tbody>{SES.map(se=>{const rs=rows.filter(c=>c.block.endsWith(" "+se));return<React.Fragment key={se}>{rs.map((c,li)=>{const pv=rs[li-1],nc=!pv||pv.cats[0]!==c.cats[0]||pv.block!==c.block,ng=c.grp&&(nc||pv.grp!==c.grp),act=isCustActiveOn(c,rbRef),pendOff=!c.active&&act;return<React.Fragment key={c.id}>{nc&&<tr data-h="cat" data-t={c.cats[0].toUpperCase()+" · "+c.block.split(" ")[1]} data-c={c.cats[0]}><td colSpan={1+cg.length} className={"px-2 py-1 text-xs font-bold "+(CC[c.cats[0]]||"bg-slate-100 text-slate-900")}>{c.cats[0].toUpperCase()} · {c.block.split(" ")[1]}</td></tr>}{ng&&<tr data-h="grp" data-t={c.grp}><td colSpan={1+cg.length} className="px-2 py-1 text-xs font-semibold text-violet-900 bg-violet-50/70 border-b border-violet-200">{c.grp}</td></tr>}<tr className={act?"":"opacity-70"}><td style={{...stk,zIndex:10}} className="bg-white border-b border-r border-slate-200 pl-2 pr-1.5 py-1.5 leading-tight"><div className="text-[12px] font-semibold text-slate-900 truncate flex items-center gap-1"><span className="truncate">{c.name}</span>{!act&&<span className="shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-slate-200 text-slate-700">Off</span>}{pendOff&&<span className="shrink-0 text-[8px] font-bold px-1 py-0.5 rounded bg-slate-100 text-slate-600">Off→{ds(addDays(c.offDate,7))}</span>}</div><div className="text-[11px] text-slate-600 truncate">{c.jabatan?c.jabatan:c.street+" "+c.rt+"/"+c.rw+" No."+c.no}</div></td>
     {cols.map((d,i)=>{const t=d?rbCell(S,c,d):null,n=t?sum(t):0,ex=isEx(d),isPbCell=!!(t&&t.pb&&n>0),pbTag=isPbCell?<span className="ml-0.5 text-[8px] font-extrabold leading-none px-1 py-[1px] rounded bg-amber-100 text-amber-800 border border-amber-300 align-middle">{t.pbType==="refresh"?"PB-R":"PB"}</span>:null,firstP=isPbCell?P.find(p=>(t[p]||0)>0):null,mt=t&&t.m?String(t.m).trim():"",mTag=mt?<span title={"Keterangan: "+mt} className="inline-block max-w-full truncate align-middle text-[9px] font-bold leading-none px-1 py-[2px] rounded border bg-violet-50 text-violet-800 border-violet-200">{mt}</span>:null,tagRow=(pb,m)=>(pb||m)?<div className="flex flex-wrap items-center justify-center gap-0.5 mt-0.5 max-w-full overflow-hidden">{pb}{m}</div>:null;
      if(ex&&n>0)return P.map(p=><td key={i+p} className={tdc+bl(p)+" align-top"}>{t[p]?<div className="flex flex-col items-center leading-tight"><b className="text-slate-900">{t[p]}</b>{p===firstP&&tagRow(pbTag,mTag)}</div>:""}</td>);
      return<td key={i} colSpan={ex?4:1} className={tdc+" border-l border-slate-100 align-top px-0.5"}>{n>0?<div className="flex flex-col items-center leading-tight"><b className="text-slate-900">{n}</b>{tagRow(pbTag,mTag)}</div>:(t&&(t.st||mt)?<div className="flex flex-col items-center leading-tight">{t.st?<span className={"inline-block w-5 py-0.5 rounded text-[11px] font-semibold "+SC[t.st]}>{t.st}</span>:null}{tagRow(null,mTag)}</div>:null)}</td>})}</tr></React.Fragment>})}{(!rbc||rbc==="IB")&&[ibTr("IB Jalan & Keramaian · "+se,x=>!IBP.includes(x),"ibg"+se,se),...IBP.filter(k=>hasLegCat(k,se)).map(k=>ibTr("IB "+k+" (Lama) · "+se,x=>x===k,"ibl"+k+se,se))]}</React.Fragment>})}</tbody>
    <tfoot><tr><td style={{...stk,bottom:0,zIndex:30}} className="bg-slate-100 border-t border-r border-slate-300 pl-2 py-2 font-bold text-slate-900">Total</td>
     {cols.map((d,i)=>{const a=cuS(d),b=ibS(d);return isEx(d)?P.map(p=><td key={i+p} style={{position:"sticky",bottom:0,zIndex:20}} className={"bg-slate-100 border-t border-slate-300 py-2 text-center font-bold tabular-nums text-slate-900"+bl(p)}>{a[p]+b[p]}</td>):<td key={i} style={{position:"sticky",bottom:0,zIndex:20}} className="bg-slate-100 border-t border-slate-300 py-2 text-center font-bold tabular-nums text-slate-900 border-l border-slate-200">{d?sum(a)+sum(b):""}</td>})}</tr></tfoot></table>}</div>
   <div className="shrink-0 text-[11px] text-slate-600 px-1">Angka = total botol dari BK tersimpan. Pagi di atas, sore di bawahnya. Geser kiri/kanan = ganti hari.</div></>};

 const KP=()=>{const M=kpBuild(S,actYm),kc=M.kc,
  dl=()=>{const b=kpXlsx(M),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="ReportKP_"+((kc.area.split(" - ")[1]||"KP").replace(/\W/g,""))+"_"+actYm.replace("-","")+".xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
  const zin=()=>setKpz(v=>Math.min(3,Math.round((v+0.15)*100)/100)),zout=()=>setKpz(v=>Math.max(0.5,Math.round((v-0.15)*100)/100)),
   tdist=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),
   body=<><div className="shrink-0 space-y-2">
   <div className="flex gap-2"><div className="min-w-0 flex-1 border border-red-200 rounded-lg px-3 py-1.5 text-sm font-bold bg-red-50 text-red-700 flex items-center">{BLN[+actYm.slice(5)-1]} {actYm.slice(0,4)}</div>
    <button onClick={dl} className={btn+"flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white whitespace-nowrap !py-1.5"}><Icon n="download" s={16}/>Unduh .xlsx</button></div>
   <div className="flex flex-wrap items-end justify-between gap-2">
    <div className="flex flex-col gap-2 min-w-0">
     <label className="h-9 inline-flex items-center rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold px-2.5 cursor-pointer active:scale-95 whitespace-nowrap">Impor LHP dari Report KP (.xlsx)<input type="file" accept=".xlsx,.xls" className="hidden" onChange={async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;try{const res=await parseKpLhpBuffer(await f.arrayBuffer());if(!res.ok){say(res.err,false);return}upd(n=>{n.lhpd=n.lhpd||{};Object.entries(res.byDate).forEach(([d,v])=>{n.lhpd[d]=v})});say("LHP tersimpan: "+res.count+" tanggal, "+fmt(res.total)+" botol")}catch(err){say("Gagal membaca file LHP: "+(err&&err.message?err.message:"format tidak dikenal"),false)}}}/></label>
     <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5 px-0.5"><input type="checkbox" checked={kpl} onChange={e=>setKpl(e.target.checked)}/> Kunci kolom nama saat geser</label>
    </div>
    <div className="flex flex-col items-end gap-2 shrink-0">
     <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden h-9">
      <button type="button" onClick={zout} aria-label="Perkecil" className="w-9 h-full text-lg font-bold text-slate-800 active:bg-slate-100">−</button>
      <button type="button" onClick={()=>setKpz(1)} aria-label="Reset zoom" className="min-w-[56px] h-full px-1 border-x border-slate-300 text-xs font-bold text-slate-800 tabular-nums active:bg-slate-100">{Math.round(kpz*100)}%</button>
      <button type="button" onClick={zin} aria-label="Perbesar" className="w-9 h-full text-lg font-bold text-slate-800 active:bg-slate-100">+</button>
     </div>
     <button type="button" onClick={()=>setKpFull(v=>!v)} className="h-9 rounded-lg bg-slate-800 text-white text-xs font-semibold px-3 active:scale-95 whitespace-nowrap">{kpFull?"Tutup layar penuh":"Layar penuh"}</button>
    </div>
   </div></div>
   <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex-1 min-h-0 overflow-auto" style={{touchAction:"pan-x pan-y"}} onTouchStart={e=>{if(e.touches.length===2){kpTouch.d=tdist(e);kpTouch.z=kpz}}} onTouchMove={e=>{if(e.touches.length===2&&kpTouch.d>0){const nz=Math.max(0.5,Math.min(3,kpTouch.z*tdist(e)/kpTouch.d));setKpz(Math.round(nz*100)/100)}}} onTouchEnd={e=>{if(e.touches.length<2)kpTouch.d=0}}><KPGrid M={M} lock={kpl} z={kpz}/></div>
   <div className="shrink-0 text-[11px] text-slate-600 px-1">Sumber dari BK tersimpan. Pasar/Sekolah/Kantor: plg / botol. Rumah: RK = dikunjungi, RA = ada orang, RB = beli. Cubit layar atau tombol − / + untuk zoom.</div></>;
  return kpFull?<div className="fixed inset-0 z-[60] bg-slate-50 flex flex-col gap-2 p-2">{body}</div>:body};

 const Eval=()=>{const rows=evBuild(S,actYm),Lr=rows[rows.length-1],sm=k=>rows.reduce((a,r)=>a+(r[k]||0),0),smv=p=>rows.reduce((a,r)=>a+r.v[p],0),
   setE=(d,k,v)=>upd(n=>{n.ev=n.ev||{};n.ev[d]={...(n.ev[d]||{}),[k]:v}}),
   W=[36,46,60,52,52,52,52,58,64,48,48,48,48,58,58,62,58,58,58,64,64,64,54,54,60,56,56,56,56,56,56,56],tw=W.reduce((a,b)=>a+b,0),
   th="px-1 py-1.5 text-center font-bold border-b border-r border-slate-300 bg-slate-100 text-slate-800 text-[11px] leading-tight",
   td="px-1 py-1.5 text-center tabular-nums border-b border-r border-slate-200 text-[13px] text-slate-900",
   pc=x=>x==null?"–":Math.round(x)+"%",sg=x=>(x>0?"+":"")+fmt(x),vc=x=>x==null?"text-slate-500":x>=100?"text-emerald-700":"text-red-700",
   In=(r,k,val)=><input type="number" inputMode="numeric" value={((S.ev||{})[r.d]||{})[k]??""} placeholder={String(val)} onFocus={e=>e.target.select()} onChange={e=>setE(r.d,k,e.target.value===""?"":Math.max(0,parseInt(e.target.value)||0))} className="w-full min-w-0 bg-amber-50/70 focus:bg-amber-100 text-center text-[13px] font-semibold text-slate-900 placeholder-slate-500 outline-none rounded px-0.5 py-0.5 border border-amber-200/80"/>,
   stk=(l,z)=>({position:"sticky",left:l,zIndex:z});
  return<div className={evf?"fixed inset-0 z-50 bg-[#F4F5F7] text-slate-900 p-2 flex flex-col gap-2":"flex-1 min-h-0 flex flex-col gap-2"}>
   <div className="shrink-0 flex flex-wrap items-center gap-2 rounded-xl bg-white border border-slate-200 text-slate-900 px-3 py-2">
    <div className="min-w-0"><div className="text-sm font-bold text-slate-900">Evaluasi Harian Perkunjungan</div><div className="text-xs text-slate-600">32 kolom · {rows.length} tanggal realisasi</div></div>
    <span className="ml-auto border border-red-200 rounded-lg px-2.5 py-1 text-xs font-bold bg-red-50 text-red-700 whitespace-nowrap">{BLN[+actYm.slice(5)-1]} {actYm.slice(0,4)}</span>
    <button onClick={()=>setEvf(!evf)} className="text-xs font-semibold rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 px-2.5 py-1.5 active:scale-95">{evf?"Keluar":"Layar Penuh"}</button></div>
   <div className="flex-1 min-h-0 overflow-auto rounded-xl bg-white text-slate-900 border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
    <table className="border-separate border-spacing-0" style={{tableLayout:"fixed",width:tw}}><colgroup>{W.map((w,i)=><col key={i} style={{width:w}}/>)}</colgroup>
     <thead>
       <tr><th rowSpan="3" style={{...stk(0,40),top:0,width:36}} className={th+" text-left"}>TGL</th><th rowSpan="3" style={{...stk(36,40),top:0}} className={th}>HARI</th>
       <th rowSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th}>PJL MGG LALU</th>
       <th colSpan="5" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-sky-50 !text-sky-900"}>PENJUALAN HARI INI</th><th colSpan="6" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-emerald-50 !text-emerald-900"}>BULAN INI</th>
       <th rowSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th}>PJL HARI INI</th><th rowSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th}>VS MGG LALU</th>
       <th colSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-cyan-50 !text-cyan-900"}>POTENSI RMH</th><th colSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-indigo-50 !text-indigo-900"}>RB VS PELANGGAN</th>
       <th colSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-amber-50 !text-amber-900"}>PROPAGANDA (PB)</th><th colSpan="3" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-emerald-50 !text-emerald-900"}>SAMPAH BOTOL</th>
       <th colSpan="4" style={{position:"sticky",top:0,zIndex:30}} className={th+" !bg-rose-50 !text-rose-900"}>BARANG KEMBALI (BB)</th></tr>
      <tr>{P.concat("ALL").map(p=><th key={"a"+p} rowSpan="2" className={th} style={{color:PC[p]||"#0F172A"}}>{p}</th>)}<th rowSpan="2" className={th}>AKM</th><th colSpan="5" className={th+" !bg-emerald-50 !text-emerald-900"}>RATA-RATA (RT2)</th>
       {["HARI","AKM","%"].map(t=><th key={"p"+t} rowSpan="2" className={th+" !text-cyan-900"}>{t}</th>)}{["PELANGGAN","RB","%"].map(t=><th key={"r"+t} rowSpan="2" className={th+" !text-indigo-900"}>{t}</th>)}
       {["PAGI","SORE","AKM"].map(t=><th key={"b"+t} rowSpan="2" className={th+" !text-amber-900"}>{t}</th>)}{["HARI","AKM","VS 900"].map(t=><th key={"s"+t} rowSpan="2" className={th+" !text-emerald-900"}>{t}</th>)}
       {["HARI","%","AKM","%"].map((t,i)=><th key={"k"+i} rowSpan="2" className={th+" !text-rose-900"}>{t}</th>)}</tr>
      <tr>{P.concat("ALL").map(p=><th key={"t"+p} className={th} style={{color:PC[p]||"#0F172A"}}>{p}</th>)}</tr></thead>
     <tbody>{rows.length===0&&<tr><td colSpan="32" className="p-6 text-center text-sm text-slate-600">Belum ada BK tersimpan di bulan ini.</td></tr>}
      {rows.map((r,ri)=><tr key={r.d} className={r.today?"bg-red-50/70":ri%2?"bg-slate-50/60":"bg-white"}>
       <td style={stk(0,20)} className={td+" text-left font-bold "+(r.today?"bg-red-50":"bg-white")}>{r.n}</td>
       <td style={stk(36,20)} className={td+" font-medium "+(r.today?"bg-red-50":"bg-white")}>{r.hari}{r.today&&<span className="ml-0.5 text-[9px] font-bold bg-red-700 text-white rounded px-1 align-middle">Ini</span>}</td>
       <td className={td+" text-sky-800 font-semibold"}>{fmt(r.ml)}</td>
       {P.map(p=><td key={p} className={td}>{fmt(r.v[p])}</td>)}<td className={td+" font-bold"}>{fmt(r.all)}</td><td className={td+" font-bold"}>{fmt(r.ak)}</td>
       {P.map(p=><td key={p} className={td}>{fmt(r.rt[p])}</td>)}<td className={td+" text-sky-800 font-semibold"}>{fmt(r.rta)}</td>
       <td className={td+" text-sky-800 font-semibold font-bold"}>{fmt(r.all)}</td><td className={td+" font-bold "+vc(r.vs)}>{pc(r.vs)}</td>
       <td className={td}>{fmt(r.rh)}</td><td className={td}>{fmt(r.ra)}</td><td className={td}>{pc(r.rp)}</td>
       <td className={td}>{fmt(r.plg)}</td><td className={td}>{fmt(r.rb)}</td><td className={td}>{pc(r.rbp)}</td>
       <td className={td+" font-semibold"}>{fmt(r.pbp)}</td><td className={td+" font-semibold"}>{fmt(r.pbs)}</td><td className={td}>{fmt(r.pa)}</td>
       <td className={td}>{In(r,"sb",r.sb)}</td><td className={td}>{fmt(r.sa)}</td><td className={td+" font-semibold "+(r.sv9>=0?"text-emerald-700":"text-red-700")}>{sg(r.sv9)}</td>
       <td className={td+" font-semibold"}>{fmt(r.bb)}</td><td className={td}>{pc(r.bbp)}</td><td className={td}>{fmt(r.ba)}</td><td className={td}>{pc(r.bap)}</td></tr>)}</tbody>
     {rows.length>0&&<tfoot><tr className="font-bold">
      <td style={{...stk(0,20),bottom:0}} className={td+" text-left bg-slate-200 text-slate-900 border-t-2 border-slate-300"} colSpan="1">TOT</td><td style={{...stk(36,20),bottom:0}} className={td+" bg-slate-200 border-t-2 border-slate-300"}/>
      {[fmt(sm("ml")),...P.map(p=>fmt(smv(p))),fmt(sm("all")),fmt(Lr.ak),...P.map(p=>fmt(Lr.rt[p])),fmt(Lr.rta),fmt(sm("all")),pc(sm("ml")?sm("all")/sm("ml")*100:null),fmt(sm("rh")),fmt(Lr.ra),pc(Lr.rp),fmt(sm("plg")),fmt(sm("rb")),pc(sm("plg")?sm("rb")/sm("plg")*100:0),fmt(sm("pbp")),fmt(sm("pbs")),fmt(Lr.pa),fmt(sm("sb")),fmt(Lr.sa),sg(Lr.sv9),fmt(sm("bb")),pc(sm("all")?sm("bb")/sm("all")*100:0),fmt(Lr.ba),pc(Lr.bap)].map((t,i)=><td key={i} style={{position:"sticky",bottom:0,zIndex:15}} className={td+" bg-slate-200 text-slate-900 border-t-2 border-slate-300"}>{t}</td>)}</tr></tfoot>}</table></div>
   <div className="shrink-0 text-[11px] text-slate-600 px-1">Sel berwarna kuning lembut (Sampah Botol) dapat diketik langsung di tabel. Kolom Propaganda (PB) otomatis mengikuti BK tersimpan, dan kolom BB otomatis mengikuti BB di BD&amp;Real.</div></div>};


 const Peta=()=>{const blk=petaBlk||slot,[bh,bs]=blk.split(" "),wdOk=d=>HARI[new Date(d+"T00:00:00").getDay()]===bh,inS=t=>isPagiAt(t)===(bs==="Pagi"),
  cb=S.customers.filter(c=>c.block===blk&&isCustActiveOn(c,date)),mp=cb.filter(c=>c.lat!=null),nol=cb.filter(c=>c.lat==null),
  sdet=(d,c)=>getDet(S.days[d],c.id,bs),
  dd=getD(S,date),vis=cb.filter(c=>sdet(date,c)).sort((u,v)=>sdet(date,u).in-sdet(date,v).in),tr=dd.track.filter(q=>inS(q.t)),
  sl=c=>{const v=((dd.sv||{})[bs]||{}).data,t=v&&v.tx?v.tx[c.id]:null;return t?{q:sum(t),st:t.st}:null},
  bk=c=>{const x=sl(c);return!x?"BK belum diisi":x.q>0?x.q+" btl":x.st==="X"?"Ada, tidak beli":x.st==="-"?"Tidak ada orang":x.st==="N"?"Dikunjungi (N)":"–"},
  mn=t=>Math.round(t/6e4),km=routeDist(tr)/1000,botol=vis.reduce((q,c)=>q+(sl(c)?sl(c).q:0),0),
  durs=vis.map(c=>sdet(date,c)).filter(x=>x.out).map(x=>mn(x.out-x.in)),avgDur=durs.length?durs.reduce((x,y)=>x+y,0)/durs.length:0,
  ym=actYm,mDays=Object.keys(S.days).filter(d=>d.startsWith(ym)&&wdOk(d)),cnt=c=>mDays.filter(d=>sdet(d,c)).length,
  belum=petaBm?mp.filter(c=>!cnt(c)):mp.filter(c=>!sdet(date,c)),
  hist=Object.keys(S.days).filter(d=>d.startsWith(ym)&&wdOk(d)&&cb.some(c=>sdet(d,c))).sort().reverse().slice(0,12).map(d=>{const v=cb.filter(c=>sdet(d,c)).sort((u,w)=>sdet(d,u).in-sdet(d,w).in);return{d,n:v.length,f:v[0],l:v[v.length-1],km:routeDist((S.days[d].track||[]).filter(q=>inS(q.t)))/1000}}),
  pts=[...mp,...tr],la=Math.min(...pts.map(q=>q.lat)),lb=Math.max(...pts.map(q=>q.lat)),lc=Math.min(...pts.map(q=>q.lng)),ld=Math.max(...pts.map(q=>q.lng)),
  X=g=>20+(g-lc)/((ld-lc)||1e-4)*300,Y=l=>240-(l-la)/((lb-la)||1e-4)*220,
  week=[...Array(7)].map((_,i)=>{const d=new Date(date+"T00:00:00");d.setDate(d.getDate()-6+i);const k=iso(d),w=getD(S,k);return{k,km:routeDist(w.track)/1000,n:new Set(Object.keys(w.det).map(z0=>z0.includes("|")?z0.split("|")[1]:z0)).size,has:w.track.length>1}}),
  f1=x=>new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(x),
  tb=(k,l)=><button key={k} type="button" onClick={()=>setPetaTab(k)} className={"py-1.5 rounded-md text-xs font-semibold "+(petaTab===k?"bg-white text-red-700 shadow-sm":"text-slate-600")}>{l}</button>;
  return<div className="space-y-3">
   <div className={cardCls+" space-y-2"}><div className="text-sm text-slate-800">GPS: <b className="text-slate-900">{gps.s}</b>{gps.acc!=null&&" · akurasi ±"+Math.round(gps.acc)+" m"}</div>
    <label className="text-xs font-medium text-slate-700 flex items-center gap-2">Radius deteksi (meter): <input type="number" min="1" value={S.radius} onChange={e=>upd(n=>{n.radius=Math.max(1,parseInt(e.target.value)||1);n.radV2=1})} className="w-20 border border-slate-300 rounded-lg px-2 py-1 text-sm font-semibold bg-white text-slate-900"/></label>
    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">Radius bawaan 15 m menyesuaikan akurasi GPS HP di lapangan. Sinyal meleset (&gt; {MAX_GPS_ACC} m) disaring otomatis. Pagi: s/d 14.30 · Sore: setelah 14.30.</div>
    <button onClick={sim} className={btn+"bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 w-full"}>Simulasi: pindah ke pelanggan berikutnya (demo)</button></div>
   <div className={cardCls+" space-y-2.5"}>
    <div className="flex gap-2"><select value={blk} onChange={e=>setPetaBlk(e.target.value)} className="min-w-0 flex-1 h-9 border border-slate-300 rounded-lg px-2 text-sm font-semibold bg-white text-slate-900">{SLOTS.map(x=><option key={x}>{x}</option>)}</select>
     <div className="h-9 shrink-0 border border-red-200 rounded-lg px-2.5 text-xs font-bold bg-red-50 text-red-700 inline-flex items-center whitespace-nowrap">{ds(date)} · {BLS[+ym.slice(5)-1]}</div></div>
    {!wdOk(date)&&<div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">Tanggal {ds(date)} bukan hari {bh}. Ketuk salah satu riwayat {bh} di bawah.</div>}
    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">{tb("peta","Peta")}{tb("analisa","Analisa")}{tb("belum","Belum Dikunjungi")}</div>
    <div className="text-xs text-slate-700 tabular-nums"><b>{vis.length}</b> dari {mp.length} titik dikunjungi · {f1(km)} km{nol.length>0&&<> · <span className="text-amber-800">{nol.length} plg belum punya titik</span></>}</div></div>
   {petaTab==="peta"&&<><div className={cardCls}>{pts.length?<PetaMap mp={mp} vis={vis.map(c=>c.id)} tr={tr} fitKey={blk+date} fb={<svg viewBox="0 0 340 260" className="w-full bg-slate-50 border border-slate-200 rounded-lg">
     {tr.length>1&&<polyline points={tr.map(q=>X(q.lng)+","+Y(q.lat)).join(" ")} fill="none" stroke="#1D4ED8" strokeWidth="2" strokeDasharray="4 3"/>}
     {mp.map(c=>{const i=vis.indexOf(c),f=i===0,l=i===vis.length-1&&vis.length>1;return<g key={c.id}><circle cx={X(c.lng)} cy={Y(c.lat)} r="8" fill={i<0?"#64748B":f?"#D97706":l?"#B91C1C":"#15803D"}><title>{c.name}</title></circle>
      <text x={X(c.lng)} y={Y(c.lat)+3} fontSize="9" fontWeight="700" textAnchor="middle" fill="#fff">{i<0?"•":i+1}</text></g>})}</svg>}/>
     :<div className="text-sm text-slate-600">Belum ada titik di blok {blk}. Simpan lokasi pelanggan di blok ini dan mulai kerja.</div>}
    <div className="text-[11px] text-slate-600 mt-2">Angka = urutan kunjungan. Oranye = pertama, merah = terakhir, hijau = dikunjungi, abu = belum, garis biru = jejak. Peta jalan butuh internet; saat offline otomatis tampil peta skematis.</div></div>
   <div className={cardCls}><b className="text-sm text-slate-900">Riwayat {blk} ({BLN[+ym.slice(5)-1]})</b><div className="mt-1.5 space-y-1.5">{hist.length?hist.map(h=><button key={h.d} type="button" onClick={()=>setDate(h.d)} className={"w-full text-left rounded-lg border px-2.5 py-2 text-xs "+(h.d===date?"bg-red-50 border-red-300":"bg-white border-slate-200")}><b className="text-slate-900">{tgl(h.d)}</b><div className="text-slate-700 tabular-nums">{h.n} titik · {f1(h.km)} km · {h.f.name} → {h.l.name}</div></button>):<div className="text-xs text-slate-600">Belum ada riwayat kunjungan GPS untuk blok ini di bulan {BLN[+ym.slice(5)-1]}.</div>}</div></div></>}
   {petaTab==="analisa"&&<div className={cardCls+" space-y-2"}><b className="text-sm text-slate-900">Analisa {blk} · {tgl(date)}</b>
    {vis.length?<><div className="text-xs text-slate-800 leading-relaxed">Mulai dari <b>{vis[0].name}</b> ({jam(sdet(date,vis[0]).in)}), berakhir di <b>{vis[vis.length-1].name}</b> ({jam(sdet(date,vis[vis.length-1]).out||sdet(date,vis[vis.length-1]).in)}).</div>
     <div className="grid grid-cols-3 gap-2 text-center text-xs">{[["Terjual",botol+" btl"],["Rata2 / titik",f1(avgDur)+" mnt"],["Jarak",f1(km)+" km"]].map(([l,v])=><div key={l} className="rounded-lg bg-slate-50 border border-slate-200 py-1.5"><div className="text-slate-600">{l}</div><b className="text-slate-900 tabular-nums">{v}</b></div>)}</div>
     {vis.map((c,i)=>{const x=sdet(date,c),pv=i?sdet(date,vis[i-1]):null;return<div key={c.id} className="border-t border-slate-200 pt-2 text-xs"><div className="flex justify-between gap-2"><b className="text-slate-900">{i+1}. {c.name}</b><span className="font-semibold text-slate-900 whitespace-nowrap">{bk(c)}</span></div>
      <div className="text-slate-600 tabular-nums">masuk {jam(x.in)} · {x.out?"durasi "+mn(x.out-x.in)+" mnt":"belum keluar"}{pv&&pv.out?" · jeda "+mn(x.in-pv.out)+" mnt":""}</div></div>})}
     <div className="text-[11px] text-slate-600">Data terjual diambil dari BK yang tersimpan, jadi ikut berubah saat BK diperbarui.</div></>
    :<div className="text-xs text-slate-600">Belum ada kunjungan terdeteksi untuk blok dan tanggal ini.</div>}</div>}
   {petaTab==="belum"&&<div className={cardCls+" space-y-2"}><div className="flex items-center justify-between gap-2"><b className="text-sm text-slate-900">Belum dikunjungi</b>
     <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-lg">{[[false,"Tanggal ini"],[true,"Bulan ini"]].map(([k,l])=><button key={l} type="button" onClick={()=>setPetaBm(k)} className={"px-2.5 py-1 rounded-md text-xs font-semibold "+(petaBm===k?"bg-white text-red-700 shadow-sm":"text-slate-600")}>{l}</button>)}</div></div>
    <div className="text-xs text-slate-700">{belum.length} dari {mp.length} titik{petaBm?" belum pernah dikunjungi di "+BLN[+ym.slice(5)-1]+" ("+mDays.length+" hari "+bh+" tercatat)":" belum dikunjungi"}.</div>
    {belum.map(c=><div key={c.id} className="border-t border-slate-200 pt-1.5 text-xs text-slate-800"><b>{c.name}</b> <span className="text-slate-600">{c.street}</span></div>)}
    {nol.length>0&&<div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900"><b>{nol.length} plg belum punya titik lokasi</b> (tidak bisa terdeteksi): {nol.map(c=>c.name).join(", ")}</div>}</div>}
   <div className={cardCls}><b className="text-sm text-slate-900">Efisiensi 7 hari terakhir</b><div className="mt-1.5 space-y-1">{week.some(w=>w.has)?week.filter(w=>w.has).map(w=><div key={w.k} className="text-xs text-slate-700 tabular-nums">{w.k}: <b>{w.km.toFixed(2)} km</b> · {w.n} titik terdeteksi</div>):<div className="text-xs text-slate-600">Belum ada data jejak.</div>}</div></div>
   <div className="text-xs text-slate-700 bg-amber-50 border border-amber-200 rounded-xl p-3">Keterbatasan browser: GPS biasanya berhenti saat layar mati atau aplikasi di latar belakang.</div></div>};

 const RK=()=>{const R=rkBuild(S,actYm),kc={...KPDEF,...(S.kp||{})},
   m=rkMet(R,kc),
   f1=x=>new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(x),
   f2=x=>new Intl.NumberFormat("id-ID",{minimumFractionDigits:2,maximumFractionDigits:2}).format(x),
   fv=(x,t)=>x==null?"–":t==="i"?fmt(x):t==="p"?f2(x)+"%":t==="s"?(x>0?"+":"")+f1(x):f1(x),
   rh=m.rumah,C=m.cat,
   SEC=[
    {t:"Ringkasan Penjualan (Rata-rata / hari)",rows:[["Rata2 KP",m.pj,"1"],["Rata2 LHP",m.lhp,"1"],...P.map(p=>["Varian "+p,m.pv[p],"1"])]},
    {t:"Pelanggan Rumah",rows:[["PLG Rumah Aktif",rh.plg,"i"],["PB Baru",rh.pb,"i"],["PB Refresh",rh.pr,"i"],["% Rumah Kunjung",rh.kunj,"p"],["% Rumah Ada",rh.ada,"p"],["% Rumah Beli",rh.beli,"p"],["AKM Rumah Beli",rh.akm,"i"],["Frekuensi Beli / PLG",rh.frek,"1"],["PLG ≥ 3x Beli",rh.ge3,"i"],["% PLG ≥ 3x Beli",rh.ge3p,"p"],["% Yakult vs Populasi",m.pop,"p"]]},
    {t:"Rata-rata Penjualan per Kategori",rows:[["Rumah",C.Rumah.pj,"1"],["% Rumah",C.Rumah.pct,"p"],["Pasar",C.Pasar.pj,"1"],["Sekolah",C.Sekolah.pj,"1"],["Kantor",C.Kantor.pj,"1"],["Ruko",C.Ruko.pj,"1"],["Toko",C.Toko.pj,"1"],["Lain-lain + IB",C.Lain.pj,"1"],["Selisih",m.lhp?m.pj-m.lhp:null,"s"]]}
   ],
   dlRk=()=>{try{const b=kpXlsx(rkSheet(R,kc,actYm)),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="PLGPJL_"+((kc.tku||"YL").split(" - ")[0].replace(/\W/g,""))+"_"+actYm.replace("-","")+".xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("File Excel Rekap dibuat")}catch(e){say("Gagal membuat Excel: "+e.message,false)}};
  return<div className="space-y-3">
   <div className={cardCls+" !p-3 space-y-2.5"}>
    <div className="flex items-center gap-2"><div className="h-9 min-w-0 flex-1 border border-red-200 rounded-lg px-2.5 text-sm font-bold bg-red-50 text-red-700 flex items-center">{BLN[+actYm.slice(5)-1]} {actYm.slice(0,4)}</div>
     <button type="button" onClick={dlRk} className={btn+"flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white whitespace-nowrap !py-2"}><Icon n="download" s={16}/>Unduh .xlsx</button></div>
    <div className="text-[11px] text-slate-600 leading-snug">{kc.nama} · {kc.area} · Rata2 dibagi <b>{R.dv}</b> hari (hari realisasi periode). Selisih = Rata2 KP − Rata2 LHP.</div></div>
   {R.days===0?<div className={cardCls+" text-sm text-slate-600"}>Belum ada BK tersimpan di bulan ini. Rekap dihitung dari BK yang sudah disimpan di menu BK.</div>:
   <div className={cardCls+" !p-0 overflow-x-auto"}><table className="w-full text-xs"><thead className="bg-slate-100 text-slate-700"><tr><th className="text-left px-3 py-2 font-semibold">Keterangan</th><th className="px-3 text-right font-semibold">Bulan ini</th></tr></thead>
    <tbody>{SEC.flatMap(sc=>[<tr key={"h"+sc.t}><td colSpan="2" className="px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border-y border-slate-200">{sc.t}</td></tr>,...sc.rows.map(([l,c,t])=><tr key={sc.t+l} className="border-b border-slate-100"><td className="px-3 py-1.5 text-slate-800">{l}</td><td className={"px-3 text-right tabular-nums font-semibold "+(t==="s"&&c!=null?(c>=0?"text-emerald-700":"text-red-700"):"text-slate-900")}>{fv(c,t)}</td></tr>)])}</tbody></table></div>}</div>};

 const PF=(part)=>{const kc={...KPDEF,...(S.kp||{})},pk=(k,v)=>upd(n=>{n.kp={...KPDEF,...(n.kp||{}),[k]:v}}),plg=S.customers.filter(c=>c.cats[0]==="Rumah"&&isCustActiveOn(c,TD)).length,pop=+kc.est||+kc.kk||0,
   km={...KOMP0,...(S.komp||{}),laba:labaCfg(S.komp)},setK=fn=>upd(n=>{n.komp={...KOMP0,...(n.komp||{}),laba:labaCfg(n.komp)};n.komp.tiers=n.komp.tiers.map(r=>[...r]);fn(n.komp)}),
   ymNow=actYm,RNow=monStats(S,ymNow),dvNow=dashDiv(ymNow),akmNow=RNow.tot,avgNow=dvNow?akmNow/dvNow:0,
   tiers=[...km.tiers].sort((u,v)=>u[0]-v[0]),KD=kompCalc(S.komp,akmNow,avgNow),act=tiers.filter(y=>avgNow>=y[0]).pop(),
   f1=x=>new Intl.NumberFormat("id-ID",{maximumFractionDigits:1}).format(x),
   ic="mt-1 w-full min-w-0 border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-red-600",
   F2=(l,k,ph,cn,ty)=><label key={k} className={"text-xs font-semibold text-slate-700 block "+(cn||"")}>{l}<input type={ty||"text"} inputMode={ty==="number"?"numeric":undefined} value={kc[k]??""} placeholder={ph} onChange={e=>pk(k,e.target.value)} className={ic}/></label>;
  return<div className="space-y-3">
   {part!=="komp"&&<>
   <div className={cardCls+" space-y-3"}><div><h2 className="text-sm font-bold text-slate-900">Identitas Yakult Lady</h2><p className="text-xs text-slate-600 mt-0.5">Terisi otomatis saat upload BK (PDF/Excel) dan tetap bisa diisi atau diubah manual. Dipakai di header Report KP, Rekap, dan file Excel yang diunduh.</p></div>
    <div className="grid grid-cols-2 gap-2.5">{F2("Nama","nama","Nama lengkap","col-span-2")}{F2("Kode YL","kode","Y21000083")}{F2("Staff","staff","-")}{F2("Area","area","A0007417 - YL017107","col-span-2")}{F2("TKU","tku","YL0171 - DP JEMBER 1","col-span-2")}{F2("Cabang","cabang","YLB021 - YL BRANCH JEMBER","col-span-2")}{F2("No. HP","hp","08xxxxxxxxxx","col-span-2","tel")}</div></div>
   <div className={cardCls+" space-y-3"}><div><h2 className="text-sm font-bold text-slate-900">Data untuk Rekap</h2><p className="text-xs text-slate-600 mt-0.5">Data ini tidak ada di catatan harian, jadi diisi manual.</p></div>
    <div className="grid grid-cols-2 gap-2.5">{F2("Tanggal Delivery","delivery","","col-span-2","date")}{F2("KK","kk","0",null,"number")}{F2("Estimasi Area","est","0",null,"number")}</div>
    <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">% Yakult vs Populasi: <b className="tabular-nums text-slate-900">{pop?new Intl.NumberFormat("id-ID",{maximumFractionDigits:2}).format(plg/pop*100)+"%":"–"}</b> <span className="text-slate-600">(PLG rumah {fmt(plg)} ÷ {+kc.est?"estimasi area":"KK"} {fmt(pop)}){!pop&&" · isi KK atau Estimasi Area"}</span></div></div>
   </>}
   {part!=="ident"&&<>
   <div className={cardCls+" space-y-3"}><div><h2 className="text-sm font-bold text-slate-900">Pengaturan Kompensasi &amp; Laba Harian</h2><p className="text-xs text-slate-600 mt-0.5">Mengatur laba harian per varian serta pengali dan potongan kompensasi di Dashboard &amp; BD&amp;Real.</p></div>
    <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-2.5 space-y-2">
     <div className="text-xs font-bold text-sky-900">Laba Harian (Rp / botol)</div>
     <div className="grid grid-cols-4 gap-2">{P.map(p=><label key={p} className="text-center text-xs font-bold" style={{color:PC[p]}}>{p}<Num v={km.laba[p]} on={v=>setK(k=>{k.laba[p]=v})} c="mt-1 py-1.5 text-sm"/></label>)}</div>
     <div className="text-[11px] text-slate-600">Standar: OM 70 · OS 70 · YO 60 · YT 260 (dapat diubah sesuai kebijakan terbaru).</div></div>
    <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-2.5 space-y-2.5">
     <div className="text-xs font-bold text-emerald-900">Kompensasi bulanan</div>
     <div className="text-[11px] text-slate-700">Pengali dipilih dari rata2 per hari. Kompensasi = Akm × pengali − potongan.</div>
     <div className="grid grid-cols-[1fr_1fr_28px] gap-1.5 text-[11px] font-semibold text-slate-700"><span>Rata2 mulai dari</span><span>Pengali (Rp/btl)</span><span/></div>
     {km.tiers.map((t,i)=><div key={i} className={"grid grid-cols-[1fr_1fr_28px] gap-1.5 items-center rounded-lg "+(act&&t[0]===act[0]&&t[1]===act[1]?"ring-2 ring-emerald-500":"")}>
      {i===0?<div className="text-center text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg py-1.5">0 (di bawah)</div>:<Num v={t[0]} on={v=>setK(k=>{k.tiers[i][0]=v})} c="py-1.5 text-sm"/>}
      <Num v={t[1]} on={v=>setK(k=>{k.tiers[i][1]=v})} c="py-1.5 text-sm"/>
      {i>0?<button type="button" onClick={()=>setK(k=>{k.tiers.splice(i,1)})} className="h-8 rounded-lg bg-white border border-rose-200 text-rose-700 text-sm font-bold">×</button>:<span/>}</div>)}
     <button type="button" onClick={()=>setK(k=>{const l=k.tiers[k.tiers.length-1]||[0,0];k.tiers.push([l[0]+10,l[1]])})} className="w-full py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold">+ Tambah baris</button>
     <div className="text-xs font-bold text-emerald-900 pt-1">Potongan</div>
     <div className="grid grid-cols-2 gap-2"><label className="text-[11px] font-semibold text-slate-700">Pajak (% dari kompensasi)<input type="number" inputMode="decimal" step="0.1" min="0" value={km.pajak} onFocus={e=>e.target.select()} onChange={e=>setK(k=>{k.pajak=e.target.value})} className="mt-1 w-full min-w-0 text-center tabular-nums border border-slate-300 rounded-lg px-1 py-1.5 text-sm font-semibold bg-white text-slate-900 focus:outline-none focus:border-red-600"/></label><label className="text-[11px] font-semibold text-slate-700">JKK/JKM (Rp)<Num v={km.jkk} on={v=>setK(k=>{k.jkk=v})} c="mt-1 py-1.5 text-sm"/></label></div>
     <div className="grid grid-cols-[auto_1fr] gap-2 items-end"><label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 pb-2"><input type="checkbox" checked={!!km.jhtOn} onChange={e=>setK(k=>{k.jhtOn=e.target.checked})}/>Ikut JHT</label><label className="text-[11px] font-semibold text-slate-700">JHT (Rp)<Num v={km.jht} on={v=>setK(k=>{k.jht=v})} c={"mt-1 py-1.5 text-sm "+(km.jhtOn?"":"opacity-50")}/></label></div>
     <div className="rounded-lg bg-white border border-emerald-200 p-2 text-xs tabular-nums space-y-0.5">
      <div className="flex justify-between"><span className="text-slate-600">{BLN[+ymNow.slice(5)-1]} {ymNow.slice(0,4)} · Rata2 {f1(avgNow)} ({dvNow} hr) → pengali</span><b>×{fmt(KD.pg)}</b></div>
      <div className="flex justify-between"><span className="text-slate-600">Kompensasi kotor ({fmt(akmNow)} × {fmt(KD.pg)})</span><b>Rp {fmt(Math.round(KD.bruto))}</b></div>
      <div className="flex justify-between"><span className="text-slate-600">Pajak {km.pajak||0}%</span><b className="text-red-700">− {fmt(Math.round(KD.pjk))}</b></div>
      <div className="flex justify-between"><span className="text-slate-600">JKK/JKM</span><b className="text-red-700">− {fmt(KD.jkk)}</b></div>
      <div className="flex justify-between"><span className="text-slate-600">JHT {km.jhtOn?"":"(tidak ikut)"}</span><b className="text-red-700">− {fmt(KD.jht)}</b></div>
      <div className="flex justify-between border-t border-slate-200 pt-1"><span className="font-semibold text-slate-800">Kompensasi bersih</span><b className="text-emerald-800">Rp {fmt(Math.round(KD.net))}</b></div></div></div></div>
   <div className={cardCls+" space-y-2"}>
    <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-900">Mode Offline (Tanpa Sinyal)</h2>
     <span className={"text-[11px] font-bold px-2 py-0.5 rounded-md border "+(swReady?"bg-emerald-50 border-emerald-200 text-emerald-800":"bg-amber-50 border-amber-200 text-amber-900")}>{swReady?"Siap Offline":"Menyiapkan..."}</span></div>
    <p className="text-xs text-slate-600 leading-relaxed">Status jaringan: <b className={online?"text-emerald-700":"text-amber-700"}>{online?"Online":"Offline (tanpa sinyal)"}</b>. Seluruh transaksi BK, Realisasi, BD&amp;Real, Evaluasi, KP, RRK, Rekap, GPS satelit, Impor PDF/Excel, serta Ekspor Excel/PDF/Backup berjalan lokal di perangkat meski tanpa sinyal.</p>
   </div>
   <PWAInstallButton/>   </>}
  </div>};

 const Plg=()=>{
  const q0=plgQ.trim().toLowerCase(),
   totAct=S.customers.filter(c=>isCustActiveOn(c,date)).length,
   totOff=S.customers.length-totAct,
   totNoGps=S.customers.filter(c=>isCustActiveOn(c,date)&&c.lat==null).length,
   list=S.customers.filter(c=>{
    const act=isCustActiveOn(c,date);
    if(plgSt==="aktif"&&!act)return false;
    if(plgSt==="nonaktif"&&act)return false;
    if(plgBlk&&c.block!==plgBlk)return false;
    if(plgCat&&!c.cats.includes(plgCat))return false;
    if(plgGps==="yes"&&c.lat==null)return false;
    if(plgGps==="no"&&c.lat!=null)return false;
    if(q0&&!(c.name+" "+c.street+" "+(c.desa||"")+" "+(c.kecamatan||"")+" "+(c.kota||"")+" "+(c.grp||"")+" "+(c.jabatan||"")).toLowerCase().includes(q0))return false;
    return true;
   }).sort((a,b)=>SLOTS.indexOf(a.block)-SLOTS.indexOf(b.block)||custSort(a,b));
  return<div className="space-y-3">
   <div className={cardCls+" !p-3 space-y-2.5"}>
    <div className="flex items-center justify-between gap-2">
     <div className="min-w-0"><div className="text-sm font-bold text-slate-900">Daftar Pelanggan ({S.customers.length})</div><div className="text-[11px] text-slate-600">Aktif {totAct} · Nonaktif {totOff} · Belum GPS {totNoGps}</div></div>

    </div>
    <div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>openForm({id:"c"+Date.now(),name:"",cats:["Rumah"],block:plgBlk||slot,street:"",desa:"",kecamatan:"",kota:"",rt:"",rw:"",no:"",lat:null,lng:null,active:true,isAwal:true,fromMenu:true})} className={btn+"w-full !py-2.5 !px-2 text-xs sm:text-sm bg-red-700 hover:bg-red-800 text-white flex items-center justify-center gap-1 whitespace-nowrap"}><Icon n="plus" s={14}/>Tambah Plg</button><button type="button" onClick={()=>setEpick({awal:true,q:"",blk:plgBlk||"",cat:"",klas:"",sel:null,preset:false})} className={btn+"w-full !py-2.5 !px-2 text-xs sm:text-sm bg-violet-700 hover:bg-violet-800 text-white flex items-center justify-center gap-1 whitespace-nowrap"}><Icon n="plus" s={14}/>Plg Endcustomer</button></div>
    <button type="button" onClick={()=>setFoto({cat:"Rumah",blks:plgBlk?[plgBlk]:[],grp:"",newGrp:"",klas:"",text:"",rows:[],busy:"",err:""})} className={btn+"w-full !py-2.5 !px-3 bg-white border border-slate-300 text-slate-900 flex items-center justify-center gap-1.5"}><Icon n="plus" s={15}/>Tambah Plg dari Foto</button>
    {(()=>{const pl=list.filter(c=>!c.inst),ak=pl.filter(c=>isCustActiveOn(c,date)).length,gs=new Set(list.filter(c=>GRPC[c.cats[0]]&&c.grp).map(c=>c.cats[0]+"|"+c.block+"|"+c.grp)).size,stL={aktif:"Aktif",semua:"Semua status",nonaktif:"Nonaktif"}[plgSt];
     return<div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2"><div className="text-[11px] font-semibold text-slate-600">{[plgBlk||"Semua hari",plgCat||"Semua potensi",stL].join(" · ")}</div><div className="text-sm font-extrabold text-slate-900 tabular-nums">{plgCat&&GRPC[plgCat]?gs+" "+GRPC[plgCat].n+" · ":""}{pl.length} plg{plgSt==="semua"&&<span className="text-[11px] font-semibold text-slate-600 ml-1.5">({ak} aktif · {pl.length-ak} nonaktif)</span>}</div></div>})()}
    <input value={plgQ} onChange={e=>setPlgQ(e.target.value)} placeholder="Cari nama, jalan, desa, sekolah..." className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-red-600"/>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
     <select value={plgBlk} onChange={e=>setPlgBlk(e.target.value)} className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white text-slate-900"><option value="">Semua hari</option>{SLOTS.map(o=><option key={o}>{o}</option>)}</select>
     <select value={plgCat} onChange={e=>setPlgCat(e.target.value)} className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white text-slate-900"><option value="">Semua potensi</option>{CATS.map(o=><option key={o}>{o}</option>)}</select>
     <select value={plgSt} onChange={e=>setPlgSt(e.target.value)} className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white text-slate-900"><option value="aktif">Aktif</option><option value="semua">Semua status</option><option value="nonaktif">Nonaktif</option></select>
     <select value={plgGps} onChange={e=>setPlgGps(e.target.value)} className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white text-slate-900"><option value="">Semua GPS</option><option value="yes">Sudah GPS</option><option value="no">Belum GPS</option></select>
    </div>
   </div>
   <div className="space-y-1.5">
    {list.length===0?<div className={cardCls+" text-xs text-slate-600"}>Tidak ada pelanggan yang cocok dengan filter ini.</div>:
     (()=>{const gk=x=>x.cats[0]+"|"+x.block+"|"+x.grp,groups=new Map(),items=[];
      list.forEach(x=>{if(GRPC[x.cats[0]]&&x.grp){const k=gk(x);if(!groups.has(k)){const g={k,inst:null,kids:[],rep:x};groups.set(k,g);items.push({g})}const g=groups.get(k);if(x.inst)g.inst=x;else g.kids.push(x)}else items.push({c:x})});
      return items.slice(0,250).map(it=>{
       if(it.g){const g=it.g,ir=g.inst||S.customers.find(z=>z.inst&&gk(z)===g.k)||null,rep=ir||g.rep,all=S.customers.filter(z=>!z.inst&&gk(z)===g.k),gAct=S.customers.some(z=>gk(z)===g.k&&isCustActiveOn(z,date)),klas=(ir&&ir.klas)||rep.klas||"";
        return<div key={g.k} className="space-y-1.5"><div className="rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-2.5 flex items-center justify-between gap-2"><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 flex-wrap"><b className="text-sm text-violet-950">{rep.grp}</b><span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{rep.block}</span><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-800">{rep.cats[0]}{klas?" · "+klas:""}</span><span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 text-violet-800">{all.filter(z=>isCustActiveOn(z,date)).length} plg</span>{!gAct&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">Nonaktif</span>}</div>{ir&&<div className="text-[11px] text-slate-600 truncate mt-0.5">{ir.street} {ir.rt}/{ir.rw}{ir.no?" No."+ir.no:""}{ir.desa?" · "+ir.desa:""}</div>}</div><span className="flex gap-1.5 shrink-0">{ir&&<button type="button" onClick={()=>openForm({...ir,fromMenu:true})} title="Edit instansi" className="rounded-md bg-white border border-violet-300 text-violet-800 px-1.5 py-1 flex items-center active:scale-95"><Icon n="edit" s={14}/></button>}{gAct&&<button type="button" onClick={()=>plgIn(rep,true)} className="rounded-md bg-violet-700 text-white text-[11px] font-bold px-2 py-1 active:scale-95">+ Plg</button>}</span></div>
         {g.kids.length>0&&<div className="ml-3 pl-2 border-l-2 border-violet-200 space-y-1.5">{g.kids.map(m=>{const ma=isCustActiveOn(m,date);return<button key={m.id} type="button" onClick={()=>openForm({...m,fromMenu:true})} className={cardCls+" !p-2.5 w-full text-left flex items-center justify-between gap-2 active:scale-[0.99] "+(ma?"":"opacity-70")}><div className="min-w-0 flex-1"><b className="text-sm text-slate-900 truncate block">{m.name}</b><div className="text-[11px] text-slate-600 truncate">{m.jabatan?m.jabatan+" · ":""}{m.street} {m.rt}/{m.rw}{ma?"":" · Nonaktif"}</div></div><span className={"shrink-0 text-[10px] font-bold px-2 py-1 rounded-lg border "+(m.lat!=null?"bg-emerald-50 border-emerald-200 text-emerald-700":"bg-slate-50 border-slate-200 text-slate-600")}>{m.lat!=null?"GPS ✓":"Belum GPS"}</span></button>})}</div>}</div>}
       const c=it.c,act=isCustActiveOn(c,date),pend=!c.active&&act;
       return<div key={c.id} className="space-y-1.5"><button type="button" onClick={()=>openForm({...c,fromMenu:true})} className={cardCls+" !p-3 w-full text-left flex items-center justify-between gap-2.5 active:scale-[0.99] "+(act?"":"opacity-70")}>
       <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
         <b className="text-sm text-slate-900 truncate">{c.name}</b>
         <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{c.block}</span>
         <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-800">{c.cats.join(", ")}</span>
         {!act&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">Nonaktif</span>}
         {pend&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Off {ds(addDays(c.offDate,7))}</span>}
        </div>
        <div className="text-[11px] text-slate-600 truncate mt-0.5">{c.jabatan?c.jabatan+" · ":""}{c.street} {c.rt}/{c.rw} No.{c.no}{c.desa?" · "+c.desa:""}{c.kecamatan?" · Kec. "+c.kecamatan:""}</div>{c.ord&&P.some(p=>c.ord[p]>0)&&<div className="text-[11px] font-semibold text-amber-800 mt-0.5">Pesanan awal: {P.filter(p=>c.ord[p]>0).map(p=>p+" "+c.ord[p]).join(" · ")}</div>}
       </div>
       <span className={"shrink-0 text-[10px] font-bold px-2 py-1 rounded-lg border "+(c.lat!=null?"bg-emerald-50 border-emerald-200 text-emerald-700":"bg-slate-50 border-slate-200 text-slate-600")}>{c.lat!=null?"GPS ✓":"Belum GPS"}</span>
      </button></div>})})()}
    {list.length>250&&<div className="text-center text-xs text-slate-500 py-1">Menampilkan sebagian dari {list.length} pelanggan. Gunakan pencarian untuk menyaring lebih spesifik.</div>}
   </div>
  </div>};

 const RR=()=>{const kc={...KPDEF,...(S.kp||{})},[yy,mm0]=actYm.split("-").map(Number),nDay=new Date(yy,mm0,0).getDate(),isCur=actYm===today().slice(0,7),pEnd=isCur?today():actYm+"-"+String(nDay).padStart(2,"0"),
  WK=rrkWeeks(actYm,nDay),
  M=rrkSheet(S,kc,WK,pEnd),
  dlRr=()=>{try{const last=Math.min(nDay,+pEnd.slice(8)),b=kpXlsx(rrkSheet(S,kc,rrkWeeks(actYm,last),pEnd)),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="ReportRRK_"+((kc.area||"").split(" - ").pop().replace(/\W/g,""))+"_"+actYm.replace("-","")+".xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("File Excel RRK dibuat")}catch(e){say("Gagal membuat Excel: "+e.message,false)}};
  return<div className="space-y-3">
   <div className={cardCls+" !p-3 space-y-2.5"}>
    <div className="flex items-center gap-2"><div className="h-9 min-w-0 flex-1 border border-red-200 rounded-lg px-2.5 text-sm font-bold bg-red-50 text-red-700 flex items-center">{BLN[mm0-1]} {yy}</div>
     <button type="button" onClick={dlRr} className={btn+"flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white whitespace-nowrap !py-2"}><Icon n="download" s={16}/>Unduh .xlsx</button></div>
    <div className="text-[11px] text-slate-600 leading-snug">Realisasi sinkron langsung dengan Input BK. Jam kunjungan diambil dari isian Jam per potensi di Input BK. Semua minggu bulan ini tampil bertumpuk ke bawah. File Excel memuat semua minggu sampai {dmy(pEnd)}.</div></div>
   <div className={cardCls+" !p-2"}><SheetView M={M} cw={96}/></div></div>};

 const buildAll=()=>{const ym=actYm,[y,m]=ym.split("-").map(Number),nD=new Date(y,m,0).getDate(),pEnd=ym+"-"+String(nD).padStart(2,"0"),
   kc={...KPDEF,...(S.kp||{})},rk=rkBuild(S,ym),ev=evBuild(S,ym),
   evh=["TGL","HARI","PJL MGG LALU",...P.map(p=>"HARI INI "+p),"HARI INI ALL","AKM",...P.map(p=>"RT2 "+p),"RT2 ALL","PJL HARI INI","VS MGG LALU","RMH HARI","RMH AKM","RMH %","PLG","RB","RB %","PB PAGI","PB SORE","PB AKM","SAMPAH HARI","SAMPAH AKM","SAMPAH VS 900","BB HARI","BB %","BB AKM","BB AKM %"],
   pcv=x=>x==null?"":Math.round(x),
   evr=ev.map(e=>[e.n,e.hari,e.ml,...P.map(p=>e.v[p]),e.all,e.ak,...P.map(p=>e.rt[p]),e.rta,e.all,pcv(e.vs),e.rh,e.ra,pcv(e.rp),e.plg,e.rb,pcv(e.rbp),e.pbp,e.pbs,e.pa,e.sb,e.sa,e.sv9,e.bb,pcv(e.bbp),e.ba,pcv(e.bap)]);
  return{ym,y,m,sheets:[{n:"Real BK",M:realBkSheet(S,ym)},
      {n:"Report KP",M:kpBuild(S,ym)},{n:"RRK",M:rrkSheet(S,kc,rrkWeeks(ym,nD),pEnd)},{n:"Rekap",M:rkSheet(rk,kc,ym)},{n:"Evaluasi",M:tblSheet(evh,evr)}]}};
 const exportAll=async kind=>{try{const{ym,y,m,sheets}=buildAll();
   if(kind==="pdf"){say("Menyiapkan PDF…");const{jsPDF}=await loadPdfLib();const d=new jsPDF({orientation:"landscape",format:"a4"});
    sheets.forEach((sh,i)=>mToPdf(d,sh.M,"Buku Kunjung Yakult Lady · "+sh.n+" · "+BLN[m-1]+" "+y,i===0));
    d.save("BukuKunjung_"+ym.replace("-","")+".pdf");say("File PDF bulan "+BLN[m-1]+" "+y+" dibuat");return}
   const b=kpXlsx(sheets),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="BukuKunjung_"+ym.replace("-","")+".xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("File Excel bulan "+BLN[m-1]+" "+y+" dibuat")}catch(e){say("Gagal ekspor: "+e.message,false)}};
 const purgeYm=(n,ym)=>{
  const dropPrefix=obj=>{if(!obj)return;Object.keys(obj).forEach(k=>{if(k.startsWith(ym+"-"))delete obj[k]})};
  dropPrefix(n.days);dropPrefix(n.bd);dropPrefix(n.ev);dropPrefix(n.lhpd);dropPrefix(n.bdSkip);dropPrefix(n.bdAdd);if(n.bdDivEom)delete n.bdDivEom[ym];
  if(n.bdset)delete n.bdset[ym];
  if(n.pdms)Object.entries(n.pdms).forEach(([k,r])=>{const owner=((r&&r.toDate)||(r&&r.fromDate)||k).slice(0,7);if(owner===ym)delete n.pdms[k]});
 };
 const switchMonth=targetYm=>{
  if(!targetYm||targetYm===actYm)return;
  const[y,m]=actYm.split("-").map(Number),[ny,nm]=targetYm.split("-").map(Number);
  setAsk({t:`Pastikan data bulan ${BLN[m-1]} ${y} sudah di-export sebelum pindah ke ${BLN[nm-1]} ${ny}.`,okLabel:"Pindah Bulan",ok:()=>{
   upd(n=>{n.activeYm=targetYm});
   const d=TD.slice(0,7)===targetYm?TD:targetYm+"-"+String(new Date(ny,nm,0).getDate()).padStart(2,"0");
   setDate(d);say(`Bulan aktif pindah ke ${BLN[nm-1]} ${ny}`);
  }});
 };
 const dlBackup=()=>{try{const b=new Blob([JSON.stringify(bioFoto?{...S,bio:{...(S.bio||{}),foto:bioFoto}}:S)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="Backup_BukuKunjung_"+today()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);upd(n=>{n.lastBackup=Date.now()});say("File backup dibuat")}catch(e){say("Gagal backup: "+e.message,false)}},
  restore=e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!o||!Array.isArray(o.customers)||!o.days||typeof o.days!=="object"||Array.isArray(o.days)||!o.pdms||typeof o.pdms!=="object"||Array.isArray(o.pdms))throw new Error("format file tidak sesuai");setAsk({t:`Pulihkan seluruh data dari file ${f.name} (${o.customers.length} pelanggan, ${Object.keys(o.pdms).length} PDM, ${Object.keys(o.days).length} hari catatan)? Data di perangkat ini akan diganti dengan isi file backup.`,okLabel:"Pulihkan",ok:()=>{const nx=stripInstIb({...o,customers:JSON.parse(JSON.stringify(o.customers)),radV2:1,radius:o.radius||15});setS(nx);const d0=initActDate(nx);setDate(d0);setBkSel(false);say("Semua data berhasil dipulihkan")}})}catch(er){say("Gagal memulihkan: "+er.message,false)}};r.readAsText(f)},
  newMonth=()=>setAsk({t:"Yakin ingin menghapus seluruh data penjualan (BK, PDM, evaluasi, BD&Real, LHP, dan jejak GPS) bersih tanpa jejak? Data Biodata, Kompensasi & Laba, dan Daftar Pelanggan TETAP AMAN. Pastikan sudah Ekspor atau Backup (.json) terlebih dahulu.",confirmCheck:"Saya yakin ingin menghapus bersih semua data penjualan",okLabel:"Hapus Penjualan",ok:()=>{const nowYm=today().slice(0,7);upd(n=>{n.days={};n.pdms={};n.ev={};n.bd={};n.lhpd={};n.bdset={};n.bdSkip={};n.bdAdd={};n.bdDivEom={};n.activeYm=nowYm});setDate(TD);say("Seluruh data penjualan dihapus bersih tanpa jejak")}}),
  wipeCust=()=>setAsk({t:`PERINGATAN: Semua data pelanggan (${S.customers.length} pelanggan beserta titik GPS-nya) akan dihapus permanen! Data Biodata, Kompensasi & Laba, dan data penjualan tidak ikut dihapus. Pastikan sudah Backup (.json) terlebih dahulu.`,confirmWord:"HAPUS",okLabel:"Hapus Pelanggan",ok:()=>{upd(n=>{n.customers=[]});say("Semua data pelanggan dihapus")}});
 const Eks=()=>{const ym=actYm,[y,m]=ym.split("-").map(Number),nextYm=iso(new Date(y,m,1)).slice(0,7),[ny,nm]=nextYm.split("-").map(Number),kb=Math.round(JSON.stringify(S).length/1024),custEmpty=S.customers.length===0;
  const cfg=bdCfgOf(S),setCfg=p=>upd(n=>{n.bdCfg={...bdCfgOf(n),...p}});
  const skipCnt=Object.keys(S.bdSkip||{}).filter(k=>k.startsWith(ym+"-")).length,addCnt=Object.keys(S.bdAdd||{}).filter(k=>k.startsWith(ym+"-")).length,custCnt=skipCnt+addCnt;
  const manList=manualPdmList(S).filter(c=>((c.toDate||c.fromDate||c.key)+"").slice(0,7)===ym),manCnt=manList.length,manEnds=new Set(manList.map(c=>c.toDate));
  const resetAuto=()=>setAsk({t:`Hapus ${manCnt} periode manual lama di bulan ${BLN[m-1]} ${y}? Setelah itu BD&Real mengikuti hari kunjungan di atas. Data penjualan (BK) tidak hilang. Isian BB yang diketik di periode manual ikut hilang.`,okLabel:"Ya, ikuti jadwal",ok:()=>{upd(n=>{if(n.pdms)Object.entries(n.pdms).forEach(([k,r])=>{if(((r&&r.toDate)||(r&&r.fromDate)||k).slice(0,7)===ym)delete n.pdms[k]})});say("BD&Real sekarang mengikuti jadwal")}});
  const resetDates=()=>{upd(n=>{[n.bdSkip,n.bdAdd].forEach(o=>{if(o)Object.keys(o).forEach(k=>{if(k.startsWith(ym+"-"))delete o[k]})})});say("Pilihan tanggal bulan ini dikembalikan ke pola hari")};
  const togDate=d=>{if(manEnds.has(d))return say("Tanggal ini memakai periode manual lama. Tekan 'Pakai Jadwal Otomatis Lagi' untuk mengubahnya.",false);
   upd(n=>{const c=bdCfgOf(n),base=isDropDow(c,new Date(d+"T00:00:00").getDay()),want=!isSchedDropDate(n,d);n.bdSkip=n.bdSkip||{};n.bdAdd=n.bdAdd||{};delete n.bdSkip[d];delete n.bdAdd[d];if(want!==base){if(want)n.bdAdd[d]=true;else n.bdSkip[d]=true}})};
  const dim=new Date(y,m,0).getDate(),lead=(new Date(y,m-1,1).getDay()+6)%7,visitCnt=Array.from({length:dim},(_,i)=>ym+"-"+String(i+1).padStart(2,"0")).filter(d=>isSchedDropDate(S,d)).length;
  const isCustom=Array.isArray(cfg.days),modeLbl=isCustom?"Manual":cfg.mode==="center"?"Center":cfg.mode==="ganjil"?"Ganjil":"Genap";
  const edays=effDays(cfg);
  const cfgDesc="Hari kunjungan: "+([1,2,3,4,5,6,0].filter(x=>edays.includes(x)).map(x=>HARI[x]).join(", ")||"belum dipilih")+". "+(cfg.span==="pagi_sore"?"Periode dihitung dari Pagi sehari setelah kunjungan sebelumnya sampai Sore di hari kunjungan.":"Periode dihitung dari Sore di hari kunjungan sebelumnya sampai Pagi di hari kunjungan.");
  const savedSet=new Set();
  [S.days,S.bd,S.ev,S.lhpd].forEach(obj=>Object.keys(obj||{}).forEach(d=>{if(/^\d{4}-\d{2}/.test(d))savedSet.add(d.slice(0,7))}));
  Object.entries(S.pdms||{}).forEach(([k,r])=>{const oy=((r&&r.toDate)||(r&&r.fromDate)||k).slice(0,7);if(/^\d{4}-\d{2}$/.test(oy))savedSet.add(oy)});
  const savedMonths=[...savedSet].sort().reverse();
  return<div className="space-y-3">
   <div className={cardCls+" space-y-2.5"}>
    <div className="flex items-center justify-between gap-2"><div className="text-sm font-bold text-slate-900">Jadwal Kunjungan Saya</div><span className="text-[11px] font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-2 py-0.5">{modeLbl}</span></div>
    <p className="text-xs text-slate-600 leading-relaxed">Pilih pola awal (default DP Ganjil), lalu centang atau hilangkan centang tanggalnya di kalender sesuai hari kunjungan Ibu. Tabel BD&amp;Real terisi otomatis mengikuti tanggal yang dicentang.</p>
    <div className="space-y-1.5">
     <div className="text-[11px] font-bold text-slate-700">1. Pilih pola</div>
     <div className="grid grid-cols-3 gap-1.5">
      {[["ganjil","DP Ganjil","Sen · Rab · Jum"],["genap","DP Genap","Sel · Kam · Sab"],["center","Center","Tiap hari Sen–Sab"]].map(([k,t,sub])=>{const on=!isCustom&&cfg.mode===k;
       return<button key={k} type="button" onClick={()=>setCfg({mode:k,days:null})} className={"rounded-xl border px-2 py-2 text-center transition-colors active:scale-[0.98] "+(on?"bg-red-700 border-red-700 text-white shadow-sm":"bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100")}>
        <div className="text-xs font-bold leading-tight">{t}</div>
        <div className={"text-[10px] mt-0.5 "+(on?"text-red-100":"text-slate-500")}>{sub}</div>
       </button>})}
     </div>
    </div>
    <div className="space-y-1.5">
     <div className="text-[11px] font-bold text-slate-700">2. Pilih urutan sesi</div>
     <div className="grid grid-cols-2 gap-1.5">
      {[["sore_pagi","Sore → Pagi","Mulai dari Sore, selesai di Pagi"],["pagi_sore","Pagi → Sore","Mulai dari Pagi, selesai di Sore"]].map(([k,t,sub])=>{const on=cfg.span===k;
       return<button key={k} type="button" onClick={()=>setCfg({span:k})} className={"rounded-xl border px-2.5 py-2 text-left transition-colors active:scale-[0.98] "+(on?"bg-slate-900 border-slate-900 text-white shadow-sm":"bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100")}>
        <div className="text-xs font-bold leading-tight">{t}</div>
        <div className={"text-[10px] mt-0.5 "+(on?"text-slate-300":"text-slate-500")}>{sub}</div>
       </button>})}
     </div>
    </div>
    <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-2 text-[11px] text-sky-950 leading-relaxed">{cfgDesc}</div>
    <div className="space-y-1.5">
     <div className="flex items-center justify-between gap-2"><div className="text-[11px] font-bold text-slate-700">3. Centang tanggal kunjungan · {BLN[m-1]} {y}</div><span className="text-[11px] font-bold text-red-700">{visitCnt} hari kunjungan</span></div>
     <div className="grid grid-cols-7 gap-1 text-center">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(h=><div key={h} className={"text-[10px] font-bold "+(h==="Min"?"text-red-600":"text-slate-500")}>{h}</div>)}
      {Array.from({length:lead},(_,i)=><div key={"b"+i}/>)}
      {Array.from({length:dim},(_,i)=>{const d=ym+"-"+String(i+1).padStart(2,"0"),on=isSchedDropDate(S,d),man=manEnds.has(d),custom=!!((S.bdSkip||{})[d]||(S.bdAdd||{})[d]);
       return<button key={d} type="button" onClick={()=>togDate(d)} aria-label={"Tanggal "+d+(on?" kunjungan":" libur")} className={"h-10 rounded-lg border text-xs font-bold tabular-nums leading-tight transition-colors active:scale-95 "+(on?"bg-red-700 border-red-700 text-white":"bg-white border-slate-200 text-slate-700")+(custom?" ring-2 ring-amber-400":"")+(man&&!on?" !bg-emerald-50 !border-emerald-300":"")}>{i+1}<span className="block text-[10px] leading-none">{on?"✓":"\u00a0"}</span></button>})}
     </div>
     <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600"><span><b className="text-red-700">✓</b> kunjungan</span><span><b className="text-slate-400">□</b> libur</span><span><b className="text-amber-500">◻</b> diubah manual</span></div>
    </div>
    {custCnt>0&&<div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-950"><span>Ada <b>{custCnt}</b> tanggal yang Ibu ubah manual bulan ini.</span><button type="button" onClick={resetDates} className="font-bold underline text-amber-900 shrink-0">Kembalikan ke pola</button></div>}
    {manCnt>0&&<div className="rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-2 space-y-1.5"><div className="text-[11px] text-amber-950 leading-relaxed">Bulan ini ada <b>{manCnt}</b> periode manual lama (dari ikon pensil sebelumnya). Periode ini <b>tidak ikut berubah</b> kalau jadwal diganti.</div><button type="button" onClick={resetAuto} className={btn+"w-full bg-amber-600 hover:bg-amber-700 text-white !py-2"}>Pakai Jadwal Otomatis Lagi</button></div>}
   </div>
   <div className={cardCls+" space-y-2.5 !border-red-200 bg-red-50/40"}>
    <div className="flex items-center justify-between gap-2"><div className="text-sm font-bold text-slate-900">Ganti Bulan</div><span className="text-xs font-bold text-red-700 bg-white border border-red-200 rounded-lg px-2.5 py-1">{BLN[m-1]} {y}</span></div>
    <p className="text-xs text-slate-700 leading-relaxed">Aplikasi tetap di bulan ini sampai Ibu menekan tombol merah di bawah. Sebelum pindah, unduh laporan bulan ini dulu.</p>
    <div className="flex flex-col sm:flex-row gap-2">
     <input type="month" value={actYm} onChange={e=>e.target.value&&e.target.value!==actYm&&switchMonth(e.target.value)} className="h-10 sm:w-44 border border-slate-300 rounded-lg px-2.5 text-sm font-semibold bg-white text-slate-900"/>
     <button type="button" onClick={()=>switchMonth(nextYm)} className={btn+"flex-1 bg-red-700 hover:bg-red-800 text-white flex items-center justify-center gap-1.5"}>Mulai Bulan {BLN[nm-1]} {ny} →</button>
    </div>
   </div>
   <div className={cardCls+" space-y-2"}><div className="text-sm font-bold text-slate-900">Unduh Laporan Bulan {BLN[m-1]} {y}</div>
    <div className="text-xs text-slate-700 leading-relaxed">Pilih Excel atau PDF. Isinya semua laporan bulan {BLN[m-1]} {y}: Real BK, Report KP, RRK, Rekap, dan Evaluasi.</div></div>
   <div className="grid grid-cols-2 gap-2.5"><button onClick={()=>exportAll("xlsx")} className={btn+"flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white"}><Icon n="download" s={16}/>Excel (.xlsx)</button><button onClick={()=>exportAll("pdf")} className={btn+"flex items-center justify-center gap-2 bg-red-700 hover:bg-red-800 text-white"}><Icon n="download" s={16}/>PDF</button></div>
   {savedMonths.length>0&&<div className={cardCls+" space-y-2"}>
    <div className="text-sm font-bold text-slate-900">Data Bulan Lama ({savedMonths.length} bulan)</div>
    <p className="text-xs text-slate-600 leading-relaxed">Data bulan lama dipakai untuk perbandingan <b>vs Bulan Lalu</b>. Kalau HP mulai penuh atau lambat, hapus bulan yang sudah diunduh laporannya.</p>
    <div className="space-y-1.5">{savedMonths.map(ym0=>{const[yy0,mm0]=ym0.split("-").map(Number),isAct=ym0===actYm,bot0=bdBuild(S,ym0,false).tv;
     return<div key={ym0} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <div className="min-w-0"><b className="text-slate-900">{BLN[mm0-1]} {yy0}</b>{isAct&&<span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">Aktif</span>}<div className="text-[11px] text-slate-600 tabular-nums">Akm {fmt(bot0)} botol</div></div>
      <div className="flex items-center gap-1.5 shrink-0">
       {!isAct&&<button type="button" onClick={()=>switchMonth(ym0)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold">Lihat</button>}
       <button type="button" onClick={()=>setAsk({t:`Pastikan laporan bulan ${BLN[mm0-1]} ${yy0} sudah diunduh. Seluruh data penjualan bulan itu akan dihapus dan tidak bisa dikembalikan. Lanjut?`,confirmCheck:"Ya, saya mengerti, hapus bulan ini",okLabel:"Hapus Bulan",ok:()=>{upd(n=>purgeYm(n,ym0));say(`Data ${BLN[mm0-1]} ${yy0} sudah dihapus`)}})} className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold">Hapus</button>
      </div>
     </div>})}</div>
   </div>}
   <div className={cardCls+" space-y-2"}><div className="text-sm font-bold text-slate-900">Simpan Cadangan Data</div>
    <div className="text-xs text-slate-700 leading-relaxed">Simpan semua data Ibu ke satu file (.json). Gunakan ini kalau mau ganti HP atau jaga-jaga HP rusak/hilang. Untuk memasukkan lagi, tekan Pulihkan.</div>
    <div className="grid grid-cols-2 gap-2.5"><button onClick={dlBackup} className={btn+"flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white"}><Icon n="download" s={16}/>Simpan Cadangan</button>
     <label className={btn+"flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 cursor-pointer"}>Pulihkan Cadangan<input type="file" accept=".json,application/json,text/plain" onChange={restore} className="hidden"/></label></div>
    <p className="text-[11px] text-slate-600 leading-relaxed pt-0.5">Penyimpanan lokal: {fmt(kb)} KB / ±5.000 KB · Offline: <b className={swReady?"text-emerald-700":"text-amber-700"}>{swReady?"Siap tanpa sinyal":"Menyiapkan..."}</b> · {S.lastBackup?"Backup terakhir: "+tgl(iso(new Date(S.lastBackup)))+" "+jam(S.lastBackup):"Belum pernah backup (.json)."}</p></div>
   <div className={cardCls+" space-y-2 !border-red-200"}><div className="text-sm font-bold text-red-800">Hapus Data (Hati-hati)</div>
    <div className="text-xs text-slate-700 leading-relaxed">Data yang dihapus tidak bisa dikembalikan. Unduh laporan dan simpan cadangan dulu. Tombol merah menghapus semua data penjualan (BK, evaluasi, BD&amp;Real, LHP, jejak GPS). Profil, Kompensasi, dan daftar Pelanggan tetap aman.</div>
    <button onClick={newMonth} className={btn+"w-full bg-red-700 hover:bg-red-800 text-white"}>Hapus Semua Data Penjualan</button>
    <button disabled={custEmpty} onClick={wipeCust} className={btn+"w-full bg-white hover:bg-red-50 text-red-700 border border-red-300 disabled:opacity-40"}>Hapus Daftar Pelanggan ({S.customers.length} plg)</button></div>
   {JossCard()}
   {PF("komp")}
  </div>};

 const NAV=[["Beranda","home","Dashboard","Dashboard"],["PDM","box","Input PDM","Input PDM"],["BK","book","Edit BK","Edit BK"],["RB","bkbuku","BK","BK"],["Real","sasaran","Breakdown dan Realisasi","BD&Real"],["KP","papan","Report KP","KP"],["RRK","rute","Realisasi Kunjungan (RRK)","RRK"],["Eval","nilai","Evaluasi Harian","Evaluasi"],["Lap","rekap","Rekap","Rekap"],["Plg","users","Daftar Pelanggan","Pelanggan"],["Peta","map","Peta dan Rute","Peta"],["Eks","sliders","Pengaturan","Pengaturan"],["PK","book","Product Knowledge","PK"]],cur=NAV.find(n=>n[0]===pg),tab=wide,GRP=[["Kerja Harian",0,5],["Laporan",5,9],["Lainnya",9,13]],HID=["PDM","BK"];
 const F=(k,v)=>setForm({...form,[k]:v});

 const fotoRead=async f=>{if(!f)return;setFoto(p=>p&&{...p,busy:"Menyiapkan foto…",err:""});
  try{const pg=pr=>setFoto(p=>p&&{...p,busy:"Membaca foto… "+Math.round(pr*100)+"%"}),V=ocrVocab(S.customers),g=!!GRPC[foto.cat],
    parse=r=>{const tbl=ocrTableRows(r.words,V),lay=tbl||ocrLayoutRows(r.words,V),base=lay&&lay.length?lay:ocrTextRows(r.text);return{r,tbl,lay,base}},
    score=o=>(g?o.base.filter(x=>String(x.name||"").trim().length>=2).length:ocrRowsGood(o.base,V))*100000+o.base.reduce((a,x)=>a+String(x.name||"").length+(g?0:String(x.addr||"").length),0);
   let o=parse(await ocrRead(f,pg)),note="";
   // Cara kedua: foto diperbesar dan dibuat hitam-putih (nama di kotak abu-abu / layar redup sering terlewat di cara biasa)
   if(!o.tbl){setFoto(p=>p&&{...p,busy:"Membaca ulang foto (mode kontras)…"});
    try{const o2=parse(await ocrRead(f,pg,true,true));if(score(o2)>score(o)){o=o2;note="Foto dibaca ulang dengan mode kontras karena cara biasa kurang lengkap. Periksa daftarnya."}}catch(e){}}
   let{r,tbl,lay,base}=o;
   // Cadangan: kalau hasil masih mencurigakan (alamat kosong / tertukar / menyatu dengan nama), baca dari isi teks
   if(!g&&!tbl&&ocrSuspicious(base,V)){
    let c=ocrContentRows(r.words,V);
    if(!c||ocrRowsGood(c,V)<(c?c.length:0)*0.8){try{const r2=await ocrRead(f,pg,true),c2=ocrContentRows(r2.words,V);if(c2&&ocrRowsGood(c2,V)>ocrRowsGood(c,V))c=c2}catch(e){}}
    if(c&&ocrRowsGood(c,V)>ocrRowsGood(base,V)){lay=c;base=c;note="Tata letak foto tidak dikenal, jadi nama dan alamat dibaca dari isi teksnya. Periksa baris yang berwarna kuning."}}
   const cleanAd=a=>{const t=String(a||"").trim();if(!t)return "";if(ocrNoise(t))return "";return(ocrLooksAddr(t,V)||/\d/.test(t)||t.split(/\s+/).length>=2)?t:""},
    seen=new Set(),rows=ocrLearnApply(base.map(x=>({...x,addr:g?"":cleanAd(x.addr)}))).map(x=>({...x,n0:x.name,a0:x.addr})).filter(x=>{const k=ocrL(x.name)+"|"+ocrL(x.addr);if(seen.has(k))return false;seen.add(k);return true}),tx=lay&&lay.length?lay.map(x=>{const a=g?"":cleanAd(x.addr);return a?x.name+" | "+a:x.name}).join("\n"):r.text.trim();
   setFoto(p=>p&&{...p,busy:"",note,err:rows.length?"":"Tidak ada nama yang terbaca. Coba foto lebih terang dan lurus, atau ketik daftarnya di kolom teks.",text:(p.text?p.text+"\n":"")+tx,rows:[...p.rows,...rows]})}
  catch(e){setFoto(p=>p&&{...p,busy:"",err:"Foto gagal dibaca. Pastikan internet aktif (pertama kali perlu mengunduh data bahasa), atau ketik/tempel daftarnya di kolom teks."})}};
 const fr=(id,patch)=>setFoto(p=>({...p,rows:p.rows.map(r=>r.id===id?{...r,...patch}:r)}));
 const fotoGl=(c,bl)=>{const m=new Map();S.customers.forEach(x=>{if(x.cats[0]!==c||!bl.includes(x.block)||!x.grp)return;const k=x.grp.trim().toLowerCase();if(!m.has(k))m.set(k,{name:x.grp,act:false});if(isCustActiveOn(x,date))m.get(k).act=true});return[...m.values()].filter(x=>x.act)};
 const fotoSave=()=>{const c=foto.cat,g=GRPC[c],rs=foto.rows.filter(r=>r.name.trim()),bl=SLOTS.filter(h=>(foto.blks||[]).includes(h));
  if(!bl.length)return say("Centang minimal satu hari dulu",false);
  const ge=foto.grp||(g&&!fotoGl(c,foto.blks||[]).length?"__new":"");let gn="";if(g){gn=(ge==="__new"?foto.newGrp:ge||"").trim().toUpperCase();if(!gn)return say(ge==="__new"?"Isi nama "+g.n+" baru dulu":"Pilih atau isi nama "+g.n+" dulu",false)}
  if(!rs.length)return say("Belum ada nama plg",false);
  const nf={street:(foto.newStreet||"").trim().toUpperCase(),no:(foto.newNo||"").trim().toUpperCase(),rt:(foto.newRt||"").trim(),rw:(foto.newRw||"").trim(),desa:(foto.newDesa||"").trim().toUpperCase(),kecamatan:(foto.newKec||"").trim().toUpperCase(),kota:(foto.newKota||"").trim().toUpperCase(),lat:foto.lat==null?null:foto.lat,lng:foto.lng==null?null:foto.lng},hasNf=ge==="__new"&&!!(nf.street||nf.no||nf.rt||nf.rw||nf.desa||nf.kecamatan||nf.kota||nf.lat!=null);
  const recs=[],all=[...S.customers],low=x=>(x||"").trim().toLowerCase(),base={street:"",desa:"",kecamatan:"",kota:"",rt:"",rw:"",no:"",lat:null,lng:null,active:true,offDate:null,pbDate:null,pbType:null},
   uid=()=>"c"+Date.now()+"_"+Math.random().toString(36).slice(2,8),add=r=>{recs.push(r);all.push(r)};let skip=0,ni=0,np=0;
  bl.forEach(bk=>{let rep=null;
   if(g){rep=all.find(x=>x.cats[0]===c&&x.block===bk&&low(x.grp)===low(gn));
    if(!rep){const src=all.find(x=>x.inst&&x.cats[0]===c&&low(x.grp)===low(gn)),lc=src?{street:src.street||"",desa:src.desa||"",kecamatan:src.kecamatan||"",kota:src.kota||"",rt:src.rt||"",rw:src.rw||"",no:src.no||"",lat:src.lat==null?null:src.lat,lng:src.lng==null?null:src.lng}:{};
     rep={...base,...lc,...(hasNf&&!src?nf:{}),id:uid(),name:gn,cats:[c],block:bk,grp:gn,klas:foto.klas||(src&&src.klas)||"",jabatan:"",inst:true};add(rep);ni++}}
   const loc=rep?{street:rep.street||"",desa:rep.desa||"",kecamatan:rep.kecamatan||"",kota:rep.kota||"",rt:rep.rt||"",rw:rep.rw||"",no:rep.no||"",lat:rep.lat==null?null:rep.lat,lng:rep.lng==null?null:rep.lng}:null;
   rs.forEach(r=>{const nm=r.name.trim().toUpperCase(),gg=g?(rep.grp||gn):"";
    if(all.some(x=>!x.inst&&x.cats[0]===c&&x.block===bk&&low(x.name)===low(nm)&&low(x.grp)===low(gg))){skip++;return}
    const ad=g?null:ocrAddr(r.addr);
    add({...base,...(g?loc:{street:ad.street,rt:ad.rt,rw:ad.rw,kecamatan:ad.kecamatan}),id:uid(),name:nm,cats:[c],block:bk,grp:gg,klas:g?(rep.klas||foto.klas||""):"",jabatan:g?(r.jab||"").trim():""});np++})});
  if(!np){return say(ni?"Instansi dibuat, tapi semua nama sudah ada":"Semua nama sudah ada, tidak ada yang ditambah",false)}
  upd(n=>{recs.forEach(r=>n.customers.push(JSON.parse(JSON.stringify(r))))});
  ocrLearnSave(rs);setFoto(null);say(`${np} plg ${c} ditambah ke ${bl.length>1?bl.length+" hari ("+bl.join(", ")+")":bl[0]}${g?" · "+gn:""}${ni?` (${ni} instansi baru)`:""}${skip?` · ${skip} sudah ada, dilewati`:""}`)};
 const renderFoto=()=>{if(!foto)return null;const c=foto.cat,g=GRPC[c],sel="border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white text-slate-900",ip="border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white text-slate-900 min-w-0",bt="rounded-lg py-2.5 text-sm font-bold text-center active:scale-[0.98] ",
   gm=new Map();if(g)S.customers.forEach(x=>{if(x.cats[0]!==c||!(foto.blks||[]).includes(x.block)||!x.grp)return;const k=x.grp.trim().toLowerCase();if(!gm.has(k))gm.set(k,{name:x.grp,n:0,act:false});const o=gm.get(k);if(!x.inst)o.n++;if(isCustActiveOn(x,date))o.act=true});
  const gl=[...gm.values()].filter(x=>x.act).sort((a,b)=>a.name.localeCompare(b.name)),ge=foto.grp||(g&&(foto.blks||[]).length&&!gl.length?"__new":"");
  return<div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center"><div className="bg-white rounded-t-2xl sm:rounded-2xl p-4 w-full max-w-md sm:max-w-lg max-h-[92vh] overflow-y-auto space-y-3">
   <div className="flex items-center justify-between border-b border-slate-200 pb-2.5"><b className="text-base text-slate-900">Tambah Plg dari Foto</b><button type="button" onClick={()=>{stopGeo();setGeoBusy(false);setGeoStat("");setFoto(null)}} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Batal</button></div>
   <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2"><div className="text-xs font-bold text-slate-900">1. Masuk ke mana?</div>
    <div className="grid grid-cols-2 gap-1.5"><select value={c} onChange={e=>setFoto({...foto,cat:e.target.value,grp:"",newGrp:"",klas:""})} className={sel}>{CATS.map(k=><option key={k}>{k}</option>)}</select><div className="text-[11px] font-semibold text-slate-700 flex items-center">Potensi dipilih di kiri</div></div>
    <div className="space-y-1"><div className="flex items-center justify-between"><span className="text-[11px] font-semibold text-slate-700">Centang hari ({(foto.blks||[]).length} dipilih)</span><span className="flex gap-2 text-[11px] font-bold text-violet-800"><button type="button" onClick={()=>setFoto({...foto,blks:[...SLOTS],grp:"",newGrp:""})}>Semua</button><button type="button" onClick={()=>setFoto({...foto,blks:[],grp:"",newGrp:""})}>Kosongkan</button></span></div>
     <div className="grid grid-cols-2 gap-1.5">{SLOTS.map(h=>{const on=(foto.blks||[]).includes(h);return<label key={h} className={"flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer "+(on?"bg-violet-50 border-violet-400 text-violet-900":"bg-white border-slate-300 text-slate-800")}><input type="checkbox" checked={on} onChange={()=>setFoto({...foto,blks:on?foto.blks.filter(x=>x!==h):[...(foto.blks||[]),h],grp:"",newGrp:""})} className="accent-violet-700"/>{h}</label>})}</div></div>
    {g&&<><select value={ge} onChange={e=>setFoto({...foto,grp:e.target.value})} className={sel+" w-full"}><option value="">{(foto.blks||[]).length?"Pilih "+g.n:"Centang hari dulu"}</option>{gl.map(x=><option key={x.name} value={x.name}>{x.name} · {x.n} plg</option>)}<option value="__new">+ {g.n} baru…</option></select>
     {ge==="__new"&&<><div className="grid grid-cols-2 gap-1.5"><input value={foto.newGrp} onChange={e=>setFoto({...foto,newGrp:e.target.value.toUpperCase()})} placeholder={"Nama "+g.n+" baru"} className={ip}/><select value={foto.klas} onChange={e=>setFoto({...foto,klas:e.target.value})} className={sel}><option value="">Klasifikasi</option>{KLS[c].map(k=><option key={k}>{k}</option>)}</select></div>
      <div className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-2">
       <div className="flex items-center justify-between gap-2"><div className="min-w-0">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5"><Icon n="pin" s={14}/>Titik GPS &amp; Jalan Otomatis</div>
        {foto.lat!=null?<div className="text-[11px] text-emerald-700 font-medium mt-0.5 tabular-nums">Titik tersimpan: {foto.lat.toFixed(5)}, {foto.lng.toFixed(5)}{foto.gpsAcc!=null?` (±${foto.gpsAcc} m)`:""}</div>:<div className="text-[11px] text-slate-600 mt-0.5">Klik GPS di lokasi {g.n} agar titik presisi &amp; jalan terisi otomatis, atau isi manual.</div>}
        {foto.lat!=null&&foto.gpsAcc!=null&&foto.gpsAcc>20&&!geoBusy&&<div className="text-[11px] text-amber-800 mt-0.5">Akurasi masih ±{foto.gpsAcc} m. Coba ke area terbuka lalu klik Perbarui Titik GPS.</div>}
       </div>
       {foto.lat!=null&&!geoBusy&&<button type="button" onClick={()=>setFoto(p=>({...p,lat:null,lng:null,gpsAcc:null}))} className="shrink-0 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">Hapus titik</button>}</div>
       <div className="flex gap-2">
        <button type="button" disabled={geoBusy} onClick={()=>grabLocForForm("foto")} className={btn+"flex-1 flex items-center justify-center gap-2 border "+(foto.lat!=null?"bg-emerald-700 hover:bg-emerald-800 border-emerald-700 text-white":"bg-red-700 hover:bg-red-800 border-red-700 text-white")+" disabled:opacity-60 !py-2"}><Icon n="pin" s={16}/>{geoBusy?"Kalibrasi GPS...":(foto.lat!=null?"Perbarui Titik GPS & Jalan":"Ambil Titik GPS & Jalan Otomatis")}</button>
        {geoBusy&&geoRef.current.best&&<button type="button" onClick={()=>finishGeo(geoRef.current.best)} className="shrink-0 rounded-lg px-2.5 py-2 text-xs font-bold bg-slate-800 text-white">Pakai (±{Math.round(geoRef.current.best.acc)}m)</button>}</div>
       {geoBusy&&geoStat&&<div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">{geoStat}</div>}
       {geoBusy&&foto.lat==null&&<div className="rounded-lg border border-slate-200 bg-white px-3 py-4 text-center text-xs text-slate-600">Menunggu sinyal GPS untuk menampilkan mini map...</div>}
       {foto.lat!=null&&foto.lng!=null&&<MiniMap lat={foto.lat} lng={foto.lng} acc={foto.gpsAcc} info={{street:foto.newStreet,no:foto.newNo,rt:foto.newRt,rw:foto.newRw,desa:foto.newDesa,kecamatan:foto.newKec,kota:foto.newKota,ts:foto.gpsAt}} onPick={(lt,lg)=>{if(!geoBusy)setFoto(p=>!p?p:{...p,lat:lt,lng:lg,gpsAcc:null,gpsAt:Date.now()})}}/>}
       <input value={foto.newStreet||""} onChange={e=>setFoto({...foto,newStreet:e.target.value.toUpperCase()})} placeholder={"Jalan / alamat "+g.n+" (otomatis dari GPS, bisa diubah)"} className={ip+" w-full"}/>
       <div className="grid grid-cols-4 gap-1.5"><input value={foto.newRt||""} onChange={e=>setFoto({...foto,newRt:e.target.value})} placeholder="RT" className={ip}/><input value={foto.newRw||""} onChange={e=>setFoto({...foto,newRw:e.target.value})} placeholder="RW" className={ip}/><input value={foto.newDesa||""} onChange={e=>setFoto({...foto,newDesa:e.target.value.toUpperCase()})} placeholder="Desa" className={ip+" col-span-2"}/></div>
       <input value={foto.newKec||""} onChange={e=>setFoto({...foto,newKec:e.target.value.toUpperCase()})} placeholder="Kecamatan" className={ip+" w-full"}/></div>
     </>}
     <div className="text-[11px] text-slate-600">{ge==="__new"?"Belum ada "+g.n+" di hari ini, jadi isi nama dan alamatnya. Plg mengikuti alamat "+g.n+".":"Klik nama "+g.n+" di atas. Alamat plg mengikuti alamat "+g.n+", tidak dibaca dari foto."}</div></>}
    {!g&&<div className="text-[11px] text-slate-600">Foto dibaca nama dan alamatnya.</div>}</div>
   <div className="text-xs font-bold text-slate-900">2. Foto daftar nama{g?"":" dan alamat"}</div>
   <div className="grid grid-cols-2 gap-2"><label className={bt+"bg-violet-700 text-white cursor-pointer"}>Ambil Foto<input type="file" accept="image/*" capture="environment" className="hidden" onChange={e=>{const f=e.target.files&&e.target.files[0];e.target.value="";fotoRead(f)}}/></label><label className={bt+"bg-white border border-violet-300 text-violet-900 cursor-pointer"}>Pilih dari Galeri<input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files&&e.target.files[0];e.target.value="";fotoRead(f)}}/></label></div>
   {foto.busy&&<div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-900">{foto.busy}</div>}
   {foto.err&&<div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-900">{foto.err}</div>}
   <label className="text-xs font-semibold text-slate-700 block">Teks hasil baca (boleh diperbaiki, diketik, atau ditempel; satu baris satu plg)<textarea value={foto.text} rows={5} onChange={e=>{const v=e.target.value;setFoto(p=>({...p,text:v}))}} placeholder={"Contoh:\nBu Yesi | Jl. Sentot 2/8\nPak Suroso | Jl. Sentot Prawirodirjo"} className={ip+" mt-1 w-full font-mono text-xs"}/></label>
   <button type="button" onClick={()=>setFoto(p=>({...p,rows:ocrTextRows(p.text),err:""}))} className={bt+"w-full bg-slate-900 text-white"}>Baca teks jadi daftar plg</button>
   {foto.rows.length>0&&<div className="space-y-2"><div className="text-xs font-bold text-slate-900">3. {foto.rows.length} nama terdeteksi. Periksa dulu:</div>
    {foto.note&&<div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-900">{foto.note}</div>}
    {foto.rows.map(r=><div key={r.id} className={"rounded-xl border p-2.5 space-y-1.5 "+(!r.name.trim()?"border-rose-300 bg-rose-50/50":(r.warn&&!g&&!r.addr.trim())?"border-amber-300 bg-amber-50":"border-slate-200 bg-slate-50")}>
     <div className="flex items-center gap-1.5"><input value={r.name} onChange={e=>fr(r.id,{name:e.target.value.toUpperCase()})} placeholder="Nama plg" className={ip+" flex-1 font-semibold"}/><button type="button" onClick={()=>setFoto(p=>({...p,rows:p.rows.filter(x=>x.id!==r.id)}))} className="shrink-0 rounded-lg bg-white border border-rose-300 text-rose-700 text-xs font-bold px-2.5 py-2 active:scale-95">✕</button></div>
     {g?<input value={r.jab} onChange={e=>fr(r.id,{jab:e.target.value})} placeholder="Jabatan (boleh kosong)" className={ip+" w-full"}/>:<input value={r.addr} onChange={e=>fr(r.id,{addr:e.target.value.toUpperCase()})} placeholder="Alamat" className={ip+" w-full"}/>}
    </div>)}
    <button type="button" onClick={fotoSave} className={bt+"w-full bg-red-700 text-white sticky bottom-0"}>Simpan {foto.rows.filter(r=>r.name.trim()).length} plg ke {c}{(foto.blks||[]).length?" · "+((foto.blks||[]).length>1?foto.blks.length+" hari":foto.blks[0]):""}</button></div>}
  </div></div>};
 const openRealImp=()=>setRealImp({fileName:"",busy:"",err:"",parsed:null,forceId:false,mode:"overwrite",addCust:true,fallbackDate:date,fallbackBlock:rbh,showRows:false});
 const readYlmPaste=txt=>{
  const t=(typeof txt==="string"?txt:(realImp&&realImp.pasteText))||"";
  if(!t.trim())return setRealImp(p=>p&&{...p,err:"Tempel dulu teks hasil salinan dari halaman Realisasi YL."});
  try{
   const res=parseYlmPaste(t);
   if(!res.rows.length)return setRealImp(p=>p&&{...p,busy:"",parsed:null,err:"Tidak ada baris penjualan yang terbaca. Pastikan yang ditempel adalah salinan halaman Realisasi YL (ada bagian Rumah / Toko / Pelanggan Baru)."});
   const c=res.ylm.ctx;
   setRealImp(p=>p&&{...p,busy:"",err:"",fileName:"Tempel dari Yakult"+(c.block?" · "+c.block:""),parsed:res,fallbackDate:c.date||p.fallbackDate||date,fallbackBlock:c.block||p.fallbackBlock||rbh,mode:"overwrite",addCust:true});
  }catch(e){setRealImp(p=>p&&{...p,err:"Gagal membaca teks: "+(e&&e.message?e.message:"format tidak dikenal.")})}
 };
 const ylmSig=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return s.length+":"+(h>>>0).toString(36)};
 // Kiriman satu klik dari bookmark "Kirim ke BK" di ylm2: alamat BK/#ylm=<teks>
 useEffect(()=>{
  const run=fromHash=>{
   try{
    const h=String(window.location.hash||"");
    if(h.indexOf("#ylm=")!==0)return;
    const t=decodeURIComponent(h.slice(5));
    try{window.history.replaceState(null,"",window.location.pathname+window.location.search)}catch(e){}
    if(!t.trim())return;
    const sig=ylmSig(t);
    if(!fromHash){
     let nav="";try{const e=performance.getEntriesByType&&performance.getEntriesByType("navigation");nav=(e&&e[0]&&e[0].type)||""}catch(e){}
     const legNav=typeof performance!=="undefined"&&performance.navigation&&(performance.navigation.type===1||performance.navigation.type===2);
     let seen="";try{seen=sessionStorage.getItem("bk_ylm_seen")||""}catch(e){}
     if(nav==="reload"||nav==="back_forward"||legNav||seen===sig)return;
    }
    try{sessionStorage.setItem("bk_ylm_seen",sig)}catch(e){}
    const res=parseYlmPaste(t);
    const base={fileName:"",busy:"",err:"",parsed:null,forceId:false,mode:"overwrite",addCust:true,fallbackDate:date,fallbackBlock:rbh,showRows:false,pasteText:t,ylmSig:sig};
    if(!res.rows.length){setRealImp({...base,err:"Data dari ylm2 diterima, tapi tidak ada baris penjualan yang terbaca."});return}
    const c=res.ylm.ctx;
    setRealImp({...base,fileName:"Kiriman dari Yakult"+(c.block?" · "+c.block:""),parsed:res,fallbackDate:c.date||date,fallbackBlock:c.block||rbh});
   }catch(e){setRealImp({fileName:"",busy:"",err:"Gagal membaca kiriman dari ylm2: "+(e&&e.message?e.message:"format tidak dikenal."),parsed:null,forceId:false,mode:"overwrite",addCust:true,fallbackDate:date,fallbackBlock:rbh,showRows:false})}
  };
  run(false);
  const onHash=()=>run(true);
  window.addEventListener("hashchange",onHash);
  return()=>window.removeEventListener("hashchange",onHash);
 },[]);
 const handleRealFile=async f=>{
  if(!f)return;
  const nm=String(f.name||""),ext=nm.includes(".")?nm.split(".").pop().toLowerCase():"",mime=(f.type||"").toLowerCase();
  const isPdf=ext==="pdf"||mime==="application/pdf";
  const isExcel=["xlsx","xls","csv"].includes(ext)||mime.includes("spreadsheet")||mime.includes("excel")||mime==="text/csv";
  if(!isPdf&&!isExcel){
   setRealImp(p=>p&&{...p,fileName:nm||"File",busy:"",err:"Format file tidak didukung. Pilih file .pdf, .xlsx, .xls, atau .csv."});
   return;
  }
  setRealImp(p=>p&&{...p,fileName:nm||(isPdf?"document.pdf":"spreadsheet.xlsx"),busy:isPdf?"Memuat file PDF...":"Membaca file Excel...",err:"",parsed:null});
  try{
   const buf=await f.arrayBuffer();
   const res=isPdf
    ?await parseRealPdfBuffer(buf,(pn,tot)=>setRealImp(p=>p&&{...p,busy:`Membaca PDF halaman ${pn} / ${tot}...`}))
    :await parseRealExcelBuffer(buf);
   if(!res||!res.rows||!res.rows.length){
    setRealImp(p=>p&&{...p,busy:"",err:isPdf?"Tidak ada data kunjungan yang terbaca dari PDF. Pastikan PDF adalah file asli (bukan hasil scan/foto).":"Tidak ada data pelanggan atau transaksi yang dikenali dari file Excel/CSV."});
    return;
   }
   const firstDate=res.rows.find(r=>r.date)?.date||date;
   const firstBlock=res.rows.find(r=>r.block)?.block||rbh;
   setRealImp(p=>p&&{...p,busy:"",err:"",parsed:res,fallbackDate:firstDate,fallbackBlock:firstBlock});
  }catch(e){
   setRealImp(p=>p&&{...p,busy:"",err:"Gagal membaca file: "+(e&&e.message?e.message:"format tidak dikenal.")});
  }
 };
 const applyRealImp=()=>{
  if(!realImp||!realImp.parsed||!realImp.parsed.rows.length)return;
  const{parsed,mode,addCust,fallbackDate,fallbackBlock}=realImp;
  const fbD=fallbackDate||date;
  const fbB=fallbackBlock||(HARI[new Date(fbD+"T00:00:00").getDay()]+" Pagi");
  const nowYm=TD.slice(0,7),plan=planImport(S,parsed.rows,fbD,nowYm),idc=checkIdentity(S.kp,parsed.meta||{});
  if(idc.status==="mismatch"&&!realImp.forceId)return say("Nama YL di file tidak cocok dengan data lama. Centang konfirmasi, atau pilih file yang sesuai.",false);
  if(!plan.keep.length)return say("Semua data di file berada di luar batas 2 bulan sebelum/sesudah bulan ini, jadi tidak disimpan.",false);
  const parsedK=plan.keep.length===parsed.rows.length?parsed:{...parsed,rows:plan.keep};
  const goneYm=[...monthsWithData(S).filter(x=>!inWindow(x,nowYm)),...plan.overflow];
  let addedCust=0,addedInst=0,savedTx=0,savedIb=0,totBot=0,pbCount=0;
  const sessSet=new Set();
  const touched=[];
  upd(n=>{
   const r=applyRealRows(n,{parsed:parsedK,mode,addCust,fbD,fbB});
   addedCust=r.addedCust;addedInst=r.addedInst;savedTx=r.savedTx;savedIb=r.savedIb;totBot=r.totBot;pbCount=r.pbCount;
   r.sessSet.forEach(x=>sessSet.add(x));r.touched.forEach(x=>touched.push(x));
   const m=(parsed&&parsed.meta)||{};
   if(m.nama||m.kode||m.staff||m.area||m.tku||m.cabang){
    const curKp=n.kp||{};
    const nextKp={...KPDEF,...curKp};
    if(idc.status==="mismatch"){nextKp.nama="";nextKp.kode="";nextKp.staff="-";nextKp.delivery=""}
    if(!n.kp&&m.nama&&m.nama.toUpperCase()!==KPDEF.nama){
     if(!m.kode)nextKp.kode="";
     if(!m.cabang)nextKp.cabang="";
     if(!m.staff)nextKp.staff="-";
     nextKp.delivery="";
    }
    ["nama","kode","staff","area","tku","cabang"].forEach(k=>{
     if(m[k]&&String(m[k]).trim())nextKp[k]=String(m[k]).trim();
    });
    n.kp=nextKp;
   }
   pruneRetention(n,nowYm,purgeYm);
  });
  const firstSess=touched[0];
  let impNote="";
  if(firstSess){
   setRbh(firstSess.b);
   const impYm=firstSess.d.slice(0,7);
   if(impYm!==actYm){const[iy,im]=impYm.split("-").map(Number);setRbYm(impYm);impNote=` (data ${BLS[im-1]} ${iy} tersimpan di bulannya, lihat di menu BK)`}
  }
  if(plan.drop.length)impNote+=` · ${plan.drop.length} baris di luar batas 2 bulan tidak disimpan`;
  if(goneYm.length)impNote+=` · ${goneYm.map(x=>BLS[+x.slice(5)-1]+" "+x.slice(0,4)).join(", ")} dihapus otomatis`;
  setRealImp(null);
  say(`Realisasi tersimpan (${sessSet.size} sesi, ${fmt(totBot)} botol${pbCount?`, ${pbCount} PB`:""}${addedCust?`, +${addedCust} plg baru`:""}${addedInst?`, +${addedInst} instansi`:""}${savedIb?`, ${savedIb} IB`:""}${savedTx?` · ${savedTx} tx plg`:""})${impNote}`);
 };
 const renderRealImp=()=>{if(!realImp)return null;
  const{fileName,busy,err,parsed,mode,addCust,fallbackDate,fallbackBlock,showRows}=realImp;
  const rows=parsed?parsed.rows:[];
  const needsFallback=rows.some(r=>!r.date||!r.block);
  const fbD=fallbackDate||date,fbB=fallbackBlock||(HARI[new Date(fbD+"T00:00:00").getDay()]+" Pagi");
  const tot=z(),sessMap=new Map(),tempUsed=new Map();
  let matchCount=0,newCount=0,ibCount=0,pbCount=0;
  const previewRows=rows.map(r=>{
   P.forEach(p=>{tot[p]+=r.tx[p]||0});
   if(r.pb&&r.tot>0)pbCount++;
   const d=r.date||fbD,b=r.block||fbB,se=b.split(" ")[1]||"Pagi",sk0=d+"|"+se;
   if(!sessMap.has(sk0))sessMap.set(sk0,{d,b,tot:0,cnt:0});
   const sm=sessMap.get(sk0);sm.tot+=r.tot;sm.cnt++;
   if(r.cat==="IB"){ibCount++;return{...r,effDate:d,effBlock:b,kind:"IB"}}
   if(!tempUsed.has(sk0))tempUsed.set(sk0,new Set());
   const uSet=tempUsed.get(sk0);
   const hit=findImpCust(S.customers,r,b,uSet);
   if(hit){uSet.add(hit.id);matchCount++;return{...r,effDate:d,effBlock:b,kind:"match"}}
   newCount++;
   return{...r,effDate:d,effBlock:b,kind:"new"};
  });
  const totAll=sum(tot);
  const sessList=[...sessMap.values()].sort((a,b)=>a.d.localeCompare(b.d));
  const impMonths=[...new Set(sessList.map(s=>s.d.slice(0,7)))];
  const sc="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-semibold bg-white text-slate-900";
  const nowYm=TD.slice(0,7),plan=planImport(S,rows,fbD,nowYm),idc=checkIdentity(S.kp,(parsed&&parsed.meta)||{}),ymL=x=>/^\d{4}-\d{2}$/.test(x)?BLS[+x.slice(5)-1]+" "+x.slice(0,4):"tanggal tak dikenal",
   goneYm=[...monthsWithData(S).filter(x=>!inWindow(x,nowYm)),...plan.overflow],totKeep=plan.keep.reduce((a,r)=>a+(r.tot||0),0),blocked=(idc.status==="mismatch"&&!realImp.forceId)||(!!parsed&&plan.keep.length===0);
  return<div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center"><div className="bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl p-4 w-full max-w-md sm:max-w-lg max-h-[92vh] overflow-y-auto space-y-3">
   <div className="flex items-center justify-between border-b border-slate-200 pb-2.5"><b className="text-base text-slate-900">Upload PDF / Excel Realisasi BK</b><button type="button" onClick={()=>setRealImp(null)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Batal</button></div>
   <label className="block rounded-xl border-2 border-dashed border-red-300 bg-red-50/50 hover:bg-red-50 px-3.5 py-4 text-center cursor-pointer active:scale-[0.99] transition-transform">
    <div className="flex items-center justify-center gap-2 text-sm font-bold text-red-800"><Icon n="upload" s={18}/>{fileName?fileName:"Pilih File PDF / Excel (.pdf, .xlsx, .xls, .csv)"}</div>
    <div className="text-[11px] text-slate-600 mt-1">Mendukung Report Daftar Kunjungan Yakult (PDF/Excel), Excel Real BK aplikasi, atau tabel Excel/CSV</div>
    <input type="file" accept=".pdf,.xlsx,.xls,.csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" className="hidden" onChange={e=>{const f=e.target.files&&e.target.files[0];e.target.value="";handleRealFile(f)}}/>
   </label>
   {busy&&<div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-900">{busy}</div>}
   {err&&<div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs font-semibold text-rose-900 leading-relaxed">{err}</div>}
   <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-3 space-y-2">
    <div className="text-xs font-bold text-amber-900">Atau tempel langsung dari Yakult (ylm2)</div>
    <div className="text-[11px] text-slate-700 leading-relaxed">Di halaman Realisasi YL, salin isi satu sesi (Rumah, Toko, Pelanggan Baru, rekap). Tulis baris pertama <b>Sesi: Senin Pagi 23 November 2026</b> supaya hari, sesi, dan tanggalnya terbaca. Pelanggan Baru otomatis jadi PB di BK (Refresh jadi PB-R).</div>
    <textarea value={realImp.pasteText||""} rows={4} onChange={e=>{const v=e.target.value;setRealImp(p=>p&&{...p,pasteText:v})}} placeholder={"Sesi: Senin Pagi 23 November 2026\n## Rumah\nSON PAK | JL NUSA INDAH ... | 0,0,10,0 | N\n..."} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white text-slate-900 font-mono"/>
    <button type="button" onClick={()=>{try{navigator.clipboard.readText().then(v=>{setRealImp(p=>p&&{...p,pasteText:v});readYlmPaste(v)}).catch(()=>setRealImp(p=>p&&{...p,err:"Clipboard tidak bisa dibaca. Tempel manual di kotak di bawah, lalu ketuk Baca teks dari Yakult."}))}catch(e){setRealImp(p=>p&&{...p,err:"Clipboard tidak bisa dibaca di perangkat ini. Tempel manual di kotak di bawah."})}}} className="w-full h-10 rounded-lg bg-slate-900 text-white text-xs font-bold">Tempel dari clipboard (satu ketukan)</button>
    <button type="button" onClick={readYlmPaste} className="w-full h-10 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">Baca teks dari Yakult</button>
   </div>
   {parsed&&rows.length>0&&<div className="space-y-3">
    {parsed.ylm&&<div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs space-y-1 text-amber-950">
     <div className="font-bold">Dibaca dari teks Yakult</div>
     <div>{pbCount>0?<span><b>{pbCount}</b> Pelanggan Baru akan masuk sebagai PB di BK. </span>:null}{parsed.ylm.dropInst>0?<span>{parsed.ylm.dropInst} tempat Pasar/Sekolah/Kantor tanpa penjualan tidak dibuat sebagai pelanggan. </span>:null}</div>
     {(parsed.jam||[]).length>0&&<div className="text-[11px]">Jam dari rekap: {parsed.jam.map(j=>j.cat+" "+(j.a||"?")+"–"+(j.b||"?")).join(", ")} (masuk ke kolom Jam di BK; total rekap tidak dihitung).</div>}
     {parsed.ylm.allocated.map((a,i)=><div key={i} className="text-[11px]">Rekap {a.cat} ({a.tot} btl) tidak punya rincian per tempat, jadi dicatat di <b>{a.nama}</b>. Boleh dipindah di BK.</div>)}
     {parsed.ylm.check.length>0&&<div className="font-semibold text-rose-800">Cek: {parsed.ylm.check.join("; ")}</div>}
     {parsed.ylm.notes.map((x,i)=><div key={i} className="text-[11px]">{x}</div>)}
    </div>}
    {(parsed.meta.nama||parsed.meta.area||parsed.meta.tku||parsed.meta.cabang||parsed.meta.kode||parsed.meta.periode)&&<div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs space-y-0.5">
     {parsed.meta.nama&&<div><span className="text-slate-600">Yakult Lady:</span> <b className="text-slate-900">{parsed.meta.nama}</b>{parsed.meta.kode&&<span className="text-slate-600"> ({parsed.meta.kode})</span>}</div>}
     {parsed.meta.tku&&<div><span className="text-slate-600">TKU:</span> <b className="text-slate-900">{parsed.meta.tku}</b></div>}
     {parsed.meta.area&&<div><span className="text-slate-600">Area:</span> <b className="text-slate-900">{parsed.meta.area}</b></div>}
     {parsed.meta.cabang&&<div><span className="text-slate-600">Cabang:</span> <b className="text-slate-900">{parsed.meta.cabang}</b></div>}
     {parsed.meta.periode&&<div><span className="text-slate-600">Periode:</span> <b className="text-slate-900">{parsed.meta.periode}</b></div>}
     {(parsed.meta.nama||parsed.meta.area||parsed.meta.tku)&&<div className="text-[10.5px] text-emerald-700 font-medium pt-0.5">Otomatis mengisi Profil YL saat disimpan (tetap bisa diubah manual lewat Edit biodata di Dashboard).</div>}
    </div>}
    {idc.status==="mismatch"&&<div className="rounded-xl bg-rose-50 border-2 border-rose-300 px-3 py-2.5 text-xs space-y-1.5"><div className="font-bold text-rose-900">⚠ Nama Yakult Lady tidak cocok</div><div className="text-rose-900 leading-relaxed">Data lama atas nama <b>{idc.old.nama||"-"}</b>{idc.old.kode&&<> ({idc.old.kode})</>}.<br/>File baru atas nama <b>{idc.neu.nama||"-"}</b>{idc.neu.kode&&<> ({idc.neu.kode})</>}.</div><div className="text-rose-800">File hanya bisa disimpan bila nama atau kode YL sama dengan data yang sudah ada.</div><label className="flex items-start gap-2 rounded-lg bg-white border border-rose-300 p-2 font-semibold text-rose-900 cursor-pointer"><input type="checkbox" checked={!!realImp.forceId} onChange={e=>setRealImp({...realImp,forceId:e.target.checked})} className="mt-0.5 shrink-0 accent-red-700"/><span>File ini memang milik YL baru. Ganti identitas dan lanjutkan (data bisa bercampur dengan data lama).</span></label></div>}
    {idc.status==="ok"&&<div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] font-semibold text-emerald-900">✓ Nama YL cocok dengan data tersimpan{idc.neu.nama?" ("+idc.neu.nama+")":""}.</div>}
    {idc.status==="unknown"&&<div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-900">File ini tidak memuat nama/kode YL, jadi kecocokannya tidak bisa dicek.</div>}
    {plan.drop.length>0&&<div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] text-amber-950 leading-relaxed"><b>{plan.drop.length} baris tidak akan disimpan</b> ({Object.entries(plan.dropByYm).map(([k,c])=>ymL(k)+": "+c).join(", ")}) karena lebih dari 2 bulan sebelum/sesudah bulan ini. Batas simpan: {ymL(plan.win.min)} s/d {ymL(plan.win.max)}.</div>}
    {(goneYm.length>0||plan.full)&&<div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] text-amber-950 leading-relaxed space-y-1.5"><div>{goneYm.length>0?<><b>Penyimpanan penuh (maks. 5 bulan).</b> Data {goneYm.map(ymL).join(", ")} akan <b>terhapus otomatis</b> saat file ini disimpan.</>:<><b>Penyimpanan BK sudah penuh (5 bulan).</b> Bulan terlama akan terhapus otomatis bila nanti ada bulan baru.</>} Simpan dulu sebagian bulan sebagai PDF atau Excel.</div><button type="button" onClick={()=>{setRealImp(null);setPg("Eks")}} className="rounded-md bg-amber-600 text-white font-bold px-2.5 py-1 active:scale-95">Ekspor PDF/Excel dulu</button></div>}
    <div className="grid grid-cols-5 gap-1.5">{P.map(p=><div key={p} className="rounded-lg bg-slate-50 border border-slate-200 py-1.5 text-center"><div className="text-[10px] font-bold" style={{color:PC[p]}}>{p}</div><div className="text-sm font-extrabold tabular-nums text-slate-900">{fmt(tot[p])}</div></div>)}
     <div className="rounded-lg bg-red-50 border border-red-200 py-1.5 text-center"><div className="text-[10px] font-bold text-red-800">Total</div><div className="text-sm font-extrabold tabular-nums text-red-900">{fmt(totAll)}</div></div>
    </div>
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1.5">
     <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">{rows.length} baris</span>
      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">{matchCount} plg cocok</span>
      {newCount>0&&<span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900">{newCount} plg baru</span>}
      {pbCount>0&&<span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900">{pbCount} PB</span>}
      {ibCount>0&&<span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900">{ibCount} IB</span>}
     </div>
     <div className="flex flex-wrap gap-1">{sessList.map(s=><span key={s.d+s.b} className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 tabular-nums">{ds(s.d)} · {s.b} ({fmt(s.tot)} btl)</span>)}</div>
     {impMonths.length>1&&<div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">File ini mencakup <b>{impMonths.map(x=>{const[yy,mm]=x.split("-").map(Number);return BLS[mm-1]+" "+yy}).join(" & ")}</b>. Data tiap tanggal otomatis masuk ke bulan kalendernya masing-masing.</div>}
    </div>
    {needsFallback&&<div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 space-y-2">
     <div className="text-[11px] font-bold text-amber-900">Sebagian baris tidak memiliki tanggal/hari kunjung. Pilih target default:</div>
     <div className="grid grid-cols-2 gap-2">
      <input type="date" value={fbD} onChange={e=>e.target.value&&setRealImp({...realImp,fallbackDate:e.target.value})} className={sc}/>
      <select value={fbB} onChange={e=>setRealImp({...realImp,fallbackBlock:e.target.value})} className={sc}>{SLOTS.map(o=><option key={o} value={o}>{o}</option>)}</select>
     </div>
    </div>}
    <div className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs">
     <div className="font-bold text-slate-800">Cara masuk ke Realisasi BK:</div>
     <label className="flex items-start gap-2 cursor-pointer"><input type="radio" name="impMode" checked={mode==="overwrite"} onChange={()=>setRealImp({...realImp,mode:"overwrite"})} className="mt-0.5 accent-red-700"/><span><b>Timpa semua data di sesi yang ada di file</b> (seluruh data lama di tanggal &amp; sesi tersebut diganti total)</span></label>
     <label className="flex items-start gap-2 cursor-pointer"><input type="radio" name="impMode" checked={mode==="merge"} onChange={()=>setRealImp({...realImp,mode:"merge"})} className="mt-0.5 accent-red-700"/><span><b>Gabung dengan data yang sudah ada</b> (data lama dipertahankan, file menambah/menimpa per pelanggan)</span></label>
     {newCount>0&&<label className="flex items-start gap-2 pt-1 border-t border-slate-200 cursor-pointer"><input type="checkbox" checked={addCust} onChange={e=>setRealImp({...realImp,addCust:e.target.checked})} className="mt-0.5 accent-red-700"/><span>Otomatis tambahkan <b>{newCount} pelanggan baru</b> yang belum ada di daftar</span></label>}
    </div>
    <button type="button" onClick={()=>setRealImp({...realImp,showRows:!showRows})} className="w-full text-left text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
     <span>{showRows?"Sembunyikan rincian baris":"Lihat rincian baris ("+rows.length+")"}</span><span>{showRows?"▲":"▼"}</span>
    </button>
    {showRows&&<div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
     {previewRows.slice(0,250).map((r,i)=><div key={i} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
      <div className="min-w-0">
       <div className="font-bold text-slate-900 truncate">{r.cat==="IB"?"IB "+r.ibSrc:(r.grp?r.grp+" · ":"")+r.name}</div>
       <div className="text-[10.5px] text-slate-600 truncate">{r.cat} · {ds(r.effDate)} ({r.effBlock}){r.m?" · "+r.m:""}</div>
      </div>
      <div className="shrink-0 flex items-center gap-1.5">
       {r.pb&&r.tot>0&&<span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">{r.pbType==="refresh"?"PB-R":"PB"}</span>}
       <span className="tabular-nums font-bold text-slate-900">{r.tot>0?r.tot+" btl":(r.st||"–")}</span>
       <span className={"text-[9.5px] font-bold px-1.5 py-0.5 rounded "+(r.kind==="IB"?"bg-sky-100 text-sky-800":r.kind==="match"?"bg-emerald-100 text-emerald-800":"bg-amber-100 text-amber-900")}>{r.kind==="IB"?"IB":r.kind==="match"?"Ada":"Baru"}</span>
      </div>
     </div>)}
     {previewRows.length>250&&<div className="px-3 py-2 text-[11px] text-slate-500 text-center">Menampilkan 250 dari {previewRows.length} baris pertama</div>}
    </div>}
    <div className="text-[11px] text-slate-600 leading-relaxed">Transaksi langsung masuk ke <b>Realisasi BK</b> (BD&amp;Real, KP, Rekap, Evaluasi, RRK, dan Profil YL ikut terisi otomatis).</div>
    <button type="button" disabled={blocked} onClick={applyRealImp} className={btn+"w-full bg-red-700 hover:bg-red-800 text-white sticky bottom-0 disabled:opacity-40"}>Simpan ke Realisasi BK ({fmt(totKeep)} btl{plan.drop.length?" · "+plan.drop.length+" baris dilewati":""})</button>
   </div>}
  </div></div>};
 const renderEpick=()=>{if(!epick)return null;
  const gk=x=>x.cats[0]+"|"+x.block+"|"+x.grp,gm=new Map();
  S.customers.forEach(x=>{if(!GRPC[x.cats[0]]||!x.grp)return;const k=gk(x);if(!gm.has(k))gm.set(k,{k,name:x.grp,cat:x.cats[0],block:x.block,klas:"",rep:x,inst:null,kids:[],act:false});const g=gm.get(k);if(x.inst){g.inst=x;g.rep=x}else g.kids.push(x);if(x.klas&&!g.klas)g.klas=x.klas;if(isCustActiveOn(x,date))g.act=true});
  const all=[...gm.values()].filter(g=>g.act&&(!epick.blk||g.block===epick.blk)),cnt=k=>all.filter(g=>g.cat===k).length,
   qq=(epick.q||"").toLowerCase(),sel=epick.sel?gm.get(epick.sel):null,
   insts=epick.cat?all.filter(g=>g.cat===epick.cat&&(!epick.klas||g.klas===epick.klas)&&(!qq||g.name.toLowerCase().includes(qq))).sort((a,b)=>a.name.localeCompare(b.name)):[],
   lbl=epick.cat?GRPC[epick.cat].n:"",
   back=()=>setEpick(sel?{...epick,sel:null}:!epick.cat?{...epick,blk:""}:{...epick,cat:"",klas:"",q:""}),
   chip=(on)=>"rounded-lg px-3 py-1.5 text-xs font-semibold border "+(on?"bg-violet-700 border-violet-700 text-white":"bg-white border-violet-300 text-violet-900");
  return<div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center"><div className="bg-white rounded-t-2xl sm:rounded-2xl p-4 w-full max-w-md sm:max-w-lg max-h-[92vh] overflow-y-auto space-y-3">
   <div className="flex items-center justify-between border-b border-slate-200 pb-2.5"><div className="flex items-center gap-2 min-w-0">{((epick.blk||epick.cat)&&!epick.preset||sel)&&<button type="button" onClick={back} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg">◀</button>}<b className="text-base text-slate-900 truncate">Tambah Plg Endcustomer{epick.blk?" · "+epick.blk:""}{epick.cat?" · "+epick.cat:""}</b></div><button type="button" onClick={()=>setEpick(null)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Batal</button></div>
   {!epick.blk?<><div className="text-xs font-semibold text-violet-950">Pilih hari kunjungan (plg baru hanya masuk ke hari ini):</div><div className="grid grid-cols-2 gap-2">{SLOTS.map(h=><button key={h} type="button" onClick={()=>setEpick({...epick,blk:h,cat:"",klas:"",q:"",sel:null})} className="rounded-xl border border-violet-300 bg-violet-50 px-3 py-2.5 text-sm font-bold text-violet-900 active:scale-[0.98]">{h}</button>)}</div></>
   :!epick.cat?<><div className="text-xs font-semibold text-violet-950">Pilih potensi:</div><div className="grid grid-cols-2 gap-2">{["Pasar","Sekolah","Kantor","Ruko"].map(k=><button key={k} type="button" onClick={()=>setEpick({...epick,cat:k,klas:"",q:"",sel:null})} className="rounded-xl border border-violet-300 bg-violet-50 px-3 py-3 text-left active:scale-[0.98]"><div className="text-sm font-bold text-violet-900">{k}</div><div className="text-[11px] text-slate-600">{cnt(k)} {GRPC[k].n}</div></button>)}</div></>
   :sel?<><div className="rounded-xl bg-violet-50 border border-violet-200 px-3 py-2"><div className="text-sm font-bold text-violet-950">{sel.name}</div><div className="text-[11px] text-slate-600">{sel.cat}{sel.klas?" · "+sel.klas:""} · {sel.block}</div></div>
     <div className="text-xs font-semibold text-violet-950">Pilih nama plg, atau tambah baru:</div>
     <div className="flex flex-col gap-1.5">{sel.kids.filter(m=>isCustActiveOn(m,date)).sort(custSort).map(m=><button key={m.id} type="button" onClick={()=>{setEpick(null);openForm({...m,fromMenu:epick.awal})}} className="w-full text-left rounded-lg border border-slate-300 bg-white px-2.5 py-2 active:scale-[0.99]"><div className="text-sm font-semibold text-slate-900 truncate">{m.name}</div><div className="text-[11px] text-slate-600 truncate">{m.jabatan||"Plg"}{m.street?" · "+m.street:""}</div></button>)}
      <button type="button" onClick={()=>{setEpick(null);plgIn(sel.rep,epick.awal)}} className="w-full rounded-lg bg-violet-700 text-white text-sm font-bold py-2.5 active:scale-[0.99]">+ Plg baru di {sel.name}</button></div></>
   :<><div className="space-y-1.5"><div className="text-xs font-semibold text-violet-950">Klasifikasi {lbl}:</div><div className="flex gap-1.5 flex-wrap"><button type="button" onClick={()=>setEpick({...epick,klas:""})} className={chip(!epick.klas)}>Semua</button>{KLS[epick.cat].map(k=><button key={k} type="button" onClick={()=>setEpick({...epick,klas:epick.klas===k?"":k})} className={chip(epick.klas===k)}>{k}</button>)}</div></div>
     <input value={epick.q||""} onChange={e=>setEpick({...epick,q:e.target.value})} placeholder={"Cari nama "+lbl+"..."} className="w-full h-9 border border-violet-300 rounded-lg px-2.5 text-sm bg-white text-slate-900"/>
     {insts.length===0?<div className="text-xs text-slate-700">Belum ada {lbl} terdaftar{epick.klas?" dengan klasifikasi "+epick.klas:""}{epick.blk?" di "+epick.blk:""}.</div>:<div className="flex flex-col gap-1.5">{insts.map(g=><button key={g.k} type="button" onClick={()=>setEpick({...epick,sel:g.k})} className="w-full text-left rounded-lg border border-violet-300 bg-white px-2.5 py-2 active:scale-[0.99]"><div className="text-sm font-semibold text-violet-900 truncate">{g.name}{g.klas?" · "+g.klas:""}</div><div className="text-[11px] text-slate-600 truncate">{g.block} · {g.kids.filter(m=>isCustActiveOn(m,date)).length} plg</div></button>)}</div>}
     <button type="button" onClick={()=>{const bk=epick.blk,ct=epick.cat,kl=epick.klas||"",aw=!!epick.awal;setEpick(null);openForm({id:"c"+Date.now(),name:"",cats:[ct],block:bk,street:"",desa:"",kecamatan:"",kota:"",rt:"",rw:"",no:"",lat:null,lng:null,active:true,inst:true,klas:kl,isAwal:aw,fromMenu:aw})}} className="w-full rounded-lg border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-900 text-sm font-bold py-2.5 active:scale-[0.99]">+ Tambah {lbl} baru di {epick.blk}</button></>}
  </div></div>};
 const renderCustModal=()=>{if(!form)return null;
  const isEdit=S.customers.some(c=>c.id===form.id),gc=GRPC[form.cats[0]],instMode=!!gc&&!!(form.inst||(!isEdit&&!form.member)),pick=!!form.pickInst&&!form.member,
   wilMap=new Map(),
   normC=c=>cleanCity(c).replace(/^Jember$/i,"Kab. Jember"),
   addW=(d,k,c)=>{const dd=cleanWil(d),kk=cleanWil(k),cc=normC(c);if(!dd||(!kk&&!cc))return;const key=[dd,kk,cc].map(x=>x.toLowerCase().trim()).join("|");if(!wilMap.has(key))wilMap.set(key,{desa:dd,kecamatan:kk,kota:cc})};
  WILAYAH_ID.forEach(w=>addW(w.desa,w.kecamatan,w.kota));
  S.customers.forEach(c=>{if(c.desa)addW(c.desa,c.kecamatan,c.kota)});
  wilRes.forEach(w=>addW(w.desa,w.kecamatan,w.kota));
  const wilRaw=[...wilMap.values()],
   wilAll=wilRaw.filter(w=>w.kecamatan||!wilRaw.some(o=>o.desa.toLowerCase()===w.desa.toLowerCase()&&o.kecamatan)),
   qd=(form.desa||"").trim().toLowerCase(),
   exactPairs=qd?wilAll.filter(w=>w.desa.toLowerCase()===qd&&(w.kecamatan||w.kota)):[],
   partPairs=qd?wilAll.filter(w=>w.desa.toLowerCase().includes(qd)):wilAll.slice(0,18),
   sortedPairs=[...exactPairs,...partPairs.filter(w=>!exactPairs.includes(w))].slice(0,18),
   kecPairs=(exactPairs.length?exactPairs:partPairs).filter(w=>w.kecamatan||w.kota),
   matchedPair=kecPairs.some(w=>(!w.kecamatan||w.kecamatan.toLowerCase()===(form.kecamatan||"").trim().toLowerCase())&&(!w.kota||w.kota.toLowerCase()===(form.kota||"").trim().toLowerCase())),
   showKecPicker=kecPairs.length>1&&(kecPick||!matchedPair),
   kecOpts=[...new Set(kecPairs.map(w=>w.kecamatan).filter(Boolean))],
   kotaOpts=[...new Set((form.kecamatan?wilAll.filter(w=>w.kecamatan.toLowerCase()===form.kecamatan.toLowerCase()):kecPairs).map(w=>w.kota).filter(Boolean))],
   inp="mt-1 w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-red-600",
   ftx=form.tx||{...z(),m:"",pb:!isEdit},
   setFTx=patch=>F("tx",{...ftx,...patch}),
   pickDesa=w=>{setForm(f=>({...f,desa:w.desa,kecamatan:w.kecamatan||f.kecamatan,kota:w.kota||f.kota}));setDesaOpen(false);setKecPick(false)};
  return<div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center"><div className="bg-white rounded-t-2xl sm:rounded-2xl p-4 w-full max-w-md sm:max-w-lg max-h-[92vh] overflow-y-auto space-y-3">
   <div className="flex items-center justify-between border-b border-slate-200 pb-2.5"><b className="text-base text-slate-900">{isEdit?(instMode?"Edit "+gc.n:"Edit Pelanggan"):form.member?"Tambah Plg · "+gc.n:instMode?"Tambah "+gc.n+(form.isAwal?" (Awal)":" (PB Baru)"):form.isAwal?"Tambah Pelanggan Awal":"Tambah Pelanggan"}</b><button onClick={()=>{stopGeo();setForm(null)}} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Batal</button></div>
   {!isEdit&&form.isAwal&&<div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900 leading-relaxed"><b>Pelanggan Awal Area (Luar Kunjungan):</b> Untuk input pelanggan saat membuat area. Isi pesanan awal bila ada; tidak masuk penjualan dan tidak dihitung sebagai PB.</div>}

   {!form.member&&<div className="text-xs font-semibold text-slate-700">Pilih Potensi (pilih satu)<div className="flex gap-1.5 flex-wrap mt-1.5">{CATS.map(k=><button key={k} type="button" onClick={()=>{if(form.cats.length===1&&form.cats[0]===k)return;setForm({...form,cats:[k],grp:"",jabatan:"",klas:"",pickInst:false,pq:""})}} className={"rounded-lg px-3 py-1.5 text-xs font-semibold border "+(form.cats[0]===k?"bg-slate-900 border-slate-900 text-white":"bg-slate-50 border-slate-300 text-slate-800")}>{k}</button>)}</div></div>}


   {!pick&&<><label className="text-xs font-semibold text-slate-700 block">{form.member?"Nama Plg (end customer)":instMode?"Nama "+gc.n:"Nama Pelanggan"}<input value={form.name} placeholder={instMode?KLP[form.cats[0]]:"Contoh: Bu Siti Aminah"} onChange={e=>F("name",e.target.value)} className={inp}/></label>

   

   {KLS[form.cats[0]]&&!form.member&&<div className="space-y-1"><div className="text-xs font-semibold text-slate-700">Klasifikasi {KLN[form.cats[0]]}</div><div className="flex gap-1.5 flex-wrap">{KLS[form.cats[0]].map(k=><button key={k} type="button" onClick={()=>F("klas",form.klas===k?"":k)} className={"rounded-lg px-3 py-1.5 text-xs font-semibold border "+(form.klas===k?"bg-violet-700 border-violet-700 text-white":"bg-white border-violet-300 text-violet-900")}>{k}</button>)}</div></div>}

   </>}

   {pick?null:!form.member?<>

   <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
    <div className="flex items-center justify-between gap-2">
     <div className="min-w-0">
      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5"><Icon n="pin" s={14}/>Titik GPS &amp; Jalan Otomatis</div>
      {form.lat!=null?<div className="text-[11px] text-emerald-700 font-medium mt-0.5 tabular-nums">Titik tersimpan: {form.lat.toFixed(5)}, {form.lng.toFixed(5)}{form.gpsAcc!=null?` (±${form.gpsAcc} m)`:""}</div>:<div className="text-[11px] text-slate-600 mt-0.5">Klik GPS di lokasi agar titik presisi &amp; jalan terisi otomatis, atau isi manual.</div>}
      {form.lat!=null&&form.gpsAcc!=null&&form.gpsAcc>20&&!geoBusy&&<div className="text-[11px] text-amber-800 mt-0.5">Akurasi masih ±{form.gpsAcc} m. Jika di dalam rumah, coba ke depan teras lalu klik Perbarui Titik GPS.</div>}
     </div>
     {form.lat!=null&&!geoBusy&&<button type="button" onClick={()=>setForm(f=>({...f,lat:null,lng:null,gpsAcc:null}))} className="shrink-0 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">Hapus titik</button>}
    </div>
    <div className="flex gap-2">
     <button type="button" disabled={geoBusy} onClick={()=>grabLocForForm("form")} className={btn+"flex-1 flex items-center justify-center gap-2 border "+(form.lat!=null?"bg-emerald-700 hover:bg-emerald-800 border-emerald-700 text-white":"bg-red-700 hover:bg-red-800 border-red-700 text-white")+" disabled:opacity-60 !py-2"}>
      <Icon n="pin" s={16}/>{geoBusy?"Kalibrasi GPS...":(form.lat!=null?"Perbarui Titik GPS & Jalan":"Ambil Titik GPS & Jalan Otomatis")}
     </button>
     {geoBusy&&geoRef.current.best&&<button type="button" onClick={()=>finishGeo(geoRef.current.best)} className="shrink-0 rounded-lg px-2.5 py-2 text-xs font-bold bg-slate-800 text-white">Pakai (±{Math.round(geoRef.current.best.acc)}m)</button>}
    </div>
    {geoBusy&&geoStat&&<div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">{geoStat}</div>}
    {geoBusy&&form.lat==null&&<div className="rounded-lg border border-slate-200 bg-white px-3 py-4 text-center text-xs text-slate-600">Menunggu sinyal GPS untuk menampilkan mini map...</div>}
    {form.lat!=null&&form.lng!=null&&<MiniMap lat={form.lat} lng={form.lng} acc={form.gpsAcc} info={{street:form.street,no:form.no,rt:form.rt,rw:form.rw,desa:form.desa,kecamatan:form.kecamatan,kota:form.kota,ts:form.gpsAt}} onPick={(lt,lg)=>{if(!geoBusy)setForm(f=>!f?f:{...f,lat:lt,lng:lg,gpsAcc:null,gpsAt:Date.now()})}}/>}
    <label className="text-xs font-semibold text-slate-700 block">Jalan / Alamat (Otomatis dari GPS, bisa diubah manual — titik GPS tetap)
     <input value={form.street} placeholder="Jl. Mawar / Nama jalan besar terdekat" onChange={e=>F("street",e.target.value)} className={inp}/>
    </label>
   </div>

   <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
    <div className="flex items-center justify-between gap-2">
     <div className="text-xs font-bold text-slate-800">Wilayah (Pilih Desa → Kecamatan &amp; Kota)</div>
     {kecPairs.length>1&&<button type="button" onClick={()=>setKecPick(v=>!v)} className="text-[11px] font-semibold text-red-700 hover:underline">{showKecPicker?"Tutup daftar":"Ganti pilihan ("+kecPairs.length+")"}</button>}
    </div>
    <div className="relative">
     <label className="text-xs font-semibold text-slate-700 block">Desa / Kelurahan
      <input value={form.desa||""} placeholder="Ketik nama desa / kelurahan (misal: Sukorejo)" onFocus={()=>setDesaOpen(true)} onBlur={()=>setTimeout(()=>setDesaOpen(false),180)} onChange={e=>{const val=e.target.value;const lv=val.trim().toLowerCase();const ex=lv?wilAll.filter(w=>w.desa.toLowerCase()===lv&&(w.kecamatan||w.kota)):[];setForm(f=>({...f,desa:val,...(ex.length===1?{kecamatan:ex[0].kecamatan,kota:ex[0].kota}:{})}));setDesaOpen(true);setKecPick(false)}} className={inp}/>
     </label>
     {desaOpen&&sortedPairs.length>0&&<div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-300 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
      {sortedPairs.map((w,i)=><button key={i} type="button" onMouseDown={e=>{e.preventDefault();pickDesa(w)}} className="w-full text-left px-3 py-2 hover:bg-red-50 flex items-center justify-between gap-2 text-xs">
       <span className="font-bold text-slate-900">{w.desa}</span>
       <span className="text-slate-600 truncate">{[w.kecamatan?"Kec. "+w.kecamatan:"",w.kota].filter(Boolean).join(" · ")}</span>
      </button>)}
     </div>}
    </div>

    {qd.length>=2&&showKecPicker&&<div className="rounded-lg bg-white border border-slate-200 p-2 space-y-1">
     <div className="text-[11px] font-semibold text-slate-600">Pilih Kecamatan &amp; Kota yang sesuai untuk "{form.desa}":</div>
     <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
      {kecPairs.slice(0,12).map((w,i)=>{const active=(form.kecamatan||"").toLowerCase()===w.kecamatan.toLowerCase()&&(form.kota||"").toLowerCase()===w.kota.toLowerCase();
       return<button key={i} type="button" onClick={()=>pickDesa(w)} className={"text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 "+(active?"bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold":"bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800")}>
        <span className="truncate">{w.desa.toLowerCase()!==qd&&<b className="mr-1">{w.desa} ·</b>}Kec. {w.kecamatan||"-"}</span>
        <span className="shrink-0 font-semibold text-slate-700">{w.kota||"-"}</span>
       </button>})}
     </div>
    </div>}

    <div className="grid grid-cols-2 gap-2">
     <label className="text-xs font-semibold text-slate-700 block">Kecamatan
      <input list="kec-opts" value={form.kecamatan||""} placeholder="Kecamatan" onChange={e=>{const v=e.target.value;const m=wilAll.find(w=>(!qd||w.desa.toLowerCase()===qd)&&w.kecamatan.toLowerCase()===v.toLowerCase());setForm(f=>({...f,kecamatan:v,kota:m&&m.kota?m.kota:f.kota}))}} className={inp}/>
      <datalist id="kec-opts">{kecOpts.map(o=><option key={o} value={o}/>)}</datalist>
     </label>
     <label className="text-xs font-semibold text-slate-700 block">Kota / Kabupaten
      <input list="kota-opts" value={form.kota||""} placeholder="Kota / Kab." onChange={e=>F("kota",e.target.value)} className={inp}/>
      <datalist id="kota-opts">{kotaOpts.map(o=><option key={o} value={o}/>)}</datalist>
     </label>
    </div>

    <div className="grid grid-cols-3 gap-2">
     <label className="text-xs font-semibold text-slate-700 block">RT<input value={form.rt||""} placeholder="01" onChange={e=>F("rt",e.target.value)} className={inp}/></label>
     <label className="text-xs font-semibold text-slate-700 block">RW<input value={form.rw||""} placeholder="02" onChange={e=>F("rw",e.target.value)} className={inp}/></label>
     <label className="text-xs font-semibold text-slate-700 block">No. Rumah<input value={form.no||""} placeholder="No / Ket" onChange={e=>F("no",e.target.value)} className={inp}/></label>
    </div>
   </div>

   {isEdit?<Sel l="Hari & sesi (satu pelanggan hanya satu blok)" v={form.block} on={v=>F("block",v)} opts={SLOTS}/>:<div className="space-y-1"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-700">Hari & sesi (centang boleh lebih dari satu)</span><span className="flex gap-2 text-[11px] font-bold text-violet-800"><button type="button" onClick={()=>setForm({...form,extra:SLOTS.filter(x=>x!==form.block)})}>Semua</button><button type="button" onClick={()=>setForm({...form,extra:[]})}>Hanya satu</button></span></div>
    <div className="grid grid-cols-2 gap-1.5">{SLOTS.map(h=>{const cur=[form.block,...(form.extra||[])],on=cur.includes(h);return<label key={h} className={"flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer "+(on?"bg-violet-50 border-violet-400 text-violet-900":"bg-white border-slate-300 text-slate-800")}><input type="checkbox" checked={on} onChange={()=>{const nx=on?cur.filter(x=>x!==h):[...cur,h];if(!nx.length)return;const m=nx.includes(form.block)?form.block:nx[0];setForm({...form,block:m,extra:nx.filter(x=>x!==m)})}} className="accent-violet-700"/>{h}</label>})}</div>
    {(form.extra||[]).length>0&&<div className="text-[11px] text-slate-600">Transaksi awal (kalau diisi) masuk ke {form.block}. Hari lain dibuat tanpa transaksi.</div>}</div>}
   </>:<div className="rounded-xl bg-violet-50 border border-violet-200 px-3 py-2 text-xs text-violet-950 leading-relaxed"><div>Masuk ke {gc?gc.n:"instansi"}: <b className="text-sm">{form.grp}</b></div><div className="text-slate-700 mt-0.5">{[form.street,(form.rt||form.rw)?form.rt+"/"+form.rw:"",form.no?"No."+form.no:"",form.desa,form.kecamatan].filter(Boolean).join(" · ")||"Alamat belum diisi di instansi"}</div><div className="text-slate-700">{form.block} · alamat &amp; GPS ikut {gc?gc.n:"instansi"}</div>{!isEdit&&form.isAwal&&<button type="button" onClick={()=>setForm({...form,member:false,pickInst:true,grp:"",klas:"",street:"",desa:"",kecamatan:"",kota:"",rt:"",rw:"",no:"",lat:null,lng:null})} className="mt-1.5 text-[11px] font-bold text-violet-800 underline">Ganti instansi</button>}</div>}

   {gc&&!instMode&&(()=>{const gq=(form.grp||"").trim().toLowerCase(),gl=[...new Set(S.customers.filter(c=>c.cats[0]===form.cats[0]&&c.grp).map(c=>c.grp))].filter(g=>g.toLowerCase()!==gq&&(!gq||g.toLowerCase().includes(gq))).sort().slice(0,8);return<div className="rounded-xl bg-violet-50 border border-violet-200 p-3 space-y-2.5">{!form.member&&<><label className="text-xs font-medium text-violet-950 block">Masuk ke {gc.n} (nama {gc.n})<input value={form.grp||""} onChange={e=>F("grp",e.target.value)} placeholder={"Ketik / pilih nama "+gc.n} className="mt-1 w-full border border-violet-300 rounded-lg px-2.5 py-2 text-sm bg-white text-slate-900"/></label>{gl.length>0&&<div className="flex gap-1.5 flex-wrap">{gl.map(g=><button key={g} type="button" onClick={()=>F("grp",g)} className="rounded-lg px-2.5 py-1 text-xs font-semibold border border-violet-300 bg-white text-violet-900">{g}</button>)}</div>}</>}<label className="text-xs font-medium text-violet-950 block">Jabatan plg<input value={form.jabatan||""} onChange={e=>F("jabatan",e.target.value)} placeholder={gc.j} className="mt-1 w-full border border-violet-300 rounded-lg px-2.5 py-2 text-sm bg-white text-slate-900"/></label></div>})()}

   {(form.isAwal||form.fromMenu)&&!instMode&&!pick&&<div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3 space-y-2"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-900">Pesanan Awal (Botol)</span><span className="text-[11px] font-medium text-slate-600">tidak masuk penjualan</span></div><div className="grid grid-cols-4 gap-2">{P.map(p=><label key={p} className="text-center text-xs font-bold" style={{color:PC[p]}}>{p}<Num v={(form.ord||{})[p]} on={v=>F("ord",{...(form.ord||{}),[p]:v})} c="mt-1 py-1.5 text-sm"/></label>)}</div></div>}

   {!form.isAwal&&!form.fromMenu&&!instMode&&<div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3 space-y-2">
    <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-900">Transaksi Awal (Botol)</span><span className="text-[11px] font-medium text-slate-600">{form.block}</span></div>
    <div className="grid grid-cols-4 gap-2">{P.map(p=><label key={p} className="text-center text-xs font-bold" style={{color:PC[p]}}>{p}<Num v={ftx[p]} on={v=>setFTx({[p]:v})} c="mt-1 py-1.5 text-sm"/></label>)}</div>
    <input value={ftx.m||""} placeholder="Catatan transaksi (opsional)" onChange={e=>setFTx({m:e.target.value})} className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-red-600"/>
   </div>}

   <label className="text-sm font-medium text-slate-800 flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={e=>F("active",e.target.checked)}/> Pelanggan aktif</label>
   {!form.active&&(isEdit&&form.wasActive?<div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">Masih tampil &amp; terhitung sebagai pelanggan hari ini ({ds(date)}). Minggu depan di hari yang sama ({ds(addDays(date,7))}) otomatis hilang dari Input BK &amp; pindah ke Nonaktif.</div>:form.offDate&&date<addDays(form.offDate,7)?<div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">Dinonaktifkan {ds(form.offDate)}. Akan hilang dari Input BK &amp; pindah ke Nonaktif mulai {ds(addDays(form.offDate,7))}.</div>:null)}
   {isEdit&&<button type="button" onClick={()=>setAsk({t:"Hapus pelanggan "+form.name+"?",ok:()=>{upd(n=>{n.customers=n.customers.filter(x=>x.id!==form.id)});stopGeo();setForm(null);say("Pelanggan dihapus")}})} className={btn+"w-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-800"}>Hapus pelanggan</button>}
   <div className="grid grid-cols-2 gap-2.5 pt-1"><button type="button" onClick={()=>{stopGeo();setForm(null)}} className={btn+"bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800"}>Batal</button><button type="button" onClick={saveForm} className={btn+"bg-red-700 hover:bg-red-800 text-white"}>Simpan</button></div></div></div>};
 const renderPbModal=()=>{if(!pbModal)return null;
  const offAll=S.customers.filter(c=>!c.inst&&!isCustActiveOn(c,date)),
   offByBlk=offAll.filter(c=>!pbModal.srcBlk||c.block===pbModal.srcBlk),
   offCat=offAll.filter(c=>!pbModal.cat||c.cats.includes(pbModal.cat)),
   offLst=offCat.filter(c=>(!pbModal.srcBlk||c.block===pbModal.srcBlk)&&(c.name+" "+c.street+" "+(c.desa||"")+" "+c.block).toLowerCase().includes((pbModal.q||"").toLowerCase())).sort((a,b)=>(a.block===blk?0:1)-(b.block===blk?0:1)||custSort(a,b)),
   selCust=offLst.find(c=>c.id===pbModal.cid)||offAll.find(c=>c.id===pbModal.cid)||null,
   targetBlk=pbModal.targetBlk||blk,
   saveRefresh=()=>{
    if(!selCust)return say("Pilih pelanggan nonaktif terlebih dahulu",false);
    if(sum(pbModal.tx)<=0)return say("Isi minimal 1 botol transaksi PB Refresh",false);
    const txSe=targetBlk.split(" ")[1]||sesi;
    let txDt=date;
    if(targetBlk!==blk){const cd=cycDays(),hit=cd.slots.find(x=>x.h+" "+x.se===targetBlk);
     if(hit)txDt=hit.d;else{const d=new Date(date+"T00:00:00");d.setDate(d.getDate()-(d.getDay()-HARI.indexOf(targetBlk.split(" ")[0])+7)%7);txDt=iso(d)}}
    const prev=(getD(S,txDt).tx[txSe+"|"+selCust.id])||{};
    P.forEach(p=>{const add=(pbModal.tx[p]||0)-(prev[p]||0);if(add>0)warnStock(p,add)});
    upd(n=>{
     const cu=n.customers.find(x=>x.id===selCust.id);
     if(cu){cu.active=true;cu.offDate=null;cu.block=targetBlk;cu.pbDate=txDt;cu.pbType="refresh"}
     const t=dayOf(n,txDt).tx,k=txSe+"|"+selCust.id;
     t[k]={YO:+pbModal.tx.YO||0,OM:+pbModal.tx.OM||0,OS:+pbModal.tx.OS||0,YT:+pbModal.tx.YT||0,st:"",m:pbModal.tx.m||"",pb:true,pbType:"refresh"}});
    setPbModal(null);say(`PB Refresh disimpan · ${selCust.name} aktif di ${targetBlk}`)};
  return<div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center"><div className="bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl px-3.5 pt-3 pb-3 w-full max-w-md sm:max-w-lg max-h-[94dvh] overflow-y-auto flex flex-col gap-2">
   {pbModal.tab==="menu"?<>
    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 shrink-0"><b className="text-base text-slate-900">Tambah PB ({blk})</b><button type="button" onClick={()=>setPbModal(null)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Tutup</button></div>
    <div className="text-xs text-slate-600 shrink-0">Pilih jenis Propaganda Baru (PB) yang akan dicatat:</div>
    <div className="space-y-2.5 shrink-0 pb-1">
     <button type="button" onClick={()=>{setPbModal(null);openForm({id:"c"+Date.now(),name:"",cats:cat?[cat]:["Rumah"],block:blk,street:"",desa:"",kecamatan:"",kota:"",rt:"",rw:"",no:"",lat:null,lng:null,active:true})}} className="w-full text-left rounded-xl border-2 border-red-200 bg-red-50/60 hover:bg-red-50 p-3.5 active:scale-[0.99] transition-transform">
      <div className="flex items-center justify-between"><b className="text-sm text-red-800">1. PB Baru</b><span className="text-xs font-bold text-red-700">Pilih ▸</span></div>
      <div className="text-xs text-slate-700 mt-1">{GRPC[pbModal.cat]?"Instansi baru yang belum terdaftar: nama "+GRPC[pbModal.cat].n+", GPS, dan alamat. Nama plg (orang) ditambah lewat + Plg di dalam "+GRPC[pbModal.cat].n+" itu.":"Pelanggan baru yang belum terdaftar. Isi profil, titik GPS, alamat, potensi, dan transaksi awal."}</div>
     </button>
     <button type="button" onClick={()=>setPbModal({...pbModal,tab:"refresh",targetBlk:pbModal.targetBlk||blk})} className="w-full text-left rounded-xl border-2 border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 p-3.5 active:scale-[0.99] transition-transform">
      <div className="flex items-center justify-between"><b className="text-sm text-emerald-900">2. PB Refresh ({offAll.length} nonaktif)</b><span className="text-xs font-bold text-emerald-700">Pilih ▸</span></div>
      <div className="text-xs text-slate-700 mt-1">Aktifkan kembali pelanggan nonaktif dengan transaksi botol sebagai PB Refresh.</div>
     </button>
    </div>
   </>:<>
    <div className="shrink-0 space-y-2">
     <div className="flex items-center justify-between border-b border-slate-200 pb-2">
      <div className="flex items-center gap-2"><button type="button" onClick={()=>setPbModal({...pbModal,tab:"menu"})} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg">◀</button><b className="text-sm text-slate-900">PB Refresh</b></div>
      <button type="button" onClick={()=>setPbModal(null)} className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg">Tutup</button>
     </div>

     <div className="grid grid-cols-2 gap-2">
      <label className="text-[11px] font-semibold text-slate-600 block">Potensi
       <select value={pbModal.cat||""} onChange={e=>setPbModal({...pbModal,cat:e.target.value,cid:""})} className="mt-0.5 w-full h-9 border border-slate-300 rounded-lg px-2 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-red-600">
        <option value="">Semua ({offByBlk.length})</option>
        {CATS.map(k=><option key={k} value={k}>{k} ({offByBlk.filter(c=>c.cats.includes(k)).length})</option>)}
       </select>
      </label>
      <label className="text-[11px] font-semibold text-slate-600 block">Hari Nonaktif
       <select value={pbModal.srcBlk||""} onChange={e=>setPbModal({...pbModal,srcBlk:e.target.value,cid:""})} className="mt-0.5 w-full h-9 border border-slate-300 rounded-lg px-2 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-red-600">
        <option value="">Semua Hari ({offCat.length})</option>
        {SLOTS.map(o=><option key={o} value={o}>{o} ({offCat.filter(c=>c.block===o).length})</option>)}
       </select>
      </label>
     </div>

     <div className="flex items-center gap-2">
      <input value={pbModal.q||""} placeholder="Cari nama plg, jalan, desa..." onChange={e=>setPbModal({...pbModal,q:e.target.value})} className="flex-1 min-w-0 h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-red-600"/>
      <span className="shrink-0 text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-2 h-9 inline-flex items-center tabular-nums">{offLst.length} plg</span>
     </div>
    </div>

    {offLst.length===0?<div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">Tidak ada pelanggan nonaktif{pbModal.cat?" di potensi "+pbModal.cat:""}{pbModal.srcBlk?" pada "+pbModal.srcBlk:""}.</div>:
    <div className="min-h-[49px] flex-initial overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
     {offLst.map(c=>{const on=selCust&&selCust.id===c.id;return<button key={c.id} type="button" onClick={()=>setPbModal({...pbModal,cid:c.id})} className={"w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 "+(on?"bg-emerald-50 border-l-4 border-l-emerald-600":"bg-white hover:bg-slate-50")}>
      <div className="min-w-0">
       <div className="flex items-center gap-1.5 min-w-0"><span className="text-xs font-bold text-slate-900 truncate">{c.name}</span><span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{c.block}</span></div>
       <div className="text-[11px] text-slate-600 truncate">{c.cats.join(", ")} · {c.street}{c.desa?" · "+c.desa:""}</div>
      </div>
      {on&&<span className="shrink-0 text-[11px] font-bold text-emerald-700">Dipilih ✓</span>}
     </button>})}
    </div>}

    <div className="shrink-0 space-y-2 pt-0.5">
     <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-900">Transaksi PB Refresh (Botol)</span><span className="text-[11px] font-medium text-slate-600">{targetBlk}</span></div>
      <div className="grid grid-cols-4 gap-1.5">{P.map(p=><label key={p} className="text-center text-[11px] font-bold" style={{color:PC[p]}}>{p}<Num v={pbModal.tx[p]} on={v=>setPbModal({...pbModal,tx:{...pbModal.tx,[p]:v}})} c="mt-0.5 py-1 text-sm"/></label>)}</div>
      <input value={pbModal.tx.m||""} placeholder="Catatan transaksi (opsional)" onChange={e=>setPbModal({...pbModal,tx:{...pbModal.tx,m:e.target.value}})} className="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs bg-white text-slate-900 focus:outline-none focus:border-red-600"/>
     </div>

     <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
      <span className="whitespace-nowrap">Jadikan PB di Hari:</span>
      <select value={targetBlk} onChange={e=>setPbModal({...pbModal,targetBlk:e.target.value})} className="flex-1 min-w-0 h-9 border border-slate-300 rounded-lg px-2.5 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-red-600">
       {SLOTS.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
     </label>

     <div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>setPbModal(null)} className={btn+"!py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800"}>Batal</button><button type="button" onClick={saveRefresh} className={btn+"!py-2 bg-emerald-700 hover:bg-emerald-800 text-white"}>Simpan PB Refresh</button></div>
    </div>
   </>}
  </div></div>};
 return<div style={{fontFamily:"'Plus Jakarta Sans',system-ui,sans-serif"}} className={"w-full h-[100dvh] flex bg-[#F4F5F7] text-slate-900 "+(wide?"flex-row":"flex-col")}>
  {tab&&sideOpen&&<aside className="w-60 xl:w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-y-auto" style={{paddingTop:"env(safe-area-inset-top,0px)",paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
   <div className="flex items-center justify-between px-4 py-3 bg-red-700 text-white"><b className="text-base">Menu</b><button type="button" onClick={()=>setSideOpen(false)} className="text-xs font-semibold bg-red-800 hover:bg-red-900 px-2.5 py-1 rounded-lg">Tutup</button></div>
   {GRP.map(([gl,g0,g1])=><div key={gl}><div className="px-4 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{gl}</div>{NAV.slice(g0,g1).filter(x=>!HID.includes(x[0])).map(([k,i,t])=><button key={k} type="button" onClick={()=>{if(k==="BK")setBkSel(true);setPg(k)}} className={"w-full flex items-center gap-3 px-4 py-3 text-sm text-left "+(pg===k?"bg-red-50 text-red-700 font-bold":"text-slate-700 font-medium hover:bg-slate-50")}><Icon n={i} s={19}/>{t}</button>)}</div>)}</aside>}
  <div className="flex-1 min-w-0 min-h-0 flex flex-col">
  <header className="shrink-0 bg-red-700 text-white px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2" style={{paddingTop:"calc(env(safe-area-inset-top,0px) + 10px)"}}>
   <div className="flex items-center gap-2 min-w-0">{tab&&<button type="button" onClick={()=>setSideOpen(o=>!o)} aria-label={sideOpen?"Tutup menu":"Buka menu"} className="shrink-0 -ml-1 p-2 rounded-lg hover:bg-red-800 active:bg-red-800"><Icon n="menu" s={24}/></button>}{pg==="BK"&&!bkSel&&<button type="button" onClick={()=>setPg("RB")} className="shrink-0 rounded-lg bg-white/15 hover:bg-white/25 active:bg-white/30 border border-white/25 text-white font-semibold text-xs px-2.5 py-1 whitespace-nowrap">‹ Kembali</button>}<div className="font-bold text-base tracking-tight truncate">{!wide&&pg==="Real"?"BD&Real":!wide&&pg==="RRK"?"Rencana & Realisasi":cur[2]}</div></div>
   <div className="flex items-center gap-1.5 shrink-0"><PWAInstallButton compact/><span className="bg-white/15 border border-white/25 text-white font-bold rounded-lg px-2.5 py-1 text-xs whitespace-nowrap">{BLS[+actYm.slice(5)-1]} {actYm.slice(0,4)}</span></div></header>
  {!online&&<div className="shrink-0 bg-amber-500 text-white text-[11px] font-semibold px-3 py-1 text-center">Mode Offline (Tanpa Sinyal) — BK, Realisasi, Laporan, Pengaturan &amp; GPS satelit tetap berjalan normal</div>}
  {pg==="BK"&&!bkSel&&BKTop()}{pg==="RB"&&RBTop()}
  <main className={(pg==="BK"||pg==="RB"||pg==="KP"||pg==="Eval"||pg==="Real")?"flex-1 min-h-0 p-2 sm:p-3 lg:p-4 flex flex-col gap-2":"flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-4 lg:p-6 [&>*]:mx-auto [&>*]:w-full [&>*]:max-w-5xl"}>{pg==="Beranda"&&Beranda()}{pg==="BK"&&(bkSel?BKPick():BK())}{pg==="BK"&&!bkSel&&SaveBar()}{pg==="PDM"&&Pdm()}{pg==="Real"&&BD()}{pg==="RB"&&RB()}{pg==="KP"&&KP()}{pg==="Eval"&&Eval()}{pg==="Peta"&&Peta()}{pg==="RRK"&&RR()}{pg==="Lap"&&RK()}{pg==="Plg"&&Plg()}{pg==="PK"&&PKView()}{pg==="Eks"&&Eks()}</main>
  </div>
  <nav className={(tab?"hidden ":"")+"shrink-0 bg-white border-t border-slate-200 flex overflow-x-auto nosb"} style={{paddingBottom:"max(10px,env(safe-area-inset-bottom,0px))",scrollbarWidth:"none"}}>
   {GRP.map(([gl,g0,g1],gi)=><React.Fragment key={gl}>{gi>0&&<span className="shrink-0 w-px bg-slate-200 my-2 lg:hidden"/>}<div className="hidden lg:block px-5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{gl}</div>{NAV.slice(g0,g1).filter(x=>!HID.includes(x[0])).map(([k,i,,l])=><button key={k} onClick={()=>{if(k==="BK")setBkSel(true);setPg(k)}} className={"relative py-2.5 px-2.5 sm:px-3.5 flex-1 min-w-[76px] shrink-0 flex flex-col items-center gap-1.5 text-xs leading-none whitespace-nowrap lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-5 lg:py-3.5 lg:text-sm "+(pg===k?"text-red-700 font-bold lg:bg-red-50":"text-slate-600 font-medium hover:text-slate-900 lg:hover:bg-slate-50")}>{pg===k&&<span className="absolute top-0 h-0.5 w-9 rounded-full bg-red-700 lg:top-1.5 lg:bottom-1.5 lg:left-0 lg:h-auto lg:w-1"/>}<Icon n={i} s={22}/>{l}</button>)}</React.Fragment>)}</nav>
  {toast&&<div className={"fixed top-14 inset-x-3 sm:max-w-md mx-auto z-50 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white shadow-lg "+(toast.ok?"bg-emerald-800":"bg-red-800")}>{toast.m}</div>}
  {qs&&QuickSheet()}{ask&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-5"><div className="bg-white rounded-xl border border-slate-200 p-4 w-full max-w-xs shadow-xl space-y-3"><p className="text-sm text-slate-800 leading-relaxed">{ask.t}</p>
   {ask.confirmCheck&&<label className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs font-semibold text-red-900 cursor-pointer"><input type="checkbox" checked={askChk} onChange={e=>setAskChk(e.target.checked)} className="mt-0.5 shrink-0"/><span>{ask.confirmCheck}</span></label>}
   {ask.confirmWord&&<label className="block text-xs font-semibold text-red-800">Ketik <b>{ask.confirmWord}</b> untuk konfirmasi:<input type="text" value={askTxt} onChange={e=>setAskTxt(e.target.value)} placeholder={ask.confirmWord} autoFocus className="mt-1.5 w-full border border-red-300 rounded-lg px-2.5 py-2 text-sm font-bold text-center uppercase tracking-wider bg-red-50/40 text-slate-900 focus:outline-none focus:border-red-600"/></label>}
   <div className="grid grid-cols-2 gap-2"><button onClick={()=>{setAsk(null);setAskTxt("");setAskChk(false)}} className={btn+"bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300"}>Batal</button><button disabled={(!!ask.confirmCheck&&!askChk)||(!!ask.confirmWord&&askTxt.trim().toUpperCase()!==ask.confirmWord)} onClick={()=>{ask.ok();setAsk(null);setAskTxt("");setAskChk(false)}} className={btn+"bg-red-700 hover:bg-red-800 text-white disabled:opacity-40"}>{ask.okLabel||"Ya"}</button></div></div></div>}
  {renderPbModal()}{renderCustModal()}{renderEpick()}{renderFoto()}{renderRealImp()}</div>}
export default App;
