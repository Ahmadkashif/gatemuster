-- What a company uses for each new event. One row in each workspace.
create table company (
  id text primary key,
  workspace_id text not null unique references organization(id) on delete cascade,
  tz text not null,
  phone text not null default '',
  rates text,                        -- null until the company enters its own
  figures text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table event (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  date text not null,
  status text not null default 'bid', -- bid, won, lost
  version integer not null default 1,
  doc text not null,                 -- venue, facts, figures, changes, rates, orders and roster
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index event_workspace on event (workspace_id, date);
create table event_step (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  event_id text not null references event(id) on delete cascade,
  version integer not null,
  label text not null,
  by_name text not null,
  doc text,                          -- the event before this step, for undo
  undone integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index event_step_event on event_step (event_id, version);
-- What was approved or sent. Never changed afterwards.
create table approval (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  event_id text not null references event(id) on delete cascade,
  kind text not null,                -- plan, roster
  number integer not null,
  by_name text not null,
  reason text not null default '',
  findings text not null default '[]',
  state text not null,               -- {doc, plan, people}
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (event_id, kind, number)
);
create index approval_workspace on approval (workspace_id, created_at);
create table guard (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  phone text not null default '',
  email text not null default '',
  lead integer not null default 0,
  trained integer not null default 0, -- trained as crowd manager
  license_ends text,
  answers text not null default '{}', -- by event: {number, ok, at}
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index guard_workspace on guard (workspace_id, name);
create table venue (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  venue text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index venue_workspace on venue (workspace_id, name);
-- The log of the night. A wrong line is struck out, never deleted.
create table night (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  event_id text not null references event(id) on delete cascade,
  kind text not null,                -- in, out, absent, move, note
  shift text,
  post text,
  text text not null default '',
  by_name text not null,
  struck text,                       -- who struck it out
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index night_event on night (event_id, created_at);
