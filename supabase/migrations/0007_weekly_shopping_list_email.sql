-- Email semanal con la lista de compras (domingos 18:00 ART / 21:00 UTC),
-- a todos los miembros aceptados de cada despensa que tenga algo para reponer.
-- Corre enteramente en Postgres (pg_cron + pg_net), sin necesitar un servidor aparte.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.send_weekly_shopping_lists()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pantry record;
  v_items text;
  v_emails text[];
  v_html text;
  v_api_key text;
begin
  select decrypted_secret into v_api_key
  from vault.decrypted_secrets
  where name = 'resend_api_key'
  limit 1;

  if v_api_key is null then
    raise notice 'resend_api_key no configurada en el vault; se omite el envío';
    return;
  end if;

  for v_pantry in select id, nombre from public.pantries loop
    select string_agg(
      $h$<li style="list-style:none;margin:0 0 8px 0;padding:14px 16px;background:#fffaf3;border:1px solid #e9dcc4;border-radius:14px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.4;color:#2b2118;">$h$
        || $h$<span style="font-weight:600;">$h$ || nombre || $h$</span>$h$
        || $h$<span style="margin-left:8px;padding:2px 9px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;background:$h$
        || (case when cantidad <= 0 then '#f8dcd7' else '#f6e6c3' end)
        || $h$;color:$h$
        || (case when cantidad <= 0 then '#b23b30' else '#a9721a' end)
        || $h$;">$h$
        || (case when cantidad <= 0 then 'Sin stock' else 'Queda poco' end)
        || $h$</span>$h$
        || $h$<div style="margin-top:4px;font-size:12px;color:#8a7d6c;">$h$
        || (case when cantidad = 1 then 'Queda ' else 'Quedan ' end)
        || cantidad || ' '
        || (case when unidad = 'unidad' and cantidad <> 1 then 'unidades' else unidad::text end)
        || $h$</div>$h$
        || $h$</li>$h$,
      '' order by nombre
    )
    into v_items
    from public.products
    where pantry_id = v_pantry.id
      and (cantidad <= 0 or (umbral_alerta is not null and cantidad <= umbral_alerta));

    if v_items is null then
      continue;
    end if;

    select array_agg(distinct pr.email)
    into v_emails
    from public.pantry_members pm
    join public.profiles pr on pr.id = pm.user_id
    where pm.pantry_id = v_pantry.id and pm.estado = 'aceptado';

    if v_emails is null or array_length(v_emails, 1) = 0 then
      continue;
    end if;

    v_html :=
      $h$<div style="background:#f1e5d2;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">$h$ ||
      $h$<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">$h$ ||
      $h$<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fffaf3;border:1px solid #e9dcc4;border-radius:20px;">$h$ ||
      $h$<tr><td style="padding:28px 28px 0 28px;">$h$ ||
      $h$<p style="margin:0;font-size:22px;font-style:italic;color:#d9714e;font-family:Georgia,serif;">¿Queda?</p>$h$ ||
      $h$<p style="margin:6px 0 0 0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8a7d6c;">Lista de compras</p>$h$ ||
      $h$</td></tr>$h$ ||
      $h$<tr><td style="padding:6px 28px 20px 28px;">$h$ ||
      $h$<p style="margin:0;font-size:21px;font-weight:700;color:#2b2118;font-family:Georgia,serif;">$h$ || v_pantry.nombre || $h$</p>$h$ ||
      $h$</td></tr>$h$ ||
      $h$<tr><td style="padding:0 20px 20px 20px;">$h$ ||
      $h$<ul style="margin:0;padding:0;">$h$ || v_items || $h$</ul>$h$ ||
      $h$</td></tr>$h$ ||
      $h$<tr><td style="padding:16px 28px 26px 28px;border-top:1px solid #e9dcc4;">$h$ ||
      $h$<p style="margin:0;font-size:12px;color:#8a7d6c;">Se manda solo, todos los domingos a la tarde.</p>$h$ ||
      $h$</td></tr>$h$ ||
      $h$</table>$h$ ||
      $h$</td></tr></table>$h$ ||
      $h$</div>$h$;

    perform net.http_post(
      url := 'https://api.resend.com/emails',
      body := jsonb_build_object(
        'from', '¿Queda? <onboarding@resend.dev>',
        'to', v_emails,
        'subject', 'Lista de compras — ' || v_pantry.nombre,
        'html', v_html
      ),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || v_api_key
      )
    );
  end loop;
end;
$$;

revoke all on function public.send_weekly_shopping_lists() from public, anon, authenticated;

select cron.schedule(
  'weekly-shopping-list',
  '0 21 * * 0',
  $$select public.send_weekly_shopping_lists();$$
);
