import {renderAudioSettings} from './audio-settings-ui.js';
import {GRAPHICS_PRESETS,graphicsPolicy,motionAvailability} from './preferences.js';
const escapeNotices=value=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

/** Render only the disclosure body so loading never replaces its focused summary.
 * License text remains ordinary selectable text, not a large live announcement. */
export function renderThirdPartyNoticesBody(notices={}){
  if(notices?.status==='ready')return `<p class="preferences-licenses-caption">Licencias y avisos incluidos en esta aplicación.</p><pre class="preferences-licenses-text">${escapeNotices(typeof notices.text==='string'?notices.text:'')}</pre>`;
  if(notices?.status==='loading')return '<p class="preferences-licenses-status" role="status">Cargando las licencias incluidas…</p>';
  if(notices?.status==='error')return '<p class="preferences-licenses-status" role="status">No se han podido cargar las licencias incluidas. Puedes volver a intentarlo.</p><button type="button" class="preferences-licenses-retry" data-licenses-retry>Reintentar</button>';
  return '<p class="preferences-licenses-caption">Abre este apartado para consultar las licencias incluidas en la aplicación.</p>';
}

function renderThirdPartyNotices(notices){
  return `<details class="preferences-licenses" data-third-party-licenses${notices?.open===true?' open':''}><summary>Licencias de terceros</summary><div class="preferences-licenses-body" data-third-party-licenses-body>${renderThirdPartyNoticesBody(notices)}</div></details>`;
}

export function renderPreferences(p,tab='graphics',{device={},trackBlur=100,soundEnabled=p.soundEnabled,profile=false,cheats=false,active=false,allowTeam=false,notices={status:'idle',text:'',open:false}}={}){
  const select=(key,label,values)=>`<label class="preference-field">${label}<select data-preference="${key}">${values.map(([v,text])=>`<option value="${v}" ${p[key]===v?'selected':''}>${text}</option>`).join('')}</select></label>`;
  const toggle=(key,label)=>select(key,label,[[true,'Activado'],[false,'Desactivado']]);
  const auto=graphicsPolicy({...p,resolution:'auto'},globalThis.devicePixelRatio||1);
  const ratio=value=>String(+value.toFixed(2)).replace('.',',')+'×';
  const range=auto.minimum===auto.maximum?ratio(auto.maximum):ratio(auto.minimum)+' – '+ratio(auto.maximum);
  const {reason,fix}=motionAvailability(p,device);
  const blur=p.motionBlur??trackBlur;
  const preset=GRAPHICS_PRESETS[p.quality];
  const custom=p.resolution!=='auto'||['samples','effects','shadows'].some(key=>p[key]!==preset[key]);
  const graphics = `
    <p class="preferences-section-label">Calidad gráfica${custom?' · Personalizada':''}</p>
    <div class="graphics-presets" role="group" aria-label="Calidad gráfica">
      ${Object.entries(GRAPHICS_PRESETS).map(([id,v])=>`<button type="button" data-graphics-preset="${id}" aria-pressed="${!custom&&p.quality===id}">${v.name}${id==='balanced'?'<small>Recomendado</small>':''}</button>`).join('')}
    </div>
    <section class="graphics-motion">
      <label for="motion-strength">Motion blur <output>${blur}%</output></label>
      <input id="motion-strength" type="range" min="0" max="180" step="1" value="${blur}" data-preference="motionBlur" aria-describedby="motion-status" ${reason?'disabled':''}>
      <p id="motion-status" role="status">${reason||'Aumenta con la velocidad. Al 0 % se desactiva.'}</p>
      ${fix?'<button type="button" data-enable-motion>'+(p.effects?'Activar MSAA 2×':p.samples?'Activar efectos visuales':'Activar efectos y MSAA 2×')+'</button>':''}
      ${p.motionBlur==null?'<small>Valor por pista. Al ajustarlo se aplicará a todas.</small>':'<small>Valor global para todas las pistas.</small><button type="button" data-inherit-motion>Volver a los valores por pista</button>'}
    </section>
    <p class="preferences-section-label">Imagen y efectos</p>
    <div class="preferences-grid">
      ${select('samples','Suavizado de bordes',[[0,'Sin MSAA'],[2,'MSAA 2×'],[4,'MSAA 4×']])}
      ${toggle('effects','Efectos visuales')}
      ${select('shadows','Sombras',[['off','Desactivadas'],['medium','Suaves'],['high','Alta definición']])}
      ${select('resolution','Resolución',[['auto','Automática'],['1','1× · Ligera'],['1.5','1,5×'],['2','2× · Nítida'],['native','Nativa · Máxima nitidez']])}
    </div>
    <p class="preferences-help">${device.flat?'En 2D no se aplican los efectos 3D ni el MSAA.':'Los efectos incluyen humo, derrapes y desenfoques.'} ${p.resolution==='auto'?'Resolución automática en esta pantalla · '+range+'. Las resoluciones fijas se mantienen.':'La resolución fija se limita a la de tu pantalla.'}</p>
    <p class="preferences-section-label">Rendimiento</p>
    <div class="preferences-grid">
      ${select('targetFPS','Fluidez objetivo',[[120,'120 fps'],[60,'60 fps']])}
      ${toggle('showStats','Contador de FPS')}
      ${toggle('statsDetailed','Diagnóstico detallado')}
    </div>
    <p class="preferences-help">El diagnóstico activa el contador de FPS. Los 120 fps requieren una pantalla compatible.</p>
    <output id="graphics-readout" class="graphics-readout"></output>
    <p class="preferences-help">Para ajustar la luz, la atmósfera y la lente de una pista, pausa la carrera y abre Entorno.</p>`;
  const game = `
    ${allowTeam?'<button type="button" class="team-shortcut" data-edit-team>Personalizar escudería<span aria-hidden="true">›</span></button>':''}
    ${cheats?'<button type="button" class="team-shortcut cheat-link" data-preferences-tab="cheats">Cheats<span>'+(active?'Prueba activa':'Solo local')+' ›</span></button>':''}
    <p class="preferences-section-label">En pista</p>
    <div class="preferences-grid">
      ${toggle('showMinimap','Minimapa')}
      ${toggle('showSpeed','Velocidad')}
      ${toggle('hapticsEnabled','Vibración')}
    </div>
    <p class="preferences-help">Avisos táctiles en dispositivos compatibles.</p>
    <div class="preference-sound">
      <div><strong>Sonido y música</strong><span>Ajusta los volúmenes en Sonido.</span></div>
      <button type="button" data-sound-toggle aria-label="Sonido y música" aria-pressed="${soundEnabled}">${soundEnabled?'Activado':'Desactivado'}</button>
    </div>`;
  const analog = p.touchMode==='trackpad';
  const controls = `
    <p class="preferences-section-label">Dirección táctil</p>
    <div class="touch-mode-options" role="group" aria-label="Control táctil">
      <button type="button" data-touch-mode="buttons" aria-pressed="${!analog}"><strong>Dos zonas</strong><span>Gira con toques cortos.</span></button>
      <button type="button" data-touch-mode="trackpad" aria-pressed="${analog}"><strong>Analógico</strong><span>Desliza para ajustar el giro.</span></button>
    </div>
    <div class="steering-guide" data-steering-mode="${analog?'trackpad':'buttons'}">
      <div aria-hidden="true"><span>← Izquierda</span>${analog?'<span>Recto</span>':''}<span>Derecha →</span></div>
      ${analog
        ? '<p>Toca la mitad inferior de la pantalla. El coche va recto en el centro y gira más cerca de los bordes.</p><strong>Segundo dedo: freno progresivo.</strong>'
        : '<p>Toca a un lado u otro de la mitad inferior. Mantén el dedo para cerrar la curva.</p><strong>Ambas para frenar. Suelta para acelerar.</strong>'}
    </div>
    ${analog?select('sensitivity','Sensibilidad',[[.7,'Precisa · Centro más suave'],[1,'Equilibrada'],[1.4,'Rápida · Más respuesta']]):''}
    <details class="controller-guide">
      <summary>Teclado, ratón y mando</summary>
      <p class="controller-status">Pulsa un botón del mando para conectarlo.</p>
      <p><strong>Teclado</strong> Usa ← y → o A y D para girar. Frena con ↓, S o ambas direcciones.</p>
      <p><strong>Ratón</strong> Mantén el botón izquierdo y desplaza el ratón para girar. Frena con el derecho.</p>
      <p><strong>Mando</strong> Gira con el stick izquierdo. Acelera con R2 o RT y frena con L2 o LT. Pausa con Options o Menu.</p>
      <p><strong>Menús</strong> Usa la cruceta o el stick para moverte. Pulsa ✕ o A para confirmar y ○ o B para volver. Cambia de categoría con L1 o R1 y gira el coche con el stick derecho.</p>
    </details>`;
  const tabs=[['game','Juego'],['controls','Controles'],['audio','Sonido'],['graphics','Gráficos']];
  const body=tab==='game'?game+renderThirdPartyNotices(notices):tab==='controls'?controls:tab==='audio'?renderAudioSettings(p,'preferences-audio'):graphics;
  return `
    <div class="preferences-heading">
      <div><h2>${profile?'Perfil de conducción':'Ajustes'}</h2></div>
      <button type="button" data-preferences-close aria-label="Cerrar opciones">×</button>
    </div>
    <nav class="preferences-tabs" aria-label="Opciones de juego">
      ${tabs.map(([id,label])=>`<button type="button" data-preferences-tab="${id}" aria-pressed="${tab===id||tab==='cheats'&&id==='game'}">${label}</button>`).join('')}
    </nav>
    <div class="preferences-body">${body}</div>
    <footer class="preferences-footer">
      <span id="preferences-save-status" role="status">Los cambios se aplican al instante.</span>
      <button type="button" class="primary-button" data-preferences-close>Listo <span aria-hidden="true">✓</span></button>
    </footer>`;
}
