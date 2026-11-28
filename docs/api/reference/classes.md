# Classes API

> Generated from `backend/app/api/v1/routes/classes.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

12 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/classes` | List Classes |
| GET | `/api/v1/classes/my-bookings` | My Bookings |
| POST | `/api/v1/classes` | Create Class |
| POST | `/api/v1/classes/{class_id}/cancel` | Cancel Class |
| POST | `/api/v1/classes/{class_id}/check-in` | Trainer Check In |
| GET | `/api/v1/classes/{class_id}/bookings` | List Bookings |
| POST | `/api/v1/classes/{class_id}/bookings/{booking_id}/attend` | Mark Attended |
| POST | `/api/v1/classes/{class_id}/bookings/{booking_id}/no-show` | Mark No Show |
| POST | `/api/v1/classes/{class_id}/bookings/{booking_id}/cancel` | Cancel Booking By Staff |
| POST | `/api/v1/classes/{class_id}/waitlist` | Add To Waitlist |
| POST | `/api/v1/classes/book` | Book Class |
| DELETE | `/api/v1/classes/bookings/{booking_id}` | Cancel Booking |

---

## GET `/api/v1/classes`

**List Classes**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/classes.py:39` |
| Operation ID | `list_classes_api_v1_classes_get` |

**Calls into**

- `backend/app/services/classes_service.py:68` — `list_sessions`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ClassSessionOut`](#classsessionout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/classes/my-bookings`

**My Bookings**

A member's own bookings with their sessions (self-service).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/classes.py:47` |
| Operation ID | `my_bookings_api_v1_classes_my_bookings_get` |

**Calls into**

- `backend/app/schemas/classes.py:29` — `ClassSessionOut`
- `backend/app/schemas/classes.py:67` — `MyBookingOut`
- `backend/app/services/classes_service.py:125` — `_member_for`
- `backend/app/services/classes_service.py:460` — `list_my_bookings`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MyBookingOut`](#mybookingout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## POST `/api/v1/classes`

**Create Class**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_tasks` |
| Handler | `backend/app/api/v1/routes/classes.py:64` |
| Operation ID | `create_class_api_v1_classes_post` |

**Calls into**

- `backend/app/services/classes_service.py:45` — `create_session`

**Request body** (`application/json`): [`ClassSessionCreate`](#classsessioncreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ClassSessionOut`](#classsessionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Trainer not found in this org. |

## POST `/api/v1/classes/{class_id}/cancel`

**Cancel Class**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_tasks` |
| Handler | `backend/app/api/v1/routes/classes.py:74` |
| Operation ID | `cancel_class_api_v1_classes__class_id__cancel_post` |

**Calls into**

- `backend/app/services/classes_service.py:77` — `cancel_session`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ClassSessionOut`](#classsessionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Class session not found. |

## POST `/api/v1/classes/{class_id}/check-in`

**Trainer Check In**

Trainer marks themselves present, unlocking per-class payroll (Section 15.2). _(from `classes_service.trainer_check_in`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/classes.py:84` |
| Operation ID | `trainer_check_in_api_v1_classes__class_id__check_in_post` |

**Calls into**

- `backend/app/services/classes_service.py:320` — `trainer_check_in`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ClassSessionOut`](#classsessionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only the assigned trainer can check in.; This action is not permitted for your role.; You are not the assigned trainer. |
| `404` | Class session not found. |

## GET `/api/v1/classes/{class_id}/bookings`

**List Bookings**

Return all bookings for a session with member name/email. _(from `classes_service.list_bookings`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/classes.py:94` |
| Operation ID | `list_bookings_api_v1_classes__class_id__bookings_get` |

**Calls into**

- `backend/app/services/classes_service.py:429` — `list_bookings`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |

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
| `404` | Class session not found. |

## POST `/api/v1/classes/{class_id}/bookings/{booking_id}/attend`

**Mark Attended**

Mark a booked member present; records the visit as gym attendance.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/classes.py:103` |
| Operation ID | `mark_attended_api_v1_classes__class_id__bookings__booking_id__attend_post` |

**Calls into**

- `backend/app/schemas/classes.py:49` — `BookingOut`
- `backend/app/services/classes_service.py:339` — `mark_attended`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |
| `booking_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BookingOut`](#bookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Booking not found.; Class session not found. |
| `409` | Booking is cancelled. |

## POST `/api/v1/classes/{class_id}/bookings/{booking_id}/no-show`

**Mark No Show**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/classes.py:119` |
| Operation ID | `mark_no_show_api_v1_classes__class_id__bookings__booking_id__no_show_post` |

**Calls into**

- `backend/app/schemas/classes.py:49` — `BookingOut`
- `backend/app/services/classes_service.py:378` — `mark_no_show`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |
| `booking_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BookingOut`](#bookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Booking not found.; Class session not found.; Member not found. |
| `409` | A class can be marked no-show after it has ended.; Only booked members can be marked as a no-show. |

## POST `/api/v1/classes/{class_id}/bookings/{booking_id}/cancel`

**Cancel Booking By Staff**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/classes.py:133` |
| Operation ID | `cancel_booking_by_staff_api_v1_classes__class_id__bookings__booking_id__cancel_post` |

**Calls into**

- `backend/app/schemas/classes.py:49` — `BookingOut`
- `backend/app/services/classes_service.py:230` — `cancel_staff_booking`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |
| `booking_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BookingOut`](#bookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Booking not found.; Class session not found. |
| `409` | Only booked or waitlisted members can be removed.; Only upcoming class bookings can be removed by staff. |

## POST `/api/v1/classes/{class_id}/waitlist`

**Add To Waitlist**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Handler | `backend/app/api/v1/routes/classes.py:151` |
| Operation ID | `add_to_waitlist_api_v1_classes__class_id__waitlist_post` |

**Calls into**

- `backend/app/schemas/classes.py:49` — `BookingOut`
- `backend/app/services/classes_service.py:288` — `add_to_waitlist`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `class_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`WaitlistCreate`](#waitlistcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`BookingOut`](#bookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Class session not found.; Member not found in this gym. |
| `409` | Member already has an active booking for this class.; Only active members can be booked into a class.; Only upcoming classes can accept bookings. |

## POST `/api/v1/classes/book`

**Book Class**

Idempotent member booking (Section 13 applies to class bookings). _(from `classes_service.book_class`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `book_classes` |
| Handler | `backend/app/api/v1/routes/classes.py:165` |
| Operation ID | `book_class_api_v1_classes_book_post` |

**Calls into**

- `backend/app/schemas/classes.py:49` — `BookingOut`
- `backend/app/services/classes_service.py:136` — `book_class`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`BookingCreate`](#bookingcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BookingOut`](#bookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Active membership required to book.; No access to organization; Payment due — cannot book new classes.; This action is not permitted for your role. |
| `404` | Class session not found.; Membership not found. |
| `409` | Booking already in progress.; Class is cancelled.; Class is full.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## DELETE `/api/v1/classes/bookings/{booking_id}`

**Cancel Booking**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `book_classes` |
| Handler | `backend/app/api/v1/routes/classes.py:180` |
| Operation ID | `cancel_booking_api_v1_classes_bookings__booking_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/classes_service.py:211` — `cancel_booking`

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
| `403` | No access to organization; Not your booking.; This action is not permitted for your role. |
| `404` | Booking not found.; Class session not found. |

---

## Schemas

### BookingCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `class_session_id` | `string` | yes |  | Class Session Id |

### BookingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `class_session_id` | `string` | yes |  | Class Session Id |
| `member_id` | `string` | yes |  | Member Id |
| `status` | `string` | yes |  | Status |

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

### ClassSessionCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `trainer_member_id` | `string`? | no |  | Trainer Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | no |  | Ends At |
| `capacity` | `integer` | no | `20` | Capacity |

### ClassSessionOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `trainer_member_id` | `string`? | yes |  | Trainer Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | yes |  | Ends At |
| `capacity` | `integer` | yes |  | Capacity |
| `booked_count` | `integer` | yes |  | Booked Count |
| `trainer_checked_in` | `boolean` | yes |  | Trainer Checked In |
| `cancelled` | `boolean` | yes |  | Cancelled |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### MyBookingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `booking_id` | `string` | yes |  | Booking Id |
| `status` | `string` | yes |  | Status |
| `class_session` | [`ClassSessionOut`](#classsessionout) | yes |  |  |

### WaitlistCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
