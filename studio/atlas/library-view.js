// Reuse the atlas controls as a lazy review page. This is independent of
// the game entry and does not put review-only assets in the phone build.
import source from './conducir.html?raw'
import title from '../identity/tipos/titular.woff2?url'
import body from '../identity/tipos/lectura.woff2?url'

const template=new DOMParser().parseFromString(source,'text/html')
const style=template.querySelector('style')
style.textContent=style.textContent
  .replace('../identity/tipos/titular.woff2',title)
  .replace('../identity/tipos/lectura.woff2',body)
document.head.append(style)
document.title='PRL · Sáhara / Cañón de cobre'
document.body.replaceChildren(template.querySelector('main'))
import('./run.js')
