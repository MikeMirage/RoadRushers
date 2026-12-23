import {writeFile} from 'node:fs/promises';
import {messages,site,support} from './messages.mjs';
const table='role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"';
const row=(content,pad='0 7% 22px')=>`<tr><td style="padding:${pad}">${content}</td></tr>`;
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function renderMail(m){
  const img=site+'assets/prl/mail/'+(m.banner||'sprint')+'.png';
  const gift=m.gift?`<table ${table} bgcolor="#102944" style="border-radius:12px;background:#102944"><tr><td style="padding:18px 20px 19px;border-left:5px solid #ffcc50;border-radius:10px">
<div style="color:#ffda74;font-size:11px;line-height:16px;letter-spacing:1.6px;font-weight:bold">★ &nbsp; ALPHA GIFT</div>
<div style="color:#FFFFFF;font:bold italic 23px/28px Arial,Helvetica,sans-serif;letter-spacing:-.7px;padding:4px 0 7px">The Founders Edition</div>
<div style="color:#e2edf8;font-size:15px;line-height:22px">${escape(m.gift)}</div></td></tr></table>`:'';
  const foot=m.marketing?'{{sender_legal_name}} · {{sender_postal_address}}<br><a style="color:#37526c" href="{{unsubscribe_url}}">Unsubscribe</a>':
    (m.url===support?'Pocket Racing League':'Need help? <a style="color:#155293;font-weight:bold" href="'+support+'">Contact support</a>');
  const text=escape(m.body);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(m.subject)}</title></head>
<body bgcolor="#eff3f7" style="margin:0;padding:0;background:#eff3f7;font-family:Arial,Helvetica,sans-serif;color:#102944">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${m.gift?'Your account is ready. The Founders Edition is our thank-you for joining the alpha.':text}</div>
<table ${table}><tr><td align="center" style="padding:16px 0">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table ${table} bgcolor="#FFFFFF" style="background:#FFFFFF;max-width:600px;font-family:Arial,Helvetica,sans-serif">
${row(`<a href="${site}"><img src="${img}" width="600" alt="Pocket Racing League · pocketracingleague.com" style="display:block;width:100%;height:auto;border:0;color:#102944;font-size:18px"></a>`,'0')}
${row(`<div style="font-size:11px;line-height:16px;letter-spacing:1.7px;font-weight:bold;color:#0955a6"><span style="color:#e50812;font:bold italic 16px Arial;letter-spacing:0">///</span>&nbsp; ${m.tag.toUpperCase()}</div>
<h1 style="margin:8px 0 12px;color:#102944;font:900 italic 32px/36px Arial,Helvetica,sans-serif;letter-spacing:-1.3px">${escape(m.title)}</h1>
<p style="margin:0;color:#334c65;font:16px/24px Arial,Helvetica,sans-serif">${text}</p>`,'26px 7% 22px')}
${gift?row(gift):''}
${row(`<table ${table}><tr><td width="100%" align="center" bgcolor="#005dc4" style="background:#005dc4;border-radius:9px;border-bottom:4px solid #003b86;mso-padding-alt:16px 10px"><a href="${m.url}" style="display:block;padding:15px 8px;font:bold 17px/22px Arial,Helvetica,sans-serif;color:#FFFFFF;text-decoration:none">${m.action}&nbsp; &#8250;&#8250;</a></td></tr></table>`)}
${m.note?row(`<p style="font:14px/21px Arial,Helvetica,sans-serif;color:#52667c;margin:0">${escape(m.note)}</p>`):''}
${row(`<div style="border-top:1px solid #dfe7ef;padding-top:16px;color:#52667c;font:13px/21px Arial,Helvetica,sans-serif">${foot}<br><a style="color:#37526c;text-decoration:none" href="${site}">pocketracingleague.com</a></div>`)}
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>\n`;
}
for(const m of messages)await writeFile(new URL('en/'+m.id+'.html',import.meta.url),renderMail(m));
