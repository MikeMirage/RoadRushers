-- Enable the named job only after SMTP verification and a controlled trial.
select cron.alter_job(jobid,active:=false) from cron.job where jobname='prl-alpha-welcome';
