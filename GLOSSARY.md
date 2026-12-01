# Cleaning Dashboard

Operational scheduling domain for a home-cleaning shift supervisor managing same-day cleaner absences, shift reassignments, and cancellations.

## Language

**Cleaner**:
A cleaning staff member who works assigned shifts within daily and weekly hour limits and starts the day from a home area.
_Avoid_: Employee, worker, staff

**Customer**:
A household that receives cleaning visits in a specific area and has a history of past visits.
_Avoid_: Client, household, account

**Shift**:
A scheduled cleaning time window for a single customer on the current day, either assigned to one cleaner, unassigned, or cancelled.
_Avoid_: Cleaning shift, job, appointment, booking

**Customer Visit**:
A historical record of a completed cleaning performed by a specific cleaner for a customer on a past date.
_Avoid_: Past shift, visit log, history entry

**Area**:
One of the predefined Helsinki/Espoo service zones used to estimate driving travel time between locations.
_Avoid_: Postal area, district, zone, location

**Familiar Cleaner**:
A cleaner who has at least one recorded past customer visit with the shift's customer.
_Avoid_: Regular cleaner, preferred cleaner

**Overtime**:
A condition where assigning a shift would push a cleaner over their daily or weekly hour cap, requiring employee consent.
_Avoid_: Extra hours
