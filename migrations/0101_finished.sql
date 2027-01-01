-- When a plan was first approved or a roster first sent. From then on only an owner can remove the event.
alter table event add column finished_at text;

-- Approvals are never deleted apart from their event, so they know it for every older event.
update event set finished_at = (select min(a.created_at) from approval a where a.event_id = event.id);

-- From now on the database sets it, so no route can forget it.
create trigger event_finished after insert on approval
begin update event set finished_at = coalesce(finished_at, new.created_at) where id = new.event_id; end;
