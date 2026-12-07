const React = require('react');
const { Resend } = require('resend');
const env = require('../config/env');

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

function ReadingReminderEmail({ name, date, readingsCount, remaining, appUrl }) {
  const displayName = name || 'there';
  const paragraphStyle = { color: '#344054', fontSize: '16px', lineHeight: '24px' };

  return React.createElement(
    'div',
    { style: { backgroundColor: '#f7f8fa', padding: '32px 16px', fontFamily: 'Arial, sans-serif' } },
    React.createElement(
      'div',
      { style: { backgroundColor: '#ffffff', borderRadius: '12px', margin: '0 auto', maxWidth: '520px', padding: '32px' } },
      React.createElement('p', { style: { color: '#159b85', fontSize: '13px', fontWeight: 700, letterSpacing: '1px' } }, 'SWEETY'),
      React.createElement('h1', { style: { color: '#152b3c', fontSize: '24px', margin: '16px 0' } }, 'A quick glucose log reminder'),
      React.createElement('p', { style: paragraphStyle }, `Hi ${displayName},`),
      React.createElement(
        'p',
        { style: paragraphStyle },
        `You have logged ${readingsCount} of 4 readings for ${date}. Add ${remaining} more to complete today's log.`
      ),
      React.createElement(
        'a',
        {
          href: appUrl,
          style: { backgroundColor: '#159b85', borderRadius: '8px', color: '#ffffff', display: 'inline-block', fontWeight: 700, padding: '12px 18px', textDecoration: 'none' },
        },
        'Log a reading'
      ),
      React.createElement('p', { style: { color: '#667085', fontSize: '13px', lineHeight: '20px', marginTop: '28px' } }, 'This is an automated reminder from Sweety Blood Glucose Tracker.')
    )
  );
}

async function sendDailyReadingReminder({ userId, name, email, date, readingsCount, remaining }) {
  if (!resend) {
    throw new Error('RESEND_API_KEY is not configured.');
  }
  if (!env.RESEND_FROM_EMAIL) {
    throw new Error('RESEND_FROM_EMAIL is not configured.');
  }

  const { data, error } = await resend.emails.send(
    {
      from: env.RESEND_FROM_EMAIL,
      to: email,
      subject: 'Reminder to log your blood glucose readings',
      react: React.createElement(ReadingReminderEmail, {
        name,
        date,
        readingsCount,
        remaining,
        appUrl: env.CLIENT_URL,
      }),
    },
    { idempotencyKey: `daily-reading-reminder-${userId}-${date}` }
  );

  if (error) {
    throw new Error(`Resend email failed: ${error.message}`);
  }

  return data;
}

module.exports = { ReadingReminderEmail, sendDailyReadingReminder };
