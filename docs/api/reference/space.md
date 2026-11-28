# Space API

> Generated from `backend/app/api/v1/routes/space.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

8 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/space/available` | Available Slots |
| GET | `/api/v1/space` | List Slots |
| POST | `/api/v1/space` | Create Slot |
| POST | `/api/v1/space/{slot_id}/cancel` | Cancel Slot |
| POST | `/api/v1/space/book` | Book Slot |
| GET | `/api/v1/space/my-bookings` | My Bookings |
| GET | `/api/v1/space/{slot_id}/bookings` | Slot Bookings |
| DELETE | `/api/v1/space/bookings/{booking_id}` | Cancel Booking |

---

## GET `/api/v1/space/available`

**Available Slots**

Upcoming, not-cancelled space slots (member booking surface).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/space.py:39` |
| Operation ID | `available_slots_api_v1_space_available_get` |

**Calls into**

- `backend/app/services/space_service.py:35` — `list_slots`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SpaceSlotOut`](#spaceslotout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/space`

**List Slots**

Admin schedule view of desks/rooms (staff list).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/space.py:48` |
| Operation ID | `list_slots_api_v1_space_get` |

**Calls into**

- `backend/app/services/space_service.py:35` — `list_slots`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `include_past` | query | `boolean` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SpaceSlotOut`](#spaceslotout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/space`

**Create Slot**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/space.py:59` |
| Operation ID | `create_slot_api_v1_space_post` |

**Calls into**

- `backend/app/services/space_service.py:46` — `create_slot`

**Request body** (`application/json`): [`SpaceSlotCreate`](#spaceslotcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`SpaceSlotOut`](#spaceslotout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `422` | Slot capacity must be at least 1.; Slot needs a title (e.g. 'Desk 14').; ends_at must be after starts_at. |

## POST `/api/v1/space/{slot_id}/cancel`

**Cancel Slot**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/space.py:70` |
| Operation ID | `cancel_slot_api_v1_space__slot_id__cancel_post` |

**Calls into**

- `backend/app/services/space_service.py:74` — `cancel_slot`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `slot_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SpaceSlotOut`](#spaceslotout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Space slot not found. |
| `409` | Not a space slot. |

## POST `/api/v1/space/book`

**Book Slot**

Idempotently book a space slot on behalf of an active seat-holder. _(from `space_service.book_slot`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `book_space` |
| Handler | `backend/app/api/v1/routes/space.py:81` |
| Operation ID | `book_slot_api_v1_space_book_post` |

**Calls into**

- `backend/app/schemas/space.py:37` — `SpaceBookingOut`
- `backend/app/services/space_service.py:103` — `book_slot`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`SpaceBookingCreate`](#spacebookingcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SpaceBookingOut`](#spacebookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Active membership required to book space.; Active membership required to book.; No access to organization; Only seat-holders can book desks and rooms.; Payment due — cannot book new classes.; This action is not permitted for your role. |
| `404` | Membership not found.; Space slot not found. |
| `409` | Booking already in progress.; Class is cancelled.; Class is full.; Not a space slot. |

## GET `/api/v1/space/my-bookings`

**My Bookings**

A seat-holder's own desk/room bookings (self-service).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `book_space` |
| Handler | `backend/app/api/v1/routes/space.py:98` |
| Operation ID | `my_bookings_api_v1_space_my_bookings_get` |

**Calls into**

- `backend/app/schemas/space.py:26` — `SpaceSlotOut`
- `backend/app/schemas/space.py:37` — `SpaceBookingOut`
- `backend/app/services/space_service.py:134` — `my_slot_bookings`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SpaceBookingOut`](#spacebookingout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Active membership required to book space.; No access to organization; Only seat-holders can book desks and rooms.; This action is not permitted for your role. |
| `404` | Membership not found. |

## GET `/api/v1/space/{slot_id}/bookings`

**Slot Bookings**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/space.py:113` |
| Operation ID | `slot_bookings_api_v1_space__slot_id__bookings_get` |

**Calls into**

- `backend/app/services/space_service.py:129` — `slot_bookings`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `slot_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BookingWithMember`](#bookingwithmember)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Space slot not found. |
| `409` | Not a space slot. |

## DELETE `/api/v1/space/bookings/{booking_id}`

**Cancel Booking**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `book_space` |
| Handler | `backend/app/api/v1/routes/space.py:122` |
| Operation ID | `cancel_booking_api_v1_space_bookings__booking_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `booking_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

---

## Schemas

### BookingWithMember

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `booking_id` | `string` | yes |  | Booking Id |
| `class_session_id` | `string` | yes |  | Class Session Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |
| `status` | `string` | yes |  | Status |
| `reminder_created_at` | `string` (date-time)? | no |  | Reminder Created At |
| `reminder_email_accepted` | `boolean` | no | `False` | Reminder Email Accepted |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### SpaceBookingCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `slot_id` | `string` | yes |  | Slot Id |

### SpaceBookingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `booking_id` | `string` | yes |  | Booking Id |
| `status` | `string` | yes |  | Status |
| `slot` | [`SpaceSlotOut`](#spaceslotout) | yes |  |  |

### SpaceSlotCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | no |  | Ends At |
| `capacity` | `integer` | no | `1` | Capacity |

### SpaceSlotOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `category` | `string` | yes |  | Category |
| `title` | `string` | yes |  | Title |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | yes |  | Ends At |
| `capacity` | `integer` | yes |  | Capacity |
| `booked_count` | `integer` | yes |  | Booked Count |
| `cancelled` | `boolean` | yes |  | Cancelled |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
