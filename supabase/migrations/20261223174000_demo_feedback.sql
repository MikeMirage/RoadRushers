create table prl_private.demo_feedback (
  submission uuid primary key,
  received_at timestamptz not null default now(),
  version smallint not null default 1,
  ratings smallint[] not null check (
    array_ndims(ratings)=1 and array_lower(ratings,1)=1 and cardinality(ratings)=10
    and array_position(ratings,null) is null and 1<=all(ratings) and 5>=all(ratings)
  ),
  feedback text not null check (char_length(feedback)<=1500)
);
alter table prl_private.demo_feedback enable row level security;
revoke all on prl_private.demo_feedback from public, anon, authenticated;
comment on column prl_private.demo_feedback.ratings is 'v1: controls, speed, difficulty, rivals, circuits, graphics, sound, garage, rewards, replay intent';
create function public.prl_demo_feedback_v1(submission_id uuid, scores smallint[], notes text)
returns void language sql security definer set search_path = '' as $$
  insert into prl_private.demo_feedback(submission,ratings,feedback)
  values(submission_id,scores,btrim(notes))
  on conflict (submission) do nothing;
$$;
revoke all on function public.prl_demo_feedback_v1(uuid,smallint[],text) from public;
grant execute on function public.prl_demo_feedback_v1(uuid,smallint[],text) to anon,authenticated;
