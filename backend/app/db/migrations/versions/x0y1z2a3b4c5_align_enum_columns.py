"""Align PostgreSQL enum columns with application model types."""

from alembic import op
import sqlalchemy as sa

revision = "a7c2e9f4b6d1"
down_revision = "w9x0y1z2a3b5"
branch_labels = None
depends_on = None

SPECS = [('attendance', 'method', 'attendancemethod', ('MANUAL', 'QR', 'APP', 'CARD', 'BIOMETRIC')),
 ('attendance', 'source', 'attendancesource', ('FRONT_DESK', 'SELF', 'CLASS', 'SYSTEM')),
 ('campaigns', 'channel', 'campaignchannel', ('IN_APP', 'EMAIL', 'BOTH', 'SMS', 'WHATSAPP')),
 ('campaigns', 'status', 'campaignstatus', ('DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'CANCELLED')),
 ('campaign_deliveries', 'status', 'campaigndeliverystatus', ('PENDING', 'SENT', 'FAILED', 'SUPPRESSED')),
 ('campaign_deliveries', 'channel', 'campaignchannel', ('IN_APP', 'EMAIL', 'BOTH', 'SMS', 'WHATSAPP')),
 ('member_celebrations', 'kind', 'celebrationkind', ('BIRTHDAY', 'ANNIVERSARY', 'VISITS')),
 ('gym_challenges', 'goal_type', 'challengegoaltype', ('VISITS', 'CLASSES', 'STREAK')),
 ('gym_challenges', 'status', 'challengestatus', ('DRAFT', 'PUBLISHED', 'PAUSED', 'COMPLETED', 'ARCHIVED')),
 ('member_challenge_progress', 'status', 'challengeprogressstatus', ('ACTIVE', 'COMPLETED')),
 ('inactivity_ladder_progress', 'status', 'ladderstatus', ('FIRED', 'COMPLETED', 'SKIPPED')),
 ('inbox_conversations',
  'channel',
  'channel',
  ('WHATSAPP',
   'SMS',
   'EMAIL',
   'INSTAGRAM',
   'MESSENGER',
   'LINE',
   'WECHAT',
   'TELEGRAM',
   'WEB_CHAT',
   'PHONE',
   'WALK_IN',
   'OTHER')),
 ('inbox_conversations', 'status', 'conversationstatus', ('OPEN', 'PENDING', 'SNOOZED', 'RESOLVED')),
 ('inbox_messages', 'direction', 'messagedirection', ('INBOUND', 'OUTBOUND')),
 ('inbox_messages', 'sender_kind', 'senderkind', ('CONTACT', 'STAFF', 'AI', 'SYSTEM')),
 ('inbox_messages',
  'channel',
  'channel',
  ('WHATSAPP',
   'SMS',
   'EMAIL',
   'INSTAGRAM',
   'MESSENGER',
   'LINE',
   'WECHAT',
   'TELEGRAM',
   'WEB_CHAT',
   'PHONE',
   'WALK_IN',
   'OTHER')),
 ('organization_members',
  'status_before_freeze',
  'memberstatus',
  ('PENDING_PAYMENT',
   'PENDING_APPROVAL',
   'PENDING_ACTIVATION',
   'ACTIVE',
   'GRACE',
   'EXPIRED',
   'FROZEN',
   'CANCELLED',
   'BANNED')),
 ('notifications',
  'category',
  'notificationkind',
  ('APPROVAL',
   'RECEIPT',
   'RECEIPT_REVIEW',
   'PAYMENT',
   'TASK',
   'MEMBERSHIP',
   'CASH',
   'ONBOARDING',
   'CELEBRATION',
   'WINBACK',
   'NPS',
   'CHALLENGE',
   'STREAK',
   'CAMPAIGN',
   'SYSTEM')),
 ('nps_surveys', 'milestone', 'npsmilestone', ('DAY_7', 'DAY_30', 'DAY_90')),
 ('nps_surveys', 'status', 'npsstatus', ('SENT', 'RESPONDED', 'SKIPPED')),
 ('onboarding_journeys', 'status', 'onboardingstatus', ('ACTIVE', 'PAUSED', 'COMPLETED', 'OPTED_OUT')),
 ('onboarding_milestone_progress', 'status', 'milestonestatus', ('PENDING', 'COMPLETED', 'SKIPPED')),
 ('subscriptions',
  'status_before_freeze',
  'subscriptionstatus',
  ('ACTIVE', 'GRACE', 'EXPIRED', 'FROZEN', 'CANCELLED')),
 ('visitors', 'kind', 'visitorkind', ('DAY_PASS', 'GUEST', 'TRIAL', 'WALK_IN', 'OTHER')),
 ('visitors', 'method', 'paymentmethod', ('CARD', 'CASH', 'BANK_TRANSFER', 'MOBILE_WALLET', 'INVOICE')),
 ('lockers', 'status', 'lockerstatus', ('FREE', 'OCCUPIED')),
 ('win_back_attempts', 'status', 'winbackstatus', ('CONTACTED', 'RECOVERED', 'LOST'))]

def upgrade():
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return
    quote = bind.dialect.identifier_preparer.quote
    for table, column, name, values in SPECS:
        sa.Enum(*values, name=name).create(bind, checkfirst=True)
        op.execute(f"ALTER TABLE {quote(table)} ALTER COLUMN {quote(column)} TYPE {quote(name)} USING upper({quote(column)}::text)::{quote(name)}")

def downgrade():
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return
    quote = bind.dialect.identifier_preparer.quote
    for table, column, name, values in reversed(SPECS):
        op.execute(f"ALTER TABLE {quote(table)} ALTER COLUMN {quote(column)} TYPE VARCHAR USING {quote(column)}::text")
