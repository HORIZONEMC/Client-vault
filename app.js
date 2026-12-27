import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,onSnapshot,addDoc,deleteDoc,doc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {getStorage,ref,uploadBytesResumable,getDownloadURL} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js';
import {firebaseConfig,adminUid} from './firebase-config.js';
const $=id=>document.getElementById(id);
let clients=[],user=null,auth,db,storage;
const configured=Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
function render(){
 const q=$('search').value.toLowerCase(),p=$('platform').value,v=$('version').value.trim();
 const list=clients.filter(c=>c.name.toLowerCase().includes(q)&&(!p||c.platform===p)&&(!v||c.version.includes(v)));
 $('cards').replaceChildren();
 if(!list.length){const e=document.createElement('div');e.className='empty';e.textContent='No clients found yet.';$('cards').append(e);return;}
 for(const c of list){const card=document.createElement('article');card.className='card';
 const h=document.createElement('h3');h.textContent=c.name;const p=document.createElement('p');p.textContent=c.platform+' · '+c.version+' — '+c.description;
 const b=document.createElement('button');b.textContent='Download';b.onclick=()=>{b.textContent='Preparing…';setTimeout(()=>{const a=document.createElement('a');a.href=c.url;a.download='';a.click();b.textContent='Download';},500);};card.append(h,p,b);$('cards').append(card);}
}
['search','platform','version'].forEach(id=>$(id).addEventListener('input',render));render();
$('account').onclick=async()=>{if(user){await signOut(auth);return;}$('login').showModal();};
$('close').onclick=()=>$('login').close();
function status(s){$('status').textContent=s;}
function ready(){if(!configured){status('Firebase setup required. See SETUP.md.');return false;}return true;}
$('auth').onsubmit=async e=>{e.preventDefault();if(!ready())return;try{await signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('register').onclick=async()=>{if(!ready()||!$('auth').reportValidity())return;try{await createUserWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('google').onclick=async()=>{if(!ready())return;try{await signInWithPopup(auth,new GoogleAuthProvider());$('login').close();}catch(e){status(e.message);}};
if(configured){
 const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);storage=getStorage(app);
 onAuthStateChanged(auth,u=>{user=u;$('account').textContent=u?'Logout':'Login';$('admin').classList.toggle('hidden',!u||u.uid!==adminUid);});
 onSnapshot(collection(db,'clients'),s=>{clients=s.docs.map(d=>({...d.data(),id:d.id}));render();},e=>console.error(e));
 const form=document.createElement('form');form.innerHTML='<input name="name" placeholder="Client name" required><input name="version" placeholder="Minecraft version" required><select name="platform"><option>Windows</option><option>macOS</option><option>Linux</option><option>Android</option></select><input name="description" placeholder="Description" required><input name="file" type="file" required><button>Upload & publish</button><p id="uploadStatus"></p>';
 $('admin').append(form);
 form.onsubmit=async e=>{e.preventDefault();if(!user||user.uid!==adminUid)return;const f=new FormData(form),file=f.get('file'),msg=$('uploadStatus');const btn=form.querySelector('button');btn.disabled=true;
 try{const path='clients/'+crypto.randomUUID()+'/'+file.name;const task=uploadBytesResumable(ref(storage,path),file);await new Promise((resolve,reject)=>task.on('state_changed',s=>{msg.textContent=Math.round(100*s.bytesTransferred/s.totalBytes)+'%';},reject,resolve));const url=await getDownloadURL(task.snapshot.ref);await addDoc(collection(db,'clients'),{name:f.get('name'),version:f.get('version'),platform:f.get('platform'),description:f.get('description'),url,path});msg.textContent='Published';form.reset();}catch(e){msg.textContent=e.message;}finally{btn.disabled=false;}};
}
