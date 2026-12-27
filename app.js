import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,onSnapshot,addDoc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {uploadApiUrl} from './worker-config.js';
import {firebaseConfig,adminUid} from './firebase-config.js';
const $=id=>document.getElementById(id);
const platforms=['Windows','macOS','Linux','Android','iOS','Universal','Other'];
let clients=[],user=null,auth,db;
const configured=Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
function render(){
 const q=$('search').value.toLowerCase(),platform=$('platform').value,v=$('version').value.trim();
 const list=clients.filter(c=>String(c.name||'').toLowerCase().includes(q)&&(!platform||(Array.isArray(c.platforms)?c.platforms.includes(platform):c.platform===platform))&&(!v||String(c.version||'').includes(v)));
 $('cards').replaceChildren();
 if(!list.length){const e=document.createElement('div');e.className='empty';e.textContent='No clients found yet.';$('cards').append(e);return;}
 for(const c of list){const card=document.createElement('article');card.className='card';const h=document.createElement('h3');h.textContent=c.name||'Unnamed client';const p=document.createElement('p');p.textContent=((Array.isArray(c.platforms)?c.platforms.join(', '):c.platform)||'Unknown platform')+' · '+(c.version||'Version not set')+' — '+(c.description||'');const b=document.createElement('button');b.textContent='Download';b.onclick=()=>{const a=document.createElement('a');a.href=c.url;a.target='_blank';a.rel='noopener';a.click();};card.append(h,p,b);$('cards').append(card);}
}
['search','platform','version'].forEach(id=>$(id).addEventListener('input',render));render();
$('account').onclick=async()=>{if(user){await signOut(auth);return;}$('login').showModal();};$('close').onclick=()=>$('login').close();
function status(s){$('status').textContent=s;}
function ready(){if(!configured){status('Firebase setup required. See SETUP.md.');return false;}return true;}
$('auth').onsubmit=async e=>{e.preventDefault();if(!ready())return;try{await signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('register').onclick=async()=>{if(!ready()||!$('auth').reportValidity())return;try{await createUserWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('google').onclick=async()=>{if(!ready())return;try{await signInWithPopup(auth,new GoogleAuthProvider());$('login').close();}catch(e){status(e.message);}};
if(configured){
 const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
 onAuthStateChanged(auth,u=>{user=u;$('account').textContent=u?'Logout':'Login';$('admin').classList.toggle('hidden',!u||u.uid!==adminUid);});
 onSnapshot(collection(db,'clients'),s=>{clients=s.docs.map(d=>({...d.data(),id:d.id}));render();},e=>console.error('Firestore read failed:',e));
 const form=document.createElement('form');form.innerHTML='<input name="name" placeholder="Client name" required><input name="version" placeholder="Minecraft version" required><fieldset style="border:1px solid #65303c;border-radius:10px;padding:12px"><legend>Supported platforms (select any)</legend><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'+platforms.map(p=>'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="platforms" value="'+p+'">'+p+'</label>').join('')+'</div></fieldset><input name="description" placeholder="Description" required><label>Choose one or more files<input name="files" type="file" multiple required></label><button>Upload & publish</button><p id="uploadStatus" role="status"></p>';$('admin').append(form);
 form.onsubmit=async e=>{e.preventDefault();if(!user||user.uid!==adminUid)return;const f=new FormData(form),files=Array.from(f.getAll('files')).filter(x=>x instanceof File&&x.size),selectedPlatforms=f.getAll('platforms'),msg=$('uploadStatus'),btn=form.querySelector('button');if(!files.length){msg.textContent='Please choose at least one file.';return;}if(!selectedPlatforms.length){msg.textContent='Select at least one supported platform.';return;}const tooLarge=files.find(file=>file.size>50*1024*1024);if(tooLarge){msg.textContent=tooLarge.name+' is larger than the 50 MB limit.';return;}if(!uploadApiUrl||uploadApiUrl.includes('YOUR-WORKER')){msg.textContent='Appwrite setup is pending. Create your Appwrite project and bucket, then configure the upload service.';return;}btn.disabled=true;msg.textContent='Preparing '+files.length+' file(s)…';
 try{msg.textContent='Multiple selection is ready. Appwrite storage connection is required before files can be uploaded.';}catch(e){console.error(e);msg.textContent=e.message||'Upload setup incomplete.';}finally{btn.disabled=false;}};
}
