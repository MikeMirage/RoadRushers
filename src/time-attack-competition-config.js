/** Reviewed build configuration. No URL, query string or saved preference can
 * activate networking. Keep off until the mobile/operations release gates pass.
 * A preview build is explicitly labeled and can contact loopback only.
 */
export const TIME_ATTACK_COMPETITION_BUILD = Object.freeze({
  mode: 'off',
  baseURL: '',
  privacyUrl: '',
  supportUrl: '',
});

const invalid = () => { throw new Error('Invalid competition build configuration.'); };
function address(value, { service = false } = {}) {
  if (typeof value !== 'string' || value.length > 1024) invalid();
  let url;
  try { url = new URL(value); } catch { invalid(); }
  if (url.username || url.password || url.search || url.hash) invalid();
  if (service && !['/', '/v2', '/v2/'].includes(url.pathname)) invalid();
  return url;
}
const loopback = url => url.hostname === 'localhost' || url.hostname === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(url.hostname);

export function resolveTimeAttackCompetitionConfig(input = TIME_ATTACK_COMPETITION_BUILD) {
  if (!input || !['off', 'preview', 'live'].includes(input.mode)) invalid();
  // Disabled means no endpoint, credentials, storage or requests are needed.
  if (input.mode === 'off') return Object.freeze({ enabled:false, mode:'off', baseURL:'', privacyUrl:'', supportUrl:'' });
  const url = address(input.baseURL, { service:true });
  if (input.mode === 'preview') {
    if (!loopback(url) || !['http:', 'https:'].includes(url.protocol)) invalid();
    return Object.freeze({ enabled:true, mode:'preview', baseURL:`${url.origin}/v2/`, privacyUrl:'', supportUrl:'' });
  }
  if (url.protocol !== 'https:' || loopback(url)) invalid();
  const privacy = address(input.privacyUrl), support = address(input.supportUrl);
  if ([privacy, support].some(link => link.protocol !== 'https:' || loopback(link))) invalid();
  return Object.freeze({ enabled:true, mode:'live', baseURL:`${url.origin}/v2/`, privacyUrl:privacy.href, supportUrl:support.href });
}
