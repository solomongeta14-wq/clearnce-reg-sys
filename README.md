# Ethiopian University Online Registration & Clearance Management System

A unified, role-based academic registration and clearance platform for Ethiopian Universities.

## Architecture
- **Shared Platform Backend (`server/`)**: Node.js + Express + `node:sqlite`, enforcing server-side RBAC, ownership checks, reference number generation, and audit/activity logging.
- **Shared Frontend (`client/`)**: React + TypeScript + Vite + Tailwind CSS with English/Amharic i18n support, responsive sidebar/topbar shell, and role-specific dashboard modules.

## Modules
1. **Student Dashboard** (Current & Graduating Students)
   - Dashboard Overview, My Profile, Academic Records, Semester Registration, Course Registration, My Timetable, My Clearance, Documents & Certificates, Notifications, Help & Support, Settings / Logout.
2. **Academic Advisor Dashboard** (Academic Advisors)
   - Dashboard, My Advisees, Pending Course Approvals, Student Academic Records, Advising Notes (private/staff-restricted), Registration History, Notifications, Reports (Authorized Scope), Profile / Logout.
3. **Department Head Dashboard** (Department Heads)
   - Dashboard, Department Students, Registration Approvals, Course Offerings, Academic Calendar, Clearance Reviews, Department Reports (with CSV export), Staff / Advisor Assignments, Notifications, Settings / Logout.
4. **Registrar Dashboard** (Registrar Officers & Registrar Managers)
   - Dashboard, Student Records, Admissions / Onboarding, Semester Registration, Registration Approvals (with Manager-only manual override), Academic Calendar, Clearance Management (with Manager-only final certification), Graduation Eligibility, Documents & Certificates, Reports & Analytics, Audit History.
5. **Library Clearance Dashboard** (Library Officers & Library Supervisors)
   - Dashboard, New Clearance Requests, Pending Reviews, Action Required, Cleared Students, Library Obligations, Reports, Staff Assignments (Supervisor), Notifications.
6. **Finance Office Dashboard** (Finance Officers & Finance Supervisors)
   - Dashboard, Financial Clearance Requests, Pending Verification, Outstanding Balances (Authorized), Payment Verification, Action Required, Cleared Records, Reports (with CSV export), Audit / Activity.
7. **Dormitory Clearance Dashboard** (Dormitory Officers & Residence Supervisors)
   - Dashboard, Clearance Requests, Room / Residence Records (Authorized), Pending Inspections, Key / Property Return, Action Required, Cleared Students, Reports, Staff Assignments (Supervisor).
8. **Property & Store Clearance Dashboard** (Property & Store Officers)
   - Dashboard, Clearance Requests, Assigned Items, Return Verification, Missing / Damaged Items, Action Required, Cleared Records, Inventory Integration, Reports.
9. **Student Affairs Dashboard** (Student Affairs Officers & Supervisors)
   - Dashboard, Clearance Requests, Pending Reviews, Action Required, Student Service Records (Restricted), Case Referrals, Completed Tasks, Reports, Notifications.
10. **System Administrator Dashboard** (System Administrators)
   - Dashboard, User Management, Roles & Permissions, University Structure, Academic Configuration, Clearance Workflow Templates, Notification Settings, Integrations, Import / Export Tools (Preview & Commit), Audit Logs, System Health, Backup Status, Settings.
11. **University Management Dashboard** (Executive Leadership / University Management)
   - Executive Overview, Registration Analytics, Clearance Analytics, Student Population, College / Department Comparison, Operational Performance, Reports & Exports (de-identified CSV), Executive Announcements.
12. **Admissions Office Dashboard** (Admissions Officers & Supervisors)
   - Dashboard, Admission Batches (CSV preview & commit), Admitted Students, Onboarding Progress, Document Verification, Correction Requests, Student ID Allocation (authorized), Import History, Reports, Notifications.
