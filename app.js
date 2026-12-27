import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,onSnapshot,addDoc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {getStorage,ref,uploadBytesResumable,getDownloadURL} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js';
import {firebaseConfig,adminUid} from './firebase-config.js';
const $=id=>document.getElementById(id);
const platforms=['Windows','Android','iOS','macOS','Linux','Universal'];
let clients=[],user=null,auth,db,storage;
const configured=Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
function render(){
 const q=$('search').value.toLowerCase(),platform=$('platform').value,v=$('version').value.trim();
 const list=clients.filter(c=>String(c.name||'').toLowerCase().includes(q)&&(!platform||c.platform===platform)&&(!v||String(c.version||'').includes(v)));
 $('cards').replaceChildren();
 if(!list.length){const e=document.createElement('div');e.className='empty';e.textContent='No clients found yet.';$('cards').append(e);return;}
 for(const c of list){const card=document.createElement('article');card.className='card';const h=document.createElement('h3');h.textContent=c.name||'Unnamed client';const p=document.createElement('p');p.textContent=(c.platform||'Unknown platform')+' · '+(c.version||'Version not set')+' — '+(c.description||'');const b=document.createElement('button');b.textContent='Download';b.onclick=()=>{const a=document.createElement('a');a.href=c.url;a.target='_blank';a.rel='noopener';a.click();};card.append(h,p,b);$('cards').append(card);}
}
['search','platform','version'].forEach(id=>$(id).addEventListener('input',render));render();
$('account').onclick=async()=>{if(user){await signOut(auth);return;}$('login').showModal();};$('close').onclick=()=>$('login').close();
function status(s){$('status').textContent=s;}
function ready(){if(!configured){status('Firebase setup required. See SETUP.md.');return false;}return true;}
$('auth').onsubmit=async e=>{e.preventDefault();if(!ready())return;try{await signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('register').onclick=async()=>{if(!ready()||!$('auth').reportValidity())return;try{await createUserWithEmailAndPassword(auth,$('email').value,$('password').value);$('login').close();}catch(e){status(e.message);}};
$('google').onclick=async()=>{if(!ready())return;try{await signInWithPopup(auth,new GoogleAuthProvider());$('login').close();}catch(e){status(e.message);}};
if(configured){
 const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);storage=getStorage(app);
 onAuthStateChanged(auth,u=>{user=u;$('account').textContent=u?'Logout':'Login';$('admin').classList.toggle('hidden',!u||u.uid!==adminUid);});
 onSnapshot(collection(db,'clients'),s=>{clients=s.docs.map(d=>({...d.data(),id:d.id}));render();},e=>console.error('Firestore read failed:',e));
 const form=document.createElement('form');form.innerHTML='<input name="name" placeholder="Client name" required><input name="version" placeholder="Minecraft version" required><select name="platform" required>'+platforms.map(p=>'<option value="'+p+'">'+p+'</option>').join('')+'</select><input name="description" placeholder="Description" required><input name="file" type="file" required><button>Upload & publish</button><p id="uploadStatus" role="status"></p>';$('admin').append(form);
 form.onsubmit=async e=>{e.preventDefault();if(!user||user.uid!==adminUid)return;const f=new FormData(form),file=f.get('file'),msg=$('uploadStatus'),btn=form.querySelector('button');if(!file||!file.size){msg.textContent='Please choose a file first.';return;}btn.disabled=true;msg.textContent='Starting upload…';
 try{const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path='clients/'+crypto.randomUUID()+'/'+safeName;const task=uploadBytesResumable(ref(storage,path),file,{contentType:file.type||'application/octet-stream'});await new Promise((resolve,reject)=>task.on('state_changed',s=>{msg.textContent='Uploading '+Math.round(100*s.bytesTransferred/s.totalBytes)+'%';},reject,resolve));const url=await getDownloadURL(task.snapshot.ref);await addDoc(collection(db,'clients'),{name:f.get('name').trim(),version:f.get('version').trim(),platform:f.get('platform'),description:f.get('description').trim(),url,path,fileName:file.name,createdAt:new Date().toISOString()});msg.textContent='Uploaded and published successfully.';form.reset();}catch(e){console.error(e);const code=e.code||'';msg.textContent=code==='storage/unauthorized'?'Upload blocked: publish the updated Storage rules in Firebase Console.':code==='storage/bucket-not-found'?'Storage bucket not found: enable Firebase Storage and check firebase-config.js bucket.':code==='storage/unknown'?'Storage error: check that Firebase Storage is initialized and the project has the required plan.':(e.message||'Upload failed. Check Firebase Storage setup and rules.');}finally{btn.disabled=false;}};
}
