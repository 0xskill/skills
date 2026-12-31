# Planning choices

These are editable defaults for drafting. They make no claim about engagement.

- Use 14 consecutive local calendar dates beginning with the requested start. For an
  explicit range use its first day. With no start, anchor to the first requested date,
  or use the next Monday strictly after today in the user's calendar if no dates are
  given. State the dates you used. Ask once if constraints conflict.
- With neither cadence nor days specified, draft six posts on days **1, 3, 5, 8, 10, 12**
  (the start is day 1). Given weekdays, use their occurrences in the window. Given
  only a count, distribute it across the allowed dates. Keep any supplied times.
- Begin with a concrete question the audience has, then answer it. Other useful slots
  include a worked step, a distinction readers miss, a question inviting an example,
  or a pointer to a supplied resource. Choose what the source supports. Each standalone
  post should work for a reader who missed the last one.
- Do not turn a theme into a dated announcement. Use conditional examples when no
  actual case is available. Give links a reader-facing purpose.

## Time and import

No time means an empty CSV field, a date alone in Markdown and an all-day event.
A time without a zone floats in the importing calendar's local time. For a supplied
IANA zone such as `Asia/Taipei`, CSV and Markdown keep the requested wall clock and
the event stores the corresponding UTC instant. Confirm ambiguous or nonexistent
clock times with the user. Multiple posts on one day are allowed. Untimed posts sort
first within that day and ties keep input order.

The [iCalendar format](https://www.rfc-editor.org/rfc/rfc5545.html) uses one VEVENT
per row. The summary combines format and topic. The description is the post and
`X-WEIGHTED-COUNT` stores its count. No alarms or invitations are created. The checker
parses this specific format and compares it with the recounted source. Import CSV
as UTF-8 with quoted multiline fields, treating copy as plain text.
