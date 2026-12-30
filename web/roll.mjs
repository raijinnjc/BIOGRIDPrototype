// Roll between two measured values. The DOM, copy and spoken text always use the final value.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let keyboard=false
const active=new Set()
function settle(){
  for(const animation of active)animation.cancel()
}
document.addEventListener('keydown',()=>{keyboard=true;settle()},true)
document.addEventListener('pointerdown',()=>{keyboard=false},true)
reduced.addEventListener('change',settle)

export function roll(element,previous,instant=false){
  const next=element.textContent
  if(!previous||previous===next||instant||keyboard||reduced.matches||!element.animate)return
  const value=text=>Number(text.replace(/−/g,'-').replace(/[^0-9,-]/g,'').replace(',','.'))
  if(!/\d/.test(next)||!/\d/.test(previous))return
  const direction=value(next)<value(previous)?-1:1
  // Clip a single line so a sign, currency symbol and amount always travel together.
  const mask=document.createElement('span')
  mask.className='rollMask'
  const track=document.createElement('span')
  track.className='rollTrack'
  track.dataset.was=previous
  track.style.setProperty('--offset',-direction*100+'%')
  track.textContent=next
  mask.append(track)
  element.replaceChildren(mask)
  const animation=track.animate(
    [{transform:'translateY('+direction*100+'%)'},{transform:'translateY(0)'}],
    {duration:285,easing:'cubic-bezier(.22,.72,.24,1)'})
  active.add(animation)
  animation.onfinish=animation.oncancel=()=>{
    active.delete(animation)
    if(mask.parentNode===element)mask.replaceWith(next)
  }
}
