-- Read-only preflight for the hosted project. No account data is returned.
select
  not has_schema_privilege('authenticated','prl_private','usage')
    and not has_schema_privilege('anon','prl_private','usage') as tables_private,
  not has_function_privilege('anon','public.prl_load()','execute')
    and not has_function_privilege('anon','public.prl_save(bigint,text,jsonb)','execute')
    and not has_function_privilege('anon','public.prl_board(text)','execute') as anonymous_blocked,
  has_function_privilege('authenticated','public.prl_load()','execute')
    and has_function_privilege('authenticated','public.prl_save(bigint,text,jsonb)','execute')
    and has_function_privilege('authenticated','public.prl_board(text)','execute') as player_rpc,
  not has_function_privilege('authenticated','public.prl_verified_best(uuid,text,bigint,text,jsonb)','execute')
    and not has_function_privilege('anon','public.prl_verified_best(uuid,text,bigint,text,jsonb)','execute')
    and has_function_privilege('service_role','public.prl_verified_best(uuid,text,bigint,text,jsonb)','execute') as verifier_only;
