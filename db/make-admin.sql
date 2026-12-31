-- Make someone an admin. They must have created an account on the site first.
-- Neon Console → project → branch → SQL Editor → replace the email → Run.
-- Do this on BOTH branches (main = live site, dev = dev site): each has its own accounts.
update public.profiles set role = 'admin' where lower(email) = lower('you@example.com');

-- Check who the admins are:
select email, name, role, created_at from public.profiles order by created_at;
