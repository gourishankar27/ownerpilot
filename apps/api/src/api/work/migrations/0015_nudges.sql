-- Until when a customer stays off the list of people to write to.
alter table work.customers add column nudge_after date;
