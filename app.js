import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, addDoc, collection, getDocs, query, where, orderBy, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const configured = firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID";
const $ = id => document.getElementById(id);
const sections = ["home","signup","student","course","lesson","adminLogin","admin"];
let app, auth, db, currentUser = null, currentProfile = null, cachedLevels = [], cachedClasses = [];
const show = id => { sections.forEach(s => $(s).classList.toggle("hidden", s !== id)); window.scrollTo(0,0); };
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say = (id, msg) => { $(id).textContent = msg; };
const deviceId = () => { let id=localStorage.getItem("binyaz_device_id"); if(!id){id=crypto.randomUUID();localStorage.setItem("binyaz_device_id",id);} return id; };
const coll = name => collection(db,name);

if (configured) { app=initializeApp(firebaseConfig); auth=getAuth(app); db=getFirestore(app); $("status").textContent="Firebase آماده اتصال"; }
else $("status").textContent="تنظیم Firebase ناقص است";

async function loadProfile(user) {
  const ref=doc(db,"profiles",user.uid), snap=await getDoc(ref);
  if(!snap.exists()){currentProfile=null;show("signup");return;}
  currentProfile=snap.data(); $("studentName").textContent=currentProfile.username;
  await loadStudentContent(); show("student");
}
async function loadStudentContent(){
  const [levelsSnap, noticesSnap]=await Promise.all([
    getDocs(query(coll("levels"),where("published","==",true),orderBy("sortOrder"))),
    getDocs(query(coll("notices"),where("published","==",true),orderBy("createdAt","desc")))
  ]);
  cachedLevels=levelsSnap.docs.map(d=>({id:d.id,...d.data()}));
  $("levels").innerHTML=cachedLevels.map((l,i)=>`<article class="level"><small>LEVEL 0${i+1}</small><h3>${esc(l.title)}</h3><p>${esc(l.description)}</p><button data-level="${l.id}">مشاهده کلاس‌ها</button></article>`).join("") || "<p>هنوز سطحی منتشر نشده است.</p>";
  $("levels").querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>openLevel(b.dataset.level));
  $("notices").innerHTML=noticesSnap.docs.map(d=>{let n=d.data();return `<article class="panel"><b>${esc(n.title)}</b><p>${esc(n.body)}</p></article>`}).join("");
}
async function openLevel(levelId){
  const level=cachedLevels.find(x=>x.id===levelId); $("courseTitle").textContent=level?.title||"کلاس‌ها";
  const snap=await getDocs(query(coll("classes"),where("levelId","==",levelId),where("published","==",true),orderBy("sortOrder")));
  cachedClasses=snap.docs.map(d=>({id:d.id,...d.data()})); $("classes").innerHTML="";
  for(const c of cachedClasses){
    const lessons=await getDocs(query(coll("lessons"),where("classId","==",c.id),where("published","==",true),orderBy("sortOrder")));
    const el=document.createElement("article");el.className="class";
    el.innerHTML=`<h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>`+lessons.docs.map(d=>`<button class="lessonLink" data-lesson="${d.id}">${esc(d.data().title)} ←</button>`).join("");
    $("classes").append(el);
  }
  $("classes").querySelectorAll("[data-lesson]").forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson)); show("course");
}
async function openLesson(id){
  const snap=await getDoc(doc(db,"lessons",id)); if(!snap.exists())return;
  const x=snap.data(); $("lessonBody").innerHTML=`<h2>${esc(x.title)}</h2><p>${esc(x.body)}</p>${x.mediaUrl?`<p><a href="${esc(x.mediaUrl)}" target="_blank" rel="noopener">باز کردن رسانه آموزشی</a></p>`:""}`;
  show("lesson");
}
async function isAdmin(user){
  const token=await user.getIdTokenResult(true); return token.claims.admin===true;
}
async function refreshAdmin(){
  const [ls,cs,lessons,ns]=await Promise.all([
    getDocs(query(coll("levels"),orderBy("sortOrder"))),getDocs(query(coll("classes"),orderBy("sortOrder"))),
    getDocs(query(coll("lessons"),orderBy("createdAt","desc"))),getDocs(query(coll("notices"),orderBy("createdAt","desc")))
  ]);
  cachedLevels=ls.docs.map(d=>({id:d.id,...d.data()}));cachedClasses=cs.docs.map(d=>({id:d.id,...d.data()}));
  $("adminLevels").innerHTML=cachedLevels.map(x=>`<div class="row">${esc(x.title)}<button class="del" data-del-level="${x.id}">حذف</button></div>`).join("");
  $("classLevel").innerHTML='<option value="">انتخاب سطح</option>'+cachedLevels.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join("");
  $("lessonClass").innerHTML='<option value="">انتخاب کلاس</option>'+cachedClasses.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join("");
  $("adminLessons").innerHTML=lessons.docs.map(d=>`<div class="row">${esc(d.data().title)}<button class="del" data-del-lesson="${d.id}">حذف</button></div>`).join("");
  $("adminNotices").innerHTML=ns.docs.map(d=>`<div class="row">${esc(d.data().title)}<button class="del" data-del-notice="${d.id}">حذف</button></div>`).join("");
  document.querySelectorAll("[data-del-level]").forEach(b=>b.onclick=()=>removeDoc("levels",b.dataset.delLevel));
  document.querySelectorAll("[data-del-lesson]").forEach(b=>b.onclick=()=>removeDoc("lessons",b.dataset.delLesson));
  document.querySelectorAll("[data-del-notice]").forEach(b=>b.onclick=()=>removeDoc("notices",b.dataset.delNotice));
}
async function removeDoc(name,id){if(confirm("حذف شود؟")){await deleteDoc(doc(db,name,id));await refreshAdmin();}}
async function addRecord(name,data){try{await addDoc(coll(name),{...data,createdAt:serverTimestamp()});say("adminFeedback","با موفقیت ذخیره شد.");await refreshAdmin();}catch(e){say("adminFeedback",e.message);}}
$("startBtn").onclick=()=>show(currentProfile?"student":"signup");
$("signupForm").onsubmit=async e=>{
  e.preventDefault(); if(!configured)return say("signupMsg","ابتدا تنظیمات Firebase را در firebase-config.js وارد کن.");
  const username=$("username").value.trim().toLowerCase();
  if(!/^[a-z0-9_]{3,24}$/.test(username))return say("signupMsg","نام کاربری باید ۳ تا ۲۴ حرف انگلیسی، عدد یا _ باشد.");
  try{
    const cred=await signInAnonymously(auth); const uid=cred.user.uid;
    const profileRef=doc(db,"profiles",uid);
    await setDoc(profileRef,{username,deviceId:deviceId(),role:"student",createdAt:serverTimestamp()});
    currentUser=cred.user; await loadProfile(cred.user);
  }catch(err){say("signupMsg",err.message);}
};
$("adminForm").onsubmit=async e=>{
  e.preventDefault();try{
    const cred=await signInWithEmailAndPassword(auth,$("adminEmail").value.trim(),$("adminPassword").value);
    currentUser=cred.user;
    if(!(await isAdmin(cred.user))){await signOut(auth);return say("adminMsg","این حساب هنوز دسترسی مدیر ندارد.");}
    await refreshAdmin();show("admin");
  }catch(err){say("adminMsg",err.message);}
};
$("levelForm").onsubmit=e=>{e.preventDefault();addRecord("levels",{title:$("levelTitle").value.trim(),description:$("levelDesc").value.trim(),sortOrder:Number($("levelOrder").value)||1,published:true});e.target.reset();};
$("classForm").onsubmit=e=>{e.preventDefault();addRecord("classes",{levelId:$("classLevel").value,title:$("classTitle").value.trim(),description:$("classDesc").value.trim(),sortOrder:1,published:true});e.target.reset();};
$("lessonForm").onsubmit=e=>{e.preventDefault();addRecord("lessons",{classId:$("lessonClass").value,title:$("lessonTitle").value.trim(),type:$("lessonType").value,body:$("lessonText").value,mediaUrl:$("mediaUrl").value.trim(),sortOrder:Number($("lessonOrder").value)||1,published:true});e.target.reset();};
$("noticeForm").onsubmit=e=>{e.preventDefault();addRecord("notices",{title:$("noticeTitle").value.trim(),body:$("noticeText").value.trim(),published:true});e.target.reset();};
$("backStudent").onclick=()=>show("student");$("backClasses").onclick=()=>show("course");
$("adminNav").onclick=()=>show("adminLogin");$("homeNav").onclick=()=>show(currentProfile?"student":"home");$("coursesNav").onclick=()=>show(currentProfile?"student":"signup");
$("adminLogout").onclick=async()=>{await signOut(auth);currentUser=null;currentProfile=null;show("home");};
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>["levelsTab","lessonsTab","noticesTab"].forEach(t=>$(t).classList.toggle("hidden",t!==b.dataset.tab)));
if(configured) onAuthStateChanged(auth,async user=>{currentUser=user;if(user){try{await loadProfile(user);}catch(e){$("status").textContent="خطا در دریافت اطلاعات";console.error(e);}}else{$("status").textContent="آماده ثبت‌نام";}});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
