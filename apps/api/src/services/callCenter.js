// ─── Call Center / Speedy.io Dialer status (PT-322 slice, 2026-12-04) ─────
// The dialer workspace exists so the state is visible and honest:
// telephony is DISABLED. No call can be placed from this platform today.
//
// Why: the Owner decided the Twilio ISV route (Option B, 2026-12-03) — he
// holds the master account classified ISV in Trust Hub, each company
// gets a subaccount with its own Secondary Profile, A2P brand and
// numbers. Three owner steps are his (account + billing, Trust Hub
// Primary Profile, ISV classification request — the classification
// itself takes days), and outbound calling additionally requires the
// TCPA/TSR legal review the Speedy.io blueprint itself mandates
// (consent evidence, DNC suppression, calling windows, recording
// notices, AI disclosure). Until those clear, this service reports
// DISABLED and the workspace shows the queue read-only.
//
// When the gates clear, activation is: TWILIO_ACCOUNT_SID +
// TWILIO_AUTH_TOKEN + TWILIO_CALLER_ID in the API environment, and the
// status below flips from the environment — never from a code edit
// that dresses the state up.
export function callCenterStatus() {
  const configured = Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_CALLER_ID,
  );
  return {
    telephony: configured ? 'CONFIGURED_NOT_ACTIVATED' : 'DISABLED',
    provider: 'TWILIO_ISV',
    providerNote:
      'Twilio ISV (Option B, decided 2026-12-03): the Owner holds the master account; per-company subaccounts carry their own Trust Hub Secondary Profile, A2P brand/campaigns and numbers.',
    gates: [
      { id: 'twilio-account', label: 'Twilio master account + billing (owner step)', done: configured },
      { id: 'trust-hub', label: 'Trust Hub Primary Profile + ISV classification (owner step, takes days)', done: false },
      { id: 'a2p', label: 'A2P brand + campaign registration per company', done: false },
      { id: 'legal', label: 'TCPA/TSR legal review — consent evidence, DNC suppression, calling windows, recording + AI disclosure', done: false },
    ],
    queueSource: 'Lead Center board (live CRM connections + bookings)',
  };
}
