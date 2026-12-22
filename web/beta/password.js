export const minLength=8;

export function passwordIssue(password,repeat,current){
  if(password.length<minLength)return 'Usa al menos 8 caracteres.';
  if(password!==repeat)return 'Las contraseñas no coinciden.';
  if(password===current)return 'Elige una contraseña distinta de la actual.';
  return '';
}

// Supabase implicit flow returns tokens in the fragment, never in the query.
export function takeRecovery(location,history){
  const params=new URLSearchParams(location.hash.slice(1));
  if(params.get('type')!=='recovery'&&!params.has('error_code')&&!params.has('error'))return null;
  history.replaceState(null,'',location.pathname);
  const access_token=params.get('access_token'),refresh_token=params.get('refresh_token');
  if(params.has('error')||params.has('error_code')||!access_token||!refresh_token)return {expired:true};
  return {access_token,refresh_token};
}

export async function openRecovery(client,tokens){
  if(tokens.expired)throw {code:'otp_expired'};
  // Check with Auth before setSession can try to refresh an expired link.
  const check=await client.getUser(tokens.access_token);
  if(check.error)throw check.error;
  const {data,error}=await client.setSession(tokens);
  if(error)throw error;
  if(!data.user?.email||data.user.id!==check.data.user.id)throw {code:'otp_expired'};
  return data.user;
}

export async function changePassword(client,user,current,password){
  const {data,error}=await client.signInWithPassword({email:user.email,password:current});
  if(error)throw error;
  if(data.user?.id!==user.id)throw {code:'invalid_credentials'};
  const result=await client.updateUser({password,current_password:current});
  if(result.error)throw result.error;
}
