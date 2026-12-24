insert into public.stations (code)
values ('PS5-01'), ('PS5-02'), ('PS5-03'), ('PS5-04')
on conflict (code) do nothing;
