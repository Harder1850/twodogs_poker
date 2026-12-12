'use strict';
(() => {
const roles=[['raven','Left seat'],['raven','Right seat'],['fox','House dealer']];
const cast=document.querySelector('#cast'), status=document.querySelector('#status');
const species=(kind,weight=1)=>({value:kind,weight,story:'redwood lodge '+kind,model:kind,shape:'layered portrait',palette:'lodge tones',silhouette:kind});
const traits=(list)=>list.map((value,i)=>({value,weight:1,rare:i===2}));
const themes=window.Outlaws.THEMES;
const skin={hat:traits(['flat cap','no hat','wide brim']),accessory:traits(['ochre scarf','pine scarf','berry scarf']),mark:traits(['none','light feather','pale brow']),expression:traits(['calm','curious','focused'])};
themes.lodgeRaven={...skin,species:[species('raven')]};themes.lodgeFox={...skin,species:[species('fox')]};
const palette=['#ad7441','#407764','#a95759'];
function art(kind,a,i){
const fox=kind==='fox', scarf=palette[skin.accessory.findIndex(x=>x.value===a.traits.accessory.value)], hat=a.traits.hat.value, mark=a.traits.mark.value;
const name='shade'+i, rim='rim'+i;
const ear=fox?'<path fill="#ad5735" stroke="#302420" stroke-width="3" d="M111 99 100 45 148 73Q169 67 191 77L222 46 216 105Z"/><path fill="#633a36" d="m108 56 27 19-19 10m99-28-22 21 14 12"/>':'';
const head=fox
?'<path fill="#c0693e" stroke="#2c2424" stroke-width="3" d="M110 90Q159 57 212 94l8 37-22 20-37 6-45-15-17-21Z"/><path fill="#f0c39a" d="M102 121q30 20 53-7 26 29 65 13l-20 24-37 11-44-16z"/><path fill="#382929" d="M153 133q12-8 24 0l-12 12z"/><path fill="none" stroke="#5b3a32" stroke-width="2" d="M165 144q-4 7-13 5m13-5q5 7 13 4"/>'
:'<path fill="#313743" stroke="#11191e" stroke-width="3" d="M109 120Q109 74 148 69l38 7 22 25-4 37-22 26-37-4-29-17z"/><path fill="#485362" d="M118 101q10-22 43-22 20 1 35 18-31-13-57 2l-18 12z"/><path fill="#171d25" stroke="#67706c" stroke-width="1.5" d="M151 113q22-17 46-3l34 14-30 7-41-1Z"/><path stroke="#8d8c78" fill="none" d="m158 123 33 3 32-2"/><path stroke="#55606c" opacity=".65" fill="none" d="m118 127 14 8m-6 7 14 8m1-19 9 4"/>';
const cap=hat==='no hat'?'':hat==='flat cap'
?'<path fill="#665c4c" stroke="#24221f" stroke-width="2.5" d="M111 85q-1-26 37-32 34-1 57 22l-13 14-62 1-19 5z"/><path fill="#493e33" d="M127 87q50-12 88-1-13 11-35 9l-52-3z"/>'
:'<path fill="#342e29" stroke="#766047" stroke-width="2" d="M121 77l12-34q23 8 31 0l22 7 11 31q18 1 27 9-42 12-117 1-9-5 14-14z"/><path fill="#74543d" d="m122 76 74 0 4 8-81 0z"/>';
return '<svg viewBox="0 0 320 238" aria-hidden="true"><defs><linearGradient id="'+name+'" x2="0%" y2="100%"><stop stop-color="#324a3d"/><stop offset="1" stop-color="#0f1e1a"/></linearGradient><radialGradient id="'+rim+'"><stop stop-color="#efbb72"/><stop offset="1" stop-color="#62432a" stop-opacity="0"/></radialGradient></defs><path fill="url(#'+name+')" d="M0 0h320v238H0z"/><path fill="#766148" opacity=".42" d="M16 29h288v10H16zm22 9h7v169h-7zm234 0h7v169h-7z"/><path fill="#152d25" opacity=".9" d="M0 148 36 93l-7 30 31-52-8 56 23-23-6 44 35-10v50H0zm320 0-32-60 5 36-28-54 10 62-29-20 4 40-29-10v46h99z"/><circle class="glow" cx="268" cy="55" r="44" fill="url(#'+rim+')"/><rect x="262" y="47" width="12" height="17" rx="4" fill="#d99a58"/><g class="breathe"><path fill="#293a37" stroke="#192420" stroke-width="4" d="M68 190q10-34 62-44h59q48 6 63 44l-19 28H87Z"/><path fill="'+scarf+'" d="m126 143 36 11 34-13-5 21-24 21-36-19z"/>'+ear+head+'<g class="blink" fill="#efc76f"><ellipse cx="142" cy="106" rx="5.5" ry="3.4"/><ellipse cx="186" cy="105" rx="5.5" ry="3.4"/><path d="M142 103v6m44-7v6" stroke="#121a19" stroke-width="2"/></g>'+(mark==='none'?'':'<path d="m119 107 14-6m-11 13 9-4" stroke="#c5ac8a" stroke-width="2"/>')+cap+'</g><path fill="#69503a" stroke="#392b24" stroke-width="3" d="M0 198q155-28 320 0v40H0z"/><path fill="#2e554b" d="M0 211q153-29 320 0v27H0z"/><g class="deal"><rect x="183" y="189" width="21" height="29" rx="3" fill="#e9c89b"/><rect x="185" y="191" width="17" height="25" rx="2" fill="#a14d52"/><path d="m190 203 3-5 4 5-4 5z" fill="#efdec1"/></g><g class="shine" fill="#e3b572"><path d="m80 102 3 8 8 3-8 3-3 8-3-8-8-3 8-3zm155 49 3 6 7 3-7 2-3 7-2-7-7-2 7-3z"/></g></svg>';
}
function generate(){
cast.replaceChildren(...roles.map(([kind,role],i)=>{
const avatar=window.Outlaws.generateAvatar(kind==='fox'?'lodgeFox':'lodgeRaven');
const card=document.createElement('article');card.className='card';card.dataset.kind=kind;card.dataset.avatarId=avatar.id;
card.innerHTML=art(kind,avatar,i)+'<div class="label"><span class="role"></span><strong></strong><span class="trait"></span></div>';
card.querySelector('.role').textContent=role+' · '+kind;
card.querySelector('strong').textContent=avatar.name;
card.querySelector('.trait').textContent=avatar.traits.accessory.value+' · '+avatar.rarity;
return card;
}));
status.textContent='New cast ready: two ravens and a fox.';
}
function select(mode){cast.dataset.mode=mode;for(const id of ['idle','deal','win'])document.querySelector('#'+id).setAttribute('aria-pressed',String(id===mode));status.textContent=mode==='deal'?'Fox dealer animation selected.':mode==='win'?'Raven win animation selected.':'Idle animation selected.';}
document.querySelector('#generate').onclick=generate;
for(const mode of ['idle','deal','win'])document.querySelector('#'+mode).onclick=()=>select(mode);
document.querySelector('#pause').onclick=e=>{const paused=cast.dataset.paused!=='true';cast.dataset.paused=String(paused);e.currentTarget.setAttribute('aria-pressed',String(paused));e.currentTarget.textContent=paused?'Resume motion':'Pause motion';};
generate();select('idle');
})();
