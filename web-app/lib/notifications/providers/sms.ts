interface SmsParams {
  to: string;
  body: string;
}

/**
 * Pluggable SMS provider.
 * 
 * Set SMS_PROVIDER env var to switch providers:
 * - 'twilio': Use Twilio (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 * - 'msg91': Use MSG91 (requires MSG91_AUTH_KEY, MSG91_SENDER_ID)
 * - default: Console log (development mode)
 */
export async function sendSms(params: SmsParams): Promise<void> {
  const { to, body } = params;
  const provider = process.env.SMS_PROVIDER;

  switch (provider) {
    case 'twilio': {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const from = process.env.TWILIO_FROM_NUMBER;

      if (!accountSid || !authToken || !from) {
        console.warn('[SMS] Twilio credentials not configured. Logging instead.');
        console.log(`[SMS] To: ${to} | Body: ${body}`);
        return;
      }

      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({ To: to, From: from, Body: body }).toString(),
        }
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Twilio SMS failed: ${error}`);
      }
      break;
    }

    case 'msg91': {
      const authKey = process.env.MSG91_AUTH_KEY;
      const senderId = process.env.MSG91_SENDER_ID || 'MYSTRY';

      if (!authKey) {
        console.warn('[SMS] MSG91 credentials not configured. Logging instead.');
        console.log(`[SMS] To: ${to} | Body: ${body}`);
        return;
      }

      const response = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          'authkey': authKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: senderId,
          route: '4',
          country: '91',
          sms: [{ message: body, to: [to] }],
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`MSG91 SMS failed: ${error}`);
      }
      break;
    }

    default:
      // Development mode — log to console
      console.log(`[SMS] To: ${to} | Body: ${body}`);
  }
}
