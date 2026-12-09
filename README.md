# TrueView Patient Journey

Kovux Dev, [12/9/26 2:16 PM]
TRUEVIEW — Premium Healthcare Management Platform

Frontend-Only Interactive Prototype

Act as a senior product designer and senior frontend engineer specializing in premium SaaS platforms, healthcare technology, and enterprise dashboards.

Build a complete, highly polished, interactive frontend prototype for TrueView, an AI-powered cancer patient journey management platform.

IMPORTANT: This is a hackathon prototype. Build FRONTEND ONLY. Do not implement a real backend, database, authentication server, or external medical integrations.

The application must look and feel like a real, production-grade healthcare SaaS platform.

⸻

1. PRODUCT VISION

TrueView is an intelligent platform designed to centralize and coordinate the entire journey of cancer patients, from initial diagnosis through treatment, chemotherapy sessions, medication management, appointments, hospitalization, and long-term follow-up.

The platform aims to help hospitals and medical teams:

• Centralize patient medical records.
• Track the complete patient journey.
• Organize chemotherapy sessions.
• Manage medications and hospital resources.
• Monitor appointments and treatment progress.
• Track reported side effects.
• Provide AI-assisted summaries and administrative insights.

The main concept:

“One platform. Every patient journey. Connected.”

2. BRAND IDENTITY

Brand name: TrueView

Use the existing TrueView logo provided as a visual reference. Preserve its identity and visual direction.

Brand personality:

• Premium
• Minimalist
• Innovative
• Trustworthy
• Scientific
• Human-centered
• Technology-driven

Color palette:

• Primary Purple: #7047EB
• Deep Purple: #512BCB
• Pure White: #FFFFFF
• Background: #F7F7FB
• Dark Navy: #151329
• Muted Gray: #858397
• Soft Lavender: #F0ECFF
• Success Green: #16A37A
• Warning Amber: #E9A23B
• Error Red: #DF5360

Use purple as the primary brand accent, not excessively.

Typography:
Use Inter or Geist.
Use clean typography, excellent spacing, and clear visual hierarchy.

Avoid:

• Generic hospital templates.
• Excessive gradients.
• Excessive rounded cards.
• Unnecessary animations.
• Cartoon medical illustrations.
• Generic AI-generated dashboard aesthetics.

The interface should feel like a premium product designed by a professional product team.

3. APPLICATION STRUCTURE

Create a complete dashboard application with a persistent sidebar and top navigation.

Sidebar:

• Overview
• Patients
• Treatment Plans
• Chemotherapy Sessions
• Appointments
• Medications
• Hospital Resources
• Reports & Analytics
• AI Assistant
• Settings

Sidebar footer:

• Current user profile
• User role
• Logout interface (visual prototype only)

Top navigation:

• Page title and breadcrumb.
• Global search.
• Notification center.
• Current date.
• User avatar and profile menu.

All navigation items must work and open their respective pages.

4. DASHBOARD — OVERVIEW

Create a premium executive dashboard.

Display key statistics:

• Total Patients
• Active Treatments
• Scheduled Chemotherapy Sessions
• Upcoming Appointments
• Patients Requiring Follow-up

Add:

1. Patient statistics chart.
2. Treatment activity chart.
3. Upcoming chemotherapy sessions.
4. Today’s appointments.
5. Recent patient activity.
6. Medication stock alerts.
7. Hospital resource availability.
8. Patient journey status distribution.

Include realistic fictional sample data.

The dashboard should provide a clear overview of hospital operations.

5. PATIENT MANAGEMENT

Create a complete patient management interface.

Patients page:

• Search patients.
• Filter by cancer type.
• Filter by treatment status.
• Filter by assigned doctor.
• Sort by registration date.
• Patient table with pagination.
• Add New Patient button.

Patient table columns:

• Patient ID
• Patient Name
• Age
• Cancer Type
• Assigned Doctor
• Treatment Status
• Last Appointment
• Actions

Create a detailed patient profile page with:

A. Personal Information

• Patient ID
• Full Name
• Age
• Gender
• Contact Information
• Emergency Contact

B. Medical Information

• Diagnosis
• Cancer Type

Kovux Dev, [12/9/26 2:16 PM]
• Diagnosis Date
• Disease Stage
• Assigned Oncologist
• Medical Notes

C. Patient Journey Timeline

Display a visual chronological timeline:

• Initial Registration
• Diagnosis
• Medical Consultation
• Medical Tests
• Treatment Plan Created
• Chemotherapy Sessions
• Follow-up Consultations

D. Treatment Progress

Show treatment progress, completed sessions, upcoming sessions, and treatment history.

E. Medical Documents

Create a document interface with fictional medical reports and analysis records.

F. Side Effects Monitoring

Display reported symptoms and their recorded status.

G. Activity History

Show all important changes and medical events in chronological order.

6. TREATMENT PLANS

Create a treatment management page.

Features:

• List of treatment plans.
• Assigned patients.
• Responsible oncologists.
• Treatment start dates.
• Treatment status.
• Planned number of sessions.
• Completed sessions.
• Progress indicators.

Create a detailed treatment plan view showing the treatment schedule and history.

All treatment plans are fictional and must be clearly marked as demonstration data.

7. CHEMOTHERAPY MANAGEMENT

Create a dedicated chemotherapy management module.

Display:

• Scheduled sessions.
• Completed sessions.
• Pending sessions.
• Cancelled sessions.

Create a calendar interface with daily, weekly, and monthly views.

Each chemotherapy session should include:

• Patient Name
• Patient ID
• Assigned Doctor
• Session Number
• Scheduled Date
• Scheduled Time
• Treatment Location
• Session Status

Allow users to:

• Add a session.
• Edit a session.
• Change session status.
• View session details.
• Filter sessions.

Create a session details drawer or modal.

8. APPOINTMENTS

Create a complete appointment management interface.

Include:

• Calendar view.
• Upcoming appointments.
• Today’s appointments.
• Completed appointments.
• Cancelled appointments.

Allow users to create, edit, and cancel appointments.

Each appointment should contain patient details, doctor, date, time, purpose, and status.

9. MEDICATION MANAGEMENT

Create a medication inventory dashboard.

Display:

• Total Medications.
• Available Stock.
• Low Stock.
• Out of Stock.

Medication table:

• Medication Name
• Medication Code
• Category
• Available Quantity
• Minimum Stock
• Expiration Date
• Stock Status

Features:

• Add medication.
• Edit medication.
• Update stock.
• Search medications.
• Filter by stock status.
• Display low-stock alerts.

Do not generate real medication prescriptions or dosage recommendations.

10. HOSPITAL RESOURCES

Create a hospital resource management interface.

Include:

• Chemotherapy treatment rooms.
• Available beds.
• Occupied beds.
• Treatment chairs.
• Available medical equipment.

Use visual availability indicators.

Allow the user to simulate resource allocation and availability changes.

11. REPORTS & ANALYTICS

Create a professional analytics dashboard.

Include:

• Total registered patients.
• Patient distribution by cancer type.
• Treatment completion statistics.
• Chemotherapy session statistics.
• Appointment statistics.
• Medication stock analysis.
• Monthly patient registration chart.
• Treatment activity trends.

Add date filters and export buttons with simulated frontend interactions.

12. AI ASSISTANT

Create a dedicated AI Assistant interface.

The design should feel like a premium clinical AI workspace.

Include:

• Chat interface.
• Conversation history.
• Suggested prompts.
• Patient context selector.
• AI response area.

Suggested prompts:

• Summarize a patient’s medical journey.
• Show upcoming chemotherapy sessions.
• Identify missing information in patient records.
• Summarize recent patient activity.
• Generate an administrative patient report.

The assistant must use predefined demonstration responses and simulated interactions.

IMPORTANT:
The AI assistant is for administrative summaries and information organization only. It must not diagnose cancer, prescribe medication, determine chemotherapy protocols, or replace medical professionals.

Kovux Dev, [12/9/26 2:16 PM]
Clearly label AI-generated content as simulated demonstration output.

13. INTERACTIONS AND FUNCTIONALITY

Although this is frontend-only, the application must be genuinely interactive.

Use React state and local mock data.

Implement:

• Working sidebar navigation.
• Search and filters.
• Functional tabs.
• Add, edit, and delete interactions for demonstration records.
• Functional modals and drawers.
• Calendar navigation.
• Interactive charts where appropriate.
• Notifications.
• Dropdown menus.
• Toast notifications.
• Form validation.
• Patient detail navigation.
• Dynamic dashboard statistics.
• Loading states where appropriate.
• Empty states.

Use localStorage to preserve demonstration changes after refreshing the browser.

All actions must work locally without requiring a server.

Do not create buttons that look functional but do nothing.

14. DEMONSTRATION DATA

Create a realistic fictional hospital dataset.

Include at least:

• 12 fictional patients.
• 6 fictional doctors.
• 8 treatment plans.
• 15 chemotherapy sessions.
• 12 appointments.
• 10 medications.
• 8 hospital resources.

Use fictional names and fictional medical records only.

Create different patient statuses:

• Active Treatment
• Under Observation
• Follow-up Required
• Treatment Completed

Ensure all statistics and tables are consistent with the demonstration dataset.

15. TECHNICAL REQUIREMENTS

Use:

• React
• TypeScript
• Tailwind CSS
• shadcn/ui
• Lucide React icons
• Recharts
• React Router

Use reusable components and a clean project structure.

Do not implement:

• Backend APIs.
• Supabase.
• PostgreSQL.
• Real authentication.
• Real medical integrations.
• External AI API calls.

Everything must run using local mock data.

16. RESPONSIVE DESIGN

The platform must work on:

• Desktop screens.
• Laptops.
• Tablets.
• Mobile phones.

Prioritize the desktop experience because the platform will be presented during a hackathon.

17. FINAL QUALITY REQUIREMENTS

The final result must:

1. Look like a premium enterprise healthcare SaaS product.
2. Have consistent branding across every page.
3. Include all the modules described above.
4. Have functional navigation and meaningful interactions.
5. Use realistic fictional data.
6. Have no broken links or empty placeholder pages.
7. Have consistent spacing, typography, and iconography.
8. Be visually polished enough for a live hackathon demonstration.

Do not stop after creating the dashboard.

Build the entire frontend application, including all pages, reusable components, mock data, and interactions.

Start by establishing the design system and application layout, then implement every module.

Final objective: Deliver a complete, interactive, frontend-only TrueView prototype that demonstrates the entire cancer patient management journey in a professional and convincing way.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e87342e9-e8be-4999-baa0-c9240b8d3b1d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
