# SpendWise

SpendWise is a personal finance and budget tracker built with React and Spring Boot. Track expenses, set spending goals, review charts and PDF reports, and manage account preferences.

![SpendWise sample wallet with budget pockets and a receipt](dashboard.png)

## Try the sample

With Node 20.19+ or 22.12+, run `npm ci` and `npm run dev` in `frontend/`. Open the root URL shown by Vite. No database, login or provider keys are required for a fresh visitor.

The sample wallet uses fictional USD transactions. Select a pocket to filter the receipt, add an expense or edit a limit to see the balance change. Reset or refresh to discard changes. No sample entries are sent to the backend.

## Use a signed-in wallet

Pick AUD, USD, GBP or EUR. Add a monthly category limit under Goals and enter an expense. Select a pocket to filter your receipt. The wallet counts all expenses in the selected currency, even those outside your monthly pockets. Goals shows spending within each pocket. Currency conversion is a separate calculator and never changes saved amounts.

Each category can have one goal per period. Create private categories from either form. Editing a goal changes the limit and currency without converting transactions. Monthly renewal repeats the limit each month and resets spending for the new month. Unspent amounts do not carry forward. Existing goals default to AUD with renewal off. Alerts appear in the app at 80% and 100%.

Under More → Income & bills, enter monthly income or review schedules. The daily guide subtracts recorded expenses and remaining scheduled payments from the lower of income and monthly limits when both exist. It divides the remainder by days left including today, floors to cents and stops at zero. It uses manual entries and has no bank connection.

Recurring entries run on the server using Australia/Sydney dates. The scheduler checks every 15 minutes while running and processes up to 31 overdue occurrences per schedule per pass. Review old schedules before upgrading a populated database because the previous version did not enable scheduling. Edit one payment or update future payments, or stop a schedule while retaining history. Changing frequency starts a new schedule anchored to the edited date.

Reports includes a no-spend calendar, prior month comparison, biggest purchase and PDF export. Under Expenses, export visible rows to CSV. To import, use the header `date,currency,amount,category,merchant,description`, ISO dates and existing category names. The 1 MB / 500 row limit applies per file. Imports add one-off records and do not deduplicate or restore schedules.

Wallet colour, paper, icons, pocket order and preferred currency are saved per account in this browser. Amounts and goals persist on the server. Profile photos require PNG or JPEG up to 1 MB and 12 megapixels. Use persistent storage for the uploads directory.

## Features

- Registration, session-based sign-in, security-question password recovery, and profile settings
- Expense history, filtering, recurring expenses, and spending goals
- Weekly, monthly, and yearly reports with PDF export
- Achievements, dark mode, and an accessible font option
- Optional Gemini-powered spending suggestions and currency conversion through UniRate

## Stack

React 19, Vite, Tailwind CSS, Java 17, Spring Boot 3.5, Spring Data JPA, and PostgreSQL.

## Run locally

Requires Node.js 20.19+ (or 22.12+), npm, Java 17, and PostgreSQL. Maven is available through the included wrapper.

```sh
git clone git@github.com:eppm27/SpendWise.git
cd SpendWise
createdb spendwise
cd backend
cp .env.example .env.local
```

Edit `backend/.env.local` to match your PostgreSQL username and password. Then, in the backend directory:

```sh
set -a
. ./.env.local
set +a
./mvnw spring-boot:run
```

The backend listens at `http://localhost:8080/api` and creates the database tables and default categories on startup. Demo users are disabled by default; create your own account through Sign Up.

In a second terminal:

```sh
cd SpendWise/frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to the backend. For a local production-build preview, run `npm run build` followed by `npm run preview`; keep the backend running.

## Optional integrations

Set `GEMINI_API_KEY` and `UNIRATE_API_KEY` in `backend/.env.local`, reload the environment, and restart the backend. Currency conversion is authenticated and handled entirely by Spring Boot. No provider keys belong in frontend variables or browser bundles. External integrations require valid keys and provider access.

Local environment files, generated builds, uploads, and credentials are excluded from this repository. No database contents or old Git history are included.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel frontend routing, Render backend/database setup, production cookies, and required environment variables.

## Checks

```sh
cd backend
./mvnw test
cd ../frontend
npm ci
npm run lint
npm run build
node --test *.test.js
npm audit
```

### Browser regression test

Run the backend against a **disposable PostgreSQL database** with provider keys unset. Start the frontend as above. The test creates a synthetic account and changes its data. From `frontend/`, with Chrome installed, run

```sh
npm install --no-save --package-lock=false playwright
SPENDWISE_TEST_DB=disposable CHROME_CHANNEL=chrome node scripts/workflows.cjs
```

The test defaults to `http://127.0.0.1:5173`. Set `SPENDWISE_TEST_URL` for another local port. It exercises registration, onboarding, income, currency separation, PDF download, edits, cancellation, profile updates, password reset and logout.

## Credits

Maintained in this personal repository by Ellis Mon. The original application was developed collaboratively for ELEC5619 by Mingxiang Zhang, Ellis Mon, Shengming Cui, Bing Zhou, and Yuchuan Hu. Their contributions are acknowledged here.
