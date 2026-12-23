// A home-screen launch must return to the same edition. Keep the root app
// unchanged and resolve the shared icons one level above each manifest.
export function editionPage(html,base,edition){
  const suffix=edition==='demo'?'Demo':'Alpha';
  const shortName='PRL '+suffix;
  const manifest={
    ...base,name:base.name+' · '+suffix,short_name:shortName,
    start_url:'./',scope:'./',
    icons:base.icons.map(icon=>({...icon,src:'../'+icon.src}))
  };
  const page=html.replace(/(<link rel="manifest" href=")[^"]*prl\.webmanifest"/,'$1./prl.webmanifest"')
    .replace('name="apple-mobile-web-app-title" content="PRL"', 'name="apple-mobile-web-app-title" content="'+shortName+'"')
    .replace('<title>PRL · Pocket Racing League</title>','<title>'+manifest.name+'</title>');
  if(!page.includes('rel="manifest" href="./prl.webmanifest"'))throw Error('Missing edition manifest');
  return {page,manifest};
}
