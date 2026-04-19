// ── CONFIG ──────────────────────────────────────────────────────────────────
// TEACHER_EMAIL is stored in GAS Script Properties (Project Settings → Script Properties)
// Key: TEACHER_EMAIL  Value: teacher's Gmail address
const TEACHER_EMAIL        = PropertiesService.getScriptProperties().getProperty('TEACHER_EMAIL');
const LESSON_HOUR          = 19;
const LESSON_MINUTE        = 30;
const LESSON_DURATION_MIN  = 60;   // adjust if lesson is longer/shorter
const CALENDAR_EVENT_TITLE = 'JP Lesson with Miyako';
// 8:00 AM reminder → 19:30 - 08:00 = 11h30m = 690 minutes before event
const REMINDER_BEFORE_MIN  = 690;
// ────────────────────────────────────────────────────────────────────────────

function checkJPLesson() {
  const threads = GmailApp.search(
    `from:${TEACHER_EMAIL} newer_than:3d is:unread`
  );

  if (threads.length === 0) {
    console.log('No new email from teacher — nothing to do.');
    return;
  }

  const thursday = getNextThursday();
  const start    = new Date(thursday);
  start.setHours(LESSON_HOUR, LESSON_MINUTE, 0, 0);

  const end = new Date(start);
  end.setMinutes(end.getMinutes() + LESSON_DURATION_MIN);

  const calendar      = CalendarApp.getDefaultCalendar();
  const existingEvents = calendar.getEvents(start, end);
  const alreadyExists  = existingEvents.some(
    e => e.getTitle() === CALENDAR_EVENT_TITLE
  );

  if (!alreadyExists) {
    const event = calendar.createEvent(CALENDAR_EVENT_TITLE, start, end);
    event.addPopupReminder(REMINDER_BEFORE_MIN);
    console.log(`Event created: ${CALENDAR_EVENT_TITLE} on ${start}`);
  } else {
    console.log('Event already in calendar — skipping creation.');
  }

  // Mark emails as read so next run ignores them
  GmailApp.markThreadsRead(threads);
  console.log(`${threads.length} thread(s) marked as read.`);
}

// Returns the upcoming Thursday (never today even if today is Thursday)
function getNextThursday() {
  const today          = new Date();
  const dayOfWeek      = today.getDay(); // 0=Sun … 4=Thu … 6=Sat
  const daysUntil      = (4 - dayOfWeek + 7) % 7 || 7;
  const nextThursday   = new Date(today);
  nextThursday.setDate(today.getDate() + daysUntil);
  return nextThursday;
}

// Run this ONCE manually to register the two weekly triggers
function setupTriggers() {
  // Clear any existing triggers first to avoid duplicates
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));

  // Tuesday at 10:00 AM
  ScriptApp.newTrigger('checkJPLesson')
    .timeBased()
    .everyWeeks(1)
    .onWeekDay(ScriptApp.WeekDay.TUESDAY)
    .atHour(10)
    .create();

  // Wednesday at 10:00 AM
  ScriptApp.newTrigger('checkJPLesson')
    .timeBased()
    .everyWeeks(1)
    .onWeekDay(ScriptApp.WeekDay.WEDNESDAY)
    .atHour(10)
    .create();

  console.log('Triggers registered: Tuesday + Wednesday at 10 AM.');
}
