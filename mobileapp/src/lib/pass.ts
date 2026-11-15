/** Member passes encode `acron:member:<member_id>`; the desk scanner reads it back. */
export const PASS_PREFIX = "acron:member:";

export const passPayload = (memberId: string) => `${PASS_PREFIX}${memberId}`;
