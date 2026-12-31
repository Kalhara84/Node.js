# Node.js Full-Stack Projects

## Description

This repository is a collection of full-stack Node.js web applications built with Express, React, TypeScript, PostgreSQL, MySQL, and MongoDB. It includes Payroll and Attendance Management systems (`Payroll`, `Payroll_II`, `REACT_PASAN_WO_MODEL_FROM_CHATGPT`), Expire and User Management apps (`CRUD`, `Jwafrica`), Customer Management apps (`MySql`, `PostgreSQL`), a MERN stack user CRUD app (`MERN CURD`), and a TypeScript/Vite starter project (`STRBF_Test`).

## Features

1. **User Authentication & Permissions**: Login with JWT or cookie sessions, password hashing (`bcryptjs` and legacy `unix-crypt-td-js`), and role-based user rights management.
2. **Employee & Department Management**: Create, view, edit, and filter employees and departments.
3. **Attendance & Shift Tracking**: Upload attendance files, correct daily attendance, manage daily shifts, holidays, night attendance, and run attendance inquiries.
4. **Payroll Processing & Payslips**: Manage monthly, permanent, and direct transactions, employee loans, overtime and no-pay transfers, pay calculations, month-end processing, and multilingual payslips (English, Sinhala, Tamil) with PDF and Excel export.
5. **Customer Management**: Full CRUD for customers with lookup tables, next-code generation, and JSON data import for both MySQL and PostgreSQL.
6. **Expire Tracking Module**: Create and edit expire headers and line items with an inline "Add Location" pop-up modal.
7. **Dashboard & Reporting**: Overview cards, charts, and printable/exportable reports.
8. **MERN User CRUD**: Basic MongoDB, Express, React, and Node.js user management app.

## Built With

- **Backend**: Node.js, Express.js (JavaScript & TypeScript)
- **Frontend**: React (Vite & Create React App), TypeScript + Vite, Vanilla JS + Bootstrap 5, Tailwind CSS
- **Database**: PostgreSQL, MySQL, MongoDB

## Libraries Used

### Backend

- `express` — Web framework for building REST APIs and handling routes.
- `cors` — Middleware to enable Cross-Origin Resource Sharing between frontend and backend.
- `dotenv` — Loads environment variables from `.env` files.
- `pg` — PostgreSQL client for connection pooling and SQL queries.
- `mysql2` — MySQL client for connection pooling and SQL queries.
- `sequelize` & `pg-hstore` — ORM for PostgreSQL models and data serialization (`Jwafrica`).
- `mongoose` — ODM for connecting to and modeling MongoDB collections (`MERN CURD`).
- `bcryptjs` — Hashes and verifies user passwords securely.
- `jsonwebtoken` — Generates and verifies JWT tokens for authentication.
- `unix-crypt-td-js` — Verifies legacy Unix crypt passwords (`Payroll_II`).
- `helmet` — Adds security-related HTTP headers (`Jwafrica`).
- `morgan` — Logs incoming HTTP requests (`Jwafrica`).
- `tsx`, `typescript`, `@types/*` — Runs and type-checks TypeScript backend code.
- `nodemon` — Automatically restarts the backend server during development.

### Frontend

- `react` & `react-dom` — UI library for building component-based interfaces.
- `react-router-dom` — Client-side routing and navigation.
- `axios` — HTTP client for API requests (`MERN CURD`).
- `bootstrap` & `bootstrap-icons` — UI styling framework and icon set.
- `tailwindcss` & `@tailwindcss/vite` — Utility-first CSS framework (`MySql`, `PostgreSQL`).
- `lucide-react` — Lightweight icon library for React (`MySql`, `PostgreSQL`).
- `jquery` & `select2` / `select2-bootstrap-5-theme` — Searchable dropdown menus (`Payroll_II`, `STRBF_Test`).
- `jspdf` & `jspdf-autotable` — Generates downloadable PDF reports and tables (`Payroll_II`, `STRBF_Test`).
- `xlsx` — Reads and exports Excel spreadsheets (`Payroll_II`, `STRBF_Test`).
- `vite` & `@vitejs/plugin-react` — Fast development server and production bundler.
- `react-scripts` & `web-vitals` — Create React App scripts and performance metrics (`MERN CURD`).
- `typescript`, `@types/react`, `@types/react-dom`, `@types/jquery`, `@types/select2` — TypeScript compiler and type definitions.

## How to Run & Configure

Each sub-project has its own `backend/` and `frontend/` folders. Choose a sub-project folder (for example `Payroll_II`, `CRUD`, `Jwafrica`, `MySql`, or `PostgreSQL`) and follow the steps below.

### Backend

1. Go to the sub-project's `backend/` folder and install packages:
   ```bash
   cd <project>/backend
   npm install
   ```
2. Copy `.env.example` to `.env` (if present) and update the values for your machine:
   - `PORT` — API server port (e.g. `5000` or `3001`)
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` — PostgreSQL (`5432`) or MySQL (`3306`) connection details
   - `JWT_SECRET` or `AUTH_SECRET` — Long random secret for signing login tokens
   - `FRONTEND_URL` or `CLIENT_URL` — Frontend URL for CORS (e.g. `http://localhost:5173` or `http://localhost:3000`)
3. Set up the database (varies by project):
   - For `CRUD`, `Jwafrica`, `MySql`, `PostgreSQL`: create an empty database and run `npm run db:setup` (and `npm run db:import-customers` if needed).
   - For `Payroll`, `Payroll_II`, `REACT_PASAN_WO_MODEL_FROM_CHATGPT`: import the `.sql` file in `db/` or `database/` into PostgreSQL, and run any migration scripts in `Payroll_II/backend/scripts/`.
4. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend

1. Open a second terminal in the sub-project's `frontend/` folder and install packages:
   ```bash
   cd <project>/frontend
   npm install
   ```
2. Copy `.env.example` to `.env` (if present) and configure the API URL:
   - `VITE_API_URL` (or `API_URL` in `Payroll`) — Backend API URL (leave empty to use the Vite `/api` proxy in development, or set e.g. `http://localhost:3001/api`).
3. Start the frontend app:
   ```bash
   npm run dev
   ```
   *(For `MERN CURD/frontend`, run `npm start` instead.)*

## Project Structure

```text
Node.js/
├── CRUD/
│   ├── backend/
│   │   ├── seed/
│   │   │   └── customers.json
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── auth.js
│   │   ├── customers.js
│   │   ├── db.js
│   │   ├── expire.js
│   │   ├── import-customers.js
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   ├── server.js
│   │   ├── setup.js
│   │   └── users.js
│   ├── frontend/
│   │   ├── public/
│   │   │   └── assets/
│   │   │       ├── bootstrap/
│   │   │       │   └── bootstrap-5.3.3.min.css
│   │   │       ├── css/
│   │   │       │   ├── expire.css
│   │   │       │   ├── jw-fonts.css
│   │   │       │   ├── jw-login.css
│   │   │       │   └── jw-theme.css
│   │   │       ├── fonts/
│   │   │       │   └── jw/
│   │   │       │       ├── inter-latin-400-normal.woff2
│   │   │       │       ├── inter-latin-500-normal.woff2
│   │   │       │       ├── inter-latin-600-normal.woff2
│   │   │       │       ├── inter-latin-700-normal.woff2
│   │   │       │       ├── playfair-display-latin-500-normal.woff2
│   │   │       │       ├── playfair-display-latin-600-normal.woff2
│   │   │       │       └── playfair-display-latin-700-normal.woff2
│   │   │       ├── icons/
│   │   │       │   └── bootstrap-icons/
│   │   │       │       ├── fonts/
│   │   │       │       │   ├── bootstrap-icons.woff
│   │   │       │       │   └── bootstrap-icons.woff2
│   │   │       │       └── bootstrap-icons.min.css
│   │   │       └── img/
│   │   │           ├── bangle.svg
│   │   │           ├── diamond.svg
│   │   │           ├── earring.svg
│   │   │           ├── hero-art.svg
│   │   │           ├── jw-logo.svg
│   │   │           ├── login-bg.svg
│   │   │           ├── necklace.svg
│   │   │           └── ring.svg
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Layout.jsx
│   │   │   │   └── Modal.jsx
│   │   │   ├── pages/
│   │   │   │   ├── CustomerFormPage.jsx
│   │   │   │   ├── CustomerListPage.jsx
│   │   │   │   ├── DashboardPage.jsx
│   │   │   │   ├── ExpireFormPage.jsx
│   │   │   │   ├── ExpireListPage.jsx
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── UserFormPage.jsx
│   │   │   │   └── UserListPage.jsx
│   │   │   ├── App.jsx
│   │   │   ├── api.js
│   │   │   ├── helpers.js
│   │   │   └── main.jsx
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── vite.config.js
│   └── README.md
├── Jwafrica/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── db.js
│   │   │   │   └── env.js
│   │   │   ├── controllers/
│   │   │   │   ├── authController.js
│   │   │   │   ├── dashboardController.js
│   │   │   │   ├── expireController.js
│   │   │   │   └── userController.js
│   │   │   ├── middleware/
│   │   │   │   ├── auth.js
│   │   │   │   └── errorHandler.js
│   │   │   ├── models/
│   │   │   │   ├── Excmast.js
│   │   │   │   ├── Exhmast.js
│   │   │   │   ├── Exlmast.js
│   │   │   │   ├── Exlocmast.js
│   │   │   │   ├── Expmast.js
│   │   │   │   ├── Exsmast.js
│   │   │   │   ├── GGenmast.js
│   │   │   │   ├── Usdmast.js
│   │   │   │   └── index.js
│   │   │   ├── routes/
│   │   │   │   └── index.js
│   │   │   ├── seeders/
│   │   │   │   └── setup.js
│   │   │   ├── utils/
│   │   │   │   ├── httpError.js
│   │   │   │   ├── password.js
│   │   │   │   ├── time.js
│   │   │   │   └── validate.js
│   │   │   ├── app.js
│   │   │   └── server.js
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   └── package.json
│   ├── frontend/
│   │   ├── public/
│   │   │   └── assets/
│   │   │       ├── bootstrap/
│   │   │       │   └── bootstrap-5.3.3.min.css
│   │   │       ├── css/
│   │   │       │   ├── expire.css
│   │   │       │   ├── jw-fonts.css
│   │   │       │   ├── jw-login.css
│   │   │       │   └── jw-theme.css
│   │   │       ├── fonts/
│   │   │       │   └── jw/
│   │   │       │       ├── inter-latin-400-normal.woff2
│   │   │       │       ├── inter-latin-500-normal.woff2
│   │   │       │       ├── inter-latin-600-normal.woff2
│   │   │       │       ├── inter-latin-700-normal.woff2
│   │   │       │       ├── playfair-display-latin-500-normal.woff2
│   │   │       │       ├── playfair-display-latin-600-normal.woff2
│   │   │       │       └── playfair-display-latin-700-normal.woff2
│   │   │       ├── icons/
│   │   │       │   └── bootstrap-icons/
│   │   │       │       ├── fonts/
│   │   │       │       │   ├── bootstrap-icons.woff
│   │   │       │       │   └── bootstrap-icons.woff2
│   │   │       │       └── bootstrap-icons.min.css
│   │   │       └── img/
│   │   │           ├── bangle.svg
│   │   │           ├── diamond.svg
│   │   │           ├── earring.svg
│   │   │           ├── hero-art.svg
│   │   │           ├── jw-logo.svg
│   │   │           ├── login-bg.svg
│   │   │           ├── necklace.svg
│   │   │           └── ring.svg
│   │   ├── src/
│   │   │   ├── api/
│   │   │   │   └── client.js
│   │   │   ├── components/
│   │   │   │   ├── AddLocationModal.jsx
│   │   │   │   ├── ConfirmDelete.jsx
│   │   │   │   ├── Layout.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   └── ProtectedRoute.jsx
│   │   │   ├── context/
│   │   │   │   ├── AuthContext.jsx
│   │   │   │   └── FlashContext.jsx
│   │   │   ├── pages/
│   │   │   │   ├── DashboardPage.jsx
│   │   │   │   ├── ExpireFormPage.jsx
│   │   │   │   ├── ExpireListPage.jsx
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── UserFormPage.jsx
│   │   │   │   └── UserListPage.jsx
│   │   │   ├── utils/
│   │   │   │   └── format.js
│   │   │   ├── App.jsx
│   │   │   ├── config.js
│   │   │   └── main.jsx
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── vite.config.js
│   └── README.md
├── MERN CURD/
│   ├── backend/
│   │   ├── Controller/
│   │   │   └── UserController.js
│   │   ├── Model/
│   │   │   └── UserModel.js
│   │   ├── Route/
│   │   │   └── UserRoute.js
│   │   ├── app.js
│   │   ├── package-lock.json
│   │   └── package.json
│   └── frontend/
│       ├── build/
│       │   ├── static/
│       │   │   ├── css/
│       │   │   │   ├── main.dbfde784.css
│       │   │   │   └── main.dbfde784.css.map
│       │   │   └── js/
│       │   │       ├── main.52275ed2.js
│       │   │       ├── main.52275ed2.js.LICENSE.txt
│       │   │       └── main.52275ed2.js.map
│       │   ├── asset-manifest.json
│       │   ├── favicon.ico
│       │   ├── index.html
│       │   ├── logo192.png
│       │   ├── logo512.png
│       │   ├── manifest.json
│       │   └── robots.txt
│       ├── public/
│       │   ├── favicon.ico
│       │   ├── index.html
│       │   ├── logo192.png
│       │   ├── logo512.png
│       │   ├── manifest.json
│       │   └── robots.txt
│       ├── src/
│       │   ├── components/
│       │   │   ├── AddUser/
│       │   │   │   └── AddUser.js
│       │   │   ├── Home/
│       │   │   │   └── Home.js
│       │   │   ├── Nav/
│       │   │   │   ├── Nav.js
│       │   │   │   └── nav.css
│       │   │   ├── User/
│       │   │   │   └── User.js
│       │   │   └── UserDetails/
│       │   │       ├── UserDetails.js
│       │   │       └── userDetails.css
│       │   ├── App.css
│       │   ├── App.js
│       │   ├── App.test.js
│       │   ├── index.css
│       │   ├── index.js
│       │   ├── logo.svg
│       │   ├── reportWebVitals.js
│       │   └── setupTests.js
│       ├── .gitignore
│       ├── README.md
│       ├── package-lock.json
│       └── package.json
├── MySql/
│   ├── backend/
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── customersController.js
│   │   │   ├── dashboardController.js
│   │   │   └── usersController.js
│   │   ├── migrations/
│   │   │   └── 001_initial.sql
│   │   ├── models/
│   │   │   ├── customersModel.js
│   │   │   ├── dashboardModel.js
│   │   │   └── usersModel.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── customersRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   └── usersRoutes.js
│   │   ├── seed/
│   │   │   ├── customers.json
│   │   │   └── lookups.json
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .env.postgresql.backup
│   │   ├── .gitignore
│   │   ├── auth.js
│   │   ├── db.js
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   ├── server.js
│   │   └── setup.js
│   ├── frontend/
│   │   ├── public/
│   │   │   └── images/
│   │   │       └── farm.jpg
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Layout.jsx
│   │   │   │   └── Modal.jsx
│   │   │   ├── pages/
│   │   │   │   ├── CustomerFormPage.jsx
│   │   │   │   ├── CustomerListPage.jsx
│   │   │   │   ├── DashboardPage.jsx
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── UserFormPage.jsx
│   │   │   │   └── UserListPage.jsx
│   │   │   ├── App.jsx
│   │   │   ├── api.js
│   │   │   ├── helpers.js
│   │   │   ├── main.jsx
│   │   │   └── styles.css
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── vite.config.js
│   ├── .gitignore
│   └── README.md
├── Payroll/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   ├── auth.controller.js
│   │   │   │   ├── dashboard.controller.js
│   │   │   │   └── employee.controller.js
│   │   │   ├── lib/
│   │   │   │   ├── auth.js
│   │   │   │   └── db.js
│   │   │   ├── models/
│   │   │   │   ├── dashboard.model.js
│   │   │   │   ├── employee.model.js
│   │   │   │   ├── lookup.model.js
│   │   │   │   └── user.model.js
│   │   │   ├── routes/
│   │   │   │   └── index.js
│   │   │   ├── validators/
│   │   │   │   └── employee.validator.js
│   │   │   ├── app.js
│   │   │   ├── middleware.js
│   │   │   └── server.js
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   └── package.json
│   ├── database/
│   │   └── payroll_db.sql
│   ├── frontend/
│   │   ├── public/
│   │   │   ├── assets/
│   │   │   │   ├── banner.svg
│   │   │   │   ├── empty.svg
│   │   │   │   ├── login-hero.svg
│   │   │   │   ├── logo.jpg
│   │   │   │   └── shield.svg
│   │   │   ├── css/
│   │   │   │   └── style.css
│   │   │   ├── js/
│   │   │   │   ├── pages/
│   │   │   │   │   ├── dashboard.js
│   │   │   │   │   ├── employee-form.js
│   │   │   │   │   ├── employee-view.js
│   │   │   │   │   ├── employees.js
│   │   │   │   │   └── login.js
│   │   │   │   ├── api.js
│   │   │   │   ├── app.js
│   │   │   │   ├── auth.js
│   │   │   │   ├── charts.js
│   │   │   │   └── ui.js
│   │   │   ├── favicon.svg
│   │   │   └── index.html
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── server.js
│   └── README.md
├── Payroll_II/
│   ├── backend/
│   │   ├── .npm-cache/
│   │   │   ├── _cacache/
│   │   │   │   ├── content-v2/
│   │   │   │   │   └── sha512/
│   │   │   │   │       ├── 1f/
│   │   │   │   │       │   └── 7b/
│   │   │   │   │       │       └── 3373a366b1ee520aae6303ade0f67023f9a6480217cbcf57af123d8f6bd577859b42fcafd09121a1a2bf96c48795f400bc293b92e3d11a58d444e9d350e9
│   │   │   │   │       └── f2/
│   │   │   │   │           └── b3/
│   │   │   │   │               └── 1e55859223271c209b1c6fd35d09f64a49104a6137959f09a24584f6ba5137a9dd51683434c500cffab23771c2166e1bbfceea3972037ccfbddb7a535983
│   │   │   │   ├── index-v5/
│   │   │   │   │   ├── 14/
│   │   │   │   │   │   └── c9/
│   │   │   │   │   │       └── 8fa41a92dd5fdcecd567f0be63e8ab933fad79b8602a13b8752d3c119454
│   │   │   │   │   └── 25/
│   │   │   │   │       └── 0d/
│   │   │   │   │           └── 3f61bce90fb2d2a90919cdf69ac486588642e837f2fad048ee11fe3f3109
│   │   │   │   └── tmp/
│   │   │   ├── _logs/
│   │   │   │   └── 2026-11-22T08_41_07_231Z-debug-0.log
│   │   │   └── _update-notifier-last-checked
│   │   ├── scripts/
│   │   │   ├── migrate-attendance.cjs
│   │   │   ├── migrate-holidays.cjs
│   │   │   ├── migrate-night-attendance.cjs
│   │   │   ├── migrate-overtime-transfer.cjs
│   │   │   └── migrate-program-catalog.cjs
│   │   ├── src/
│   │   │   ├── a_att_inq.controller.ts
│   │   │   ├── a_correctatt.controller.ts
│   │   │   ├── a_dlym.controller.ts
│   │   │   ├── a_niginq.controller.ts
│   │   │   ├── a_sysm.controller.ts
│   │   │   ├── a_transfernop.controller.ts
│   │   │   ├── a_transferotpay.controller.ts
│   │   │   ├── a_transfnigatt.controller.ts
│   │   │   ├── a_uploadatts.controller.ts
│   │   │   ├── app.ts
│   │   │   ├── attendance.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.ts
│   │   │   ├── dashboard.controller.ts
│   │   │   ├── db.ts
│   │   │   ├── depm.controller.ts
│   │   │   ├── disppays.controller.ts
│   │   │   ├── employee.controller.ts
│   │   │   ├── errors.ts
│   │   │   ├── holiday.controller.ts
│   │   │   ├── hstnew_payslip.controller.ts
│   │   │   ├── middleware.ts
│   │   │   ├── new_payslip.controller.ts
│   │   │   ├── noptrn.controller.ts
│   │   │   ├── p_disppayslp.controller.ts
│   │   │   ├── p_disppayslpAllLangEmpAll.controller.ts
│   │   │   ├── p_incworkday.controller.ts
│   │   │   ├── p_lonenter.controller.ts
│   │   │   ├── p_lonm.controller.ts
│   │   │   ├── p_lonm_all.controller.ts
│   │   │   ├── p_menenter.controller.ts
│   │   │   ├── p_noptrn.controller.ts
│   │   │   ├── p_payrolsht.controller.ts
│   │   │   ├── p_payslipnew.controller.ts
│   │   │   ├── p_pclcmn.controller.ts
│   │   │   ├── p_ptrenter.controller.ts
│   │   │   ├── p_ptrenter1.controller.ts
│   │   │   ├── p_ptrenterall.controller.ts
│   │   │   ├── p_sysenter.controller.ts
│   │   │   ├── p_sysenterall.controller.ts
│   │   │   ├── p_sysm.controller.ts
│   │   │   ├── p_trfenter.controller.ts
│   │   │   ├── p_trnenter.controller.ts
│   │   │   ├── permissions.ts
│   │   │   ├── program.controller.ts
│   │   │   ├── routes.ts
│   │   │   ├── server.ts
│   │   │   ├── unix-crypt.d.ts
│   │   │   ├── updtrn_excel.controller.ts
│   │   │   └── usrenter.controller.ts
│   │   ├── test/
│   │   │   ├── attendance.cjs
│   │   │   ├── auth.cjs
│   │   │   ├── employee-number.cjs
│   │   │   ├── holidays.cjs
│   │   │   ├── legacy-access.cjs
│   │   │   ├── night-attendance.cjs
│   │   │   ├── overtime-transfer.cjs
│   │   │   ├── overtime-transfer.integration.cjs
│   │   │   ├── pay-calculation.cjs
│   │   │   ├── payroll-access.cjs
│   │   │   ├── program.cjs
│   │   │   ├── programs.cjs
│   │   │   ├── route-fixture.cjs
│   │   │   └── usrenter.cjs
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── db/
│   │   ├── migrations/
│   │   │   ├── 001_attendance.sql
│   │   │   ├── 002_holidays.sql
│   │   │   ├── 003_program_catalog.sql
│   │   │   ├── 004_night_attendance.sql
│   │   │   └── 005_overtime_transfer.sql
│   │   ├── ctecomco_prmkfn.sql
│   │   ├── dump.bat
│   │   ├── import.bat
│   │   ├── libcrypto-3-x64.dll
│   │   ├── libiconv-2.dll
│   │   ├── libintl-9.dll
│   │   ├── liblz4.dll
│   │   ├── libpq.dll
│   │   ├── libssl-3-x64.dll
│   │   ├── libwinpthread-1.dll
│   │   ├── libzstd.dll
│   │   ├── payroll_db_emty.sql
│   │   ├── pg_dump.exe
│   │   ├── psql.exe
│   │   └── zlib1.dll
│   ├── frontend/
│   │   ├── public/
│   │   │   └── favicon.svg
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │   ├── banner.svg
│   │   │   │   ├── empty.svg
│   │   │   │   ├── index.ts
│   │   │   │   ├── login-hero.svg
│   │   │   │   ├── logo.jpg
│   │   │   │   └── shield.svg
│   │   │   ├── App.tsx
│   │   │   ├── DateInput.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── a_att_inq.tsx
│   │   │   ├── a_correctatt.tsx
│   │   │   ├── a_dlym.tsx
│   │   │   ├── a_niginq.tsx
│   │   │   ├── a_sysm.tsx
│   │   │   ├── a_transfernop.tsx
│   │   │   ├── a_transferotpay.tsx
│   │   │   ├── a_transfnigatt.tsx
│   │   │   ├── a_uploadatts.tsx
│   │   │   ├── account.tsx
│   │   │   ├── attendance.tsx
│   │   │   ├── auth.ts
│   │   │   ├── blank.tsx
│   │   │   ├── charts.tsx
│   │   │   ├── dashboard.tsx
│   │   │   ├── depm.tsx
│   │   │   ├── disppays.tsx
│   │   │   ├── employee-form.tsx
│   │   │   ├── employee-view.tsx
│   │   │   ├── employees-table.tsx
│   │   │   ├── employees.tsx
│   │   │   ├── holentergri.tsx
│   │   │   ├── holidays.tsx
│   │   │   ├── hstnew_payslip.tsx
│   │   │   ├── inqurgr.tsx
│   │   │   ├── inqurgr2.tsx
│   │   │   ├── login.tsx
│   │   │   ├── main.tsx
│   │   │   ├── new_payslip.tsx
│   │   │   ├── noptrn.tsx
│   │   │   ├── p_disppayslp.tsx
│   │   │   ├── p_disppayslpAllLangEmpAll.tsx
│   │   │   ├── p_incworkday.tsx
│   │   │   ├── p_lonenter.tsx
│   │   │   ├── p_lonm.tsx
│   │   │   ├── p_lonm_all.tsx
│   │   │   ├── p_menenter.tsx
│   │   │   ├── p_noptrn.tsx
│   │   │   ├── p_payrolsht.tsx
│   │   │   ├── p_payslipnew.tsx
│   │   │   ├── p_pclcmn.tsx
│   │   │   ├── p_ptrenter.tsx
│   │   │   ├── p_ptrenter1.tsx
│   │   │   ├── p_ptrenterall.tsx
│   │   │   ├── p_sysenter.tsx
│   │   │   ├── p_sysenterall.tsx
│   │   │   ├── p_sysm.tsx
│   │   │   ├── p_trfenter.tsx
│   │   │   ├── p_trnenter.tsx
│   │   │   ├── program.tsx
│   │   │   ├── select2.ts
│   │   │   ├── sidebar.json
│   │   │   ├── style.css
│   │   │   ├── ui.ts
│   │   │   ├── ui.tsx
│   │   │   ├── updtrn_excel.tsx
│   │   │   └── usrenter.tsx
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   ├── .gitignore
│   └── README.md
├── PostgreSQL/
│   ├── backend/
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── customersController.js
│   │   │   ├── dashboardController.js
│   │   │   └── usersController.js
│   │   ├── migrations/
│   │   │   └── 001_create_tables_postgresql.sql
│   │   ├── models/
│   │   │   ├── customersModel.js
│   │   │   ├── dashboardModel.js
│   │   │   └── usersModel.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── customersRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   └── usersRoutes.js
│   │   ├── seed/
│   │   │   ├── customers.json
│   │   │   └── lookups.json
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .env.postgresql.backup
│   │   ├── .gitignore
│   │   ├── auth.js
│   │   ├── db.js
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   ├── server.js
│   │   └── setup.js
│   ├── frontend/
│   │   ├── public/
│   │   │   └── images/
│   │   │       └── farm.jpg
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Layout.jsx
│   │   │   │   └── Modal.jsx
│   │   │   ├── pages/
│   │   │   │   ├── CustomerFormPage.jsx
│   │   │   │   ├── CustomerListPage.jsx
│   │   │   │   ├── DashboardPage.jsx
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── UserFormPage.jsx
│   │   │   │   └── UserListPage.jsx
│   │   │   ├── App.jsx
│   │   │   ├── api.js
│   │   │   ├── helpers.js
│   │   │   ├── main.jsx
│   │   │   └── styles.css
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── vite.config.js
│   └── .gitignore
├── REACT_PASAN_WO_MODEL_FROM_CHATGPT/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── dashboard.controller.ts
│   │   │   │   └── employee.controller.ts
│   │   │   ├── lib/
│   │   │   │   ├── auth.ts
│   │   │   │   └── db.ts
│   │   │   ├── models/
│   │   │   │   ├── dashboard.model.ts
│   │   │   │   ├── employee.model.ts
│   │   │   │   ├── lookup.model.ts
│   │   │   │   └── user.model.ts
│   │   │   ├── routes/
│   │   │   │   └── index.ts
│   │   │   ├── validators/
│   │   │   │   └── employee.validator.ts
│   │   │   ├── app.ts
│   │   │   ├── middleware.ts
│   │   │   ├── server.ts
│   │   │   └── types.ts
│   │   ├── test/
│   │   │   ├── auth.cjs
│   │   │   └── employee-number.cjs
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── db/
│   │   └── payroll_db.sql
│   ├── frontend/
│   │   ├── public/
│   │   │   └── favicon.svg
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │   ├── banner.svg
│   │   │   │   ├── empty.svg
│   │   │   │   ├── index.ts
│   │   │   │   ├── login-hero.svg
│   │   │   │   ├── logo.jpg
│   │   │   │   └── shield.svg
│   │   │   ├── components/
│   │   │   │   └── Layout.tsx
│   │   │   ├── pages/
│   │   │   │   ├── Dashboard.tsx
│   │   │   │   ├── EmployeeForm.tsx
│   │   │   │   ├── EmployeeView.tsx
│   │   │   │   ├── Employees.tsx
│   │   │   │   └── Login.tsx
│   │   │   ├── services/
│   │   │   │   ├── api.ts
│   │   │   │   └── auth.ts
│   │   │   ├── utils/
│   │   │   │   ├── charts.ts
│   │   │   │   └── ui.ts
│   │   │   ├── App.tsx
│   │   │   ├── main.tsx
│   │   │   ├── style.css
│   │   │   └── types.ts
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   ├── README.md
│   └── START_HERE.txt
├── STRBF_Test/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── Config/
│   │   │   │   └── db.ts
│   │   │   ├── controllers/
│   │   │   ├── routes/
│   │   │   ├── index.ts
│   │   │   └── types.ts
│   │   ├── .gitignore
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── frontend/
│   │   ├── public/
│   │   │   ├── favicon.svg
│   │   │   └── icons.svg
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │   ├── hero.png
│   │   │   │   ├── typescript.svg
│   │   │   │   └── vite.svg
│   │   │   ├── counter.ts
│   │   │   ├── main.ts
│   │   │   └── style.css
│   │   ├── .gitignore
│   │   ├── index.html
│   │   ├── package-lock.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── Installtion.txt
└── .gitignore
```

## Database Tables

| Table Name | Description |
| --- | --- |
| `a_absmast` | Stores employee absence master records. |
| `a_atttran` | Stores raw and processed attendance transaction records. |
| `a_atttran_test` | Test table for attendance transaction records. |
| `a_denmast` | Stores daily attendance entries (in/out times, OT hours, late minutes, transfer flags). |
| `a_denmast_tmp` | Temporary staging table for daily attendance entries. |
| `a_deprate` | Stores department-level overtime and attendance rates. |
| `a_dlymast` | Stores daily shift and working hours master definitions. |
| `a_holmast` | Stores holiday dates, types, and overtime rates. |
| `a_incwormast` | Stores incentive work day master records. |
| `a_levtran` | Stores employee leave transaction records. |
| `a_logmast` | Stores attendance module activity logs. |
| `a_nigtran` | Stores night attendance transaction records and payroll transfer status. |
| `a_sysmast` | Stores attendance system lookup parameters and codes. |
| `a_wormast` | Stores work master definitions. |
| `a_wosmast` | Stores work shift and schedule master definitions. |
| `bookings` | Stores booking header records. |
| `bookings_admin_users` | Stores admin user accounts for the bookings module. |
| `bookings_config` | Stores configuration settings for bookings. |
| `bookings_items` | Stores line items belonging to bookings. |
| `bookings_last_update` | Tracks the last update timestamp for bookings. |
| `bookings_states` | Stores status/state definitions for bookings. |
| `cusmast` | Stores customer master records (code, name, contact, credit limit, address). |
| `excmast` | Stores expire category/company master records (`Jwafrica`, `CRUD`). |
| `exhmast` | Stores expire entry header records (`Jwafrica`, `CRUD`). |
| `exlmast` | Stores expire entry line items linked to `exhmast` (`Jwafrica`, `CRUD`). |
| `exlocmast` | Stores expire location master records (`Jwafrica`, `CRUD`). |
| `expmast` | Stores expire period/type master records (`Jwafrica`, `CRUD`). |
| `exsmast` | Stores expire status/section master records (`Jwafrica`, `CRUD`). |
| `f_depmast` | Stores department master records (`Payroll`, `REACT_PASAN_WO_MODEL_FROM_CHATGPT`). |
| `g_genmast` | Stores general master lookup records (`Jwafrica`, `CRUD`). |
| `migrations` | Tracks applied database migration scripts (`MySql`, `PostgreSQL`). |
| `p_btxmast` | Stores payroll bank and branch transaction master records. |
| `p_depmast` | Stores payroll department master records (`Payroll_II`). |
| `p_empmast` | Stores employee master records (personal, job, salary, bank, and status details). |
| `p_hstmast` | Stores historical payroll calculation records. |
| `p_logmast` | Stores payroll module activity logs. |
| `p_lonmast` | Stores employee loan master records and repayment details. |
| `p_mblmast` | Stores mobile/branch payroll master records. |
| `p_ptrmast` | Stores permanent payroll transaction records per employee. |
| `p_sysmast` | Stores payroll system parameters and multilingual (English/Sinhala/Tamil) descriptions. |
| `p_taxmast` | Stores tax slab and deduction master records. |
| `p_telmast` | Stores telephone/allowance master records. |
| `p_trnmast` | Stores monthly payroll transaction records. |
| `prgmast` | Stores application screen/program catalog entries for menu and permission control. |
| `repmast` | Stores sales representative master records (`MySql`, `PostgreSQL`, `CRUD`). |
| `s_locmast` | Stores company/work location master records. |
| `sysmast` | Stores general system lookup values (`MySql`, `PostgreSQL`, `CRUD`). |
| `temp` | Temporary scratch table in the payroll database. |
| `usdmast` | Stores user accounts, hashed passwords, and role/permission flags. |
| `usrmast` | Stores user accounts and access levels (`Payroll_II`). |
| `User` *(MongoDB)* | Stores user documents (`name`, `gmail`, `age`, `address`) in `MERN CURD`. |

## Database Updates

### 2026-12-10

| Table Name | Updated By | Branch | Type | Updates |
| --- | --- | --- | --- | --- |
| `prgmast` | Kalhara84 | main | Updated | 1. Registered no-pay transfer (`a_transfernop`) screen<br>2. Registered Month End Programme (`p_menenter`) screen<br>3. Registered attendance inquiry (`a_att_inq`) and daily shift (`a_dlym`) screens<br>4. Registered night attendance inquiry (`a_niginq`), incentive work day (`p_incworkday`), and pay calculation (`p_pclcmn`) screens |

**Summary:** Added seven new application screens to the `prgmast` program catalog in `Payroll_II` so users can access and receive permissions for the no-pay transfer, month-end, attendance inquiry, daily shift, night attendance inquiry, incentive work day, and pay calculation modules.

### 2026-12-07

| Table Name | Updated By | Branch | Type | Updates |
| --- | --- | --- | --- | --- |
| `a_denmast` | Kalhara84 | main | Updated | Added `denpayottrf` column and `a_denmast_period_employee` index for overtime transfer |
| `a_nigtran` | Kalhara84 | main | New | Created night attendance transaction table and `a_nigtran_period_employee` index |
| `prgmast` | Kalhara84 | main | Updated | 1. Registered Transfer Night Attendance (`a_transfnigatt`) screen<br>2. Registered Transfer OT Payroll (`a_transferotpay`) screen |

**Summary:** Added the `a_nigtran` table for night attendance transfers, updated `a_denmast` with an overtime transfer flag and index, and registered both new transfer screens in `prgmast`.

## Updates

### 2026-12-31

| File | Updated By | Branch | Type | Updates |
| --- | --- | --- | --- | --- |
| `README.md` | Antigravity | main | New | Created root `README.md` with project overview, features, tech stack, libraries, run/config guide, full project tree, database tables, database updates, and daily updates |

**Summary:** Created the root `README.md` file documenting all sub-projects, libraries, setup instructions, the complete file tree, database tables, and daily changelogs.
