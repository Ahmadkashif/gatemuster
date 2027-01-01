-- The day of an approval, or of a sent roster, where the company was at that moment. A new time zone doesn't move it.
-- SQL can't work out a zone's day, so older rows stay empty here. They show the day in the company's zone,
-- and the first change of the zone saves that day.
alter table approval add column day text;
