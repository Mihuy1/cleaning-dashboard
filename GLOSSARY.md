# Cleaning Dashboard

Operational scheduling domain for a home-cleaning shift supervisor managing same-day cleaner absences, shift reassignments, and cancellations.

## Language

### People

**Supervisor**:
The person who manages today's Shifts: marks Cleaners Absent or Active, and assigns, unassigns and cancels Shifts.
_Avoid_: Shift supervisor, manager, dispatcher, user

**Cleaner**:
A cleaning staff member who works Assigned Shifts within their Daily cap and Weekly cap and starts the day from their Home Area.
_Avoid_: Employee, worker, staff

**Customer**:
A home that receives cleaning visits in one Area and has a history of Customer Visits.
_Avoid_: Client, household, account

### Cleaner status

**Active**:
A Cleaner status meaning the Cleaner is working today and can be assigned Shifts.
_Avoid_: Working, on duty

**Absent**:
A Cleaner status the Supervisor sets when a Cleaner can't work today. Marking a Cleaner Absent moves all of their Shifts to Unassigned Shifts.
_Avoid_: Sick, off, unavailable

**Available**:
Able to take one particular Shift: Active, with no time overlap and enough Travel buffer around the Cleaner's other Shifts.
_Avoid_: Free, eligible

**Unavailable**:
Not able to take one particular Shift, because the Cleaner is Absent, the Shift overlaps another of their Shifts, or there isn't enough Travel buffer.
_Avoid_: Absent, blocked

### Shifts

**Shift**:
A scheduled cleaning time window for one Customer today: an Assigned Shift, an Unassigned Shift or a Cancelled Shift.
_Avoid_: Cleaning shift, job, appointment, booking

**Assigned Shift**:
A Shift that has one Cleaner.
_Avoid_: Covered shift, booked shift

**Unassigned Shift**:
A Shift with no Cleaner that is waiting to be assigned, either newly created, unassigned by the Supervisor, or moved from an Absent Cleaner.
_Avoid_: Open shift, uncovered shift, vacant shift

**Cancelled Shift**:
A Shift that will not happen. Cancelling is permanent for the day, unlike unassigning, which returns the Shift to Unassigned Shifts.
_Avoid_: Deleted shift, removed shift

**Customer Visit**:
A record of a completed cleaning by one Cleaner for a Customer on a past date.
_Avoid_: Past shift, visit log, history entry

### Hours

**Daily cap**:
The most hours a Cleaner should work in one day.
_Avoid_: Daily limit, max daily hours

**Weekly cap**:
The most hours a Cleaner should work in one week, counting hours worked earlier this week.
_Avoid_: Weekly limit, max weekly hours

**Overtime**:
The hours an assignment would put a Cleaner over their Daily cap or Weekly cap. Assigning a Shift that causes Overtime needs the Cleaner's consent.
_Avoid_: Extra hours

### Travel

**Area**:
One of the predefined Helsinki/Espoo service zones used to estimate Travel time.
_Avoid_: Postal area, district, zone, location

**Home Area**:
The Area a Cleaner starts the day from.
_Avoid_: Home postal area, base, starting area

**Travel time**:
The driving minutes from one Area to another.
_Avoid_: Commute, drive time

**Travel buffer**:
The Travel time that must fit between one of a Cleaner's Shifts ending and their next Shift starting.
_Avoid_: Gap, slack

### Assignment

**Candidate**:
A Cleaner being considered for one Unassigned Shift, whether Available or Unavailable.
_Avoid_: Replacement, option

**Familiar Cleaner**:
A Cleaner who has at least one Customer Visit with the Shift's Customer.
_Avoid_: Regular cleaner, preferred cleaner

**Ranking**:
The order Available Candidates are shown in: without Overtime first, then by most past Customer Visits with the Customer, then shortest Travel time, then fewest hours today.
_Avoid_: Score, best fit, sorting

**Downstream impact**:
How assigning a Candidate to one Unassigned Shift makes the other Unassigned Shifts harder to cover.
_Avoid_: Lookahead, side effect, knock-on effect

**Impact severity**:
How serious a Downstream impact is: Critical, Warning or Caution.
_Avoid_: Impact level, priority

### Screens

**Timeline**:
The view of every Cleaner's Assigned Shifts for today along one hour axis, one row per Cleaner.
_Avoid_: Schedule grid, calendar, Gantt

**Shift queue**:
The lists of Unassigned Shifts and Cancelled Shifts beside the Timeline.
_Avoid_: Backlog, inbox

**Assignment Drawer**:
The panel where the Supervisor sees the Candidates for one Unassigned Shift in Ranking order and assigns one.
_Avoid_: Assign modal, candidate list
