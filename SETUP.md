# ClientVault setup

## Firebase
1. Enable Email/Password and Google sign-in in Firebase Authentication; add `horizonemc.github.io` to Authorized domains.
2. Create Firestore and publish `firestore.rules` in Firebase Console > Firestore Database > Rules.
3. Firebase Storage is no longer used for file uploads.
4. The admin UID is configured in `firebase-config.js`. Use the same value for the Cloudflare Worker `ADMIN_UID` secret.

## Cloudflare R2 and Worker
1. Sign in to Cloudflare and open R2 Object Storage. Create a Standard bucket named `clientvault-files`.
2. Review R2's current free-tier limits and billing before enabling usage. The published Standard free tier includes 10 GB-month storage, 1 million Class A operations, 10 million Class B operations per month, and free egress. Usage above included allowances can be billed. Ask the account owner to review billing settings.
3. Create a Worker named `clientvault-upload` and deploy `worker.js`.
4. Add an R2 bucket binding named `CLIENTS_BUCKET` and select `clientvault-files`.
5. Add Worker secrets/variables:
   - `FIREBASE_API_KEY`: Firebase web API key from `firebase-config.js`.
   - `ADMIN_UID`: admin UID from `firebase-config.js`.
6. Set the deployed Worker base URL in `worker-config.js`.
7. Deploy/redeploy the Worker after changes. Upload requests are restricted to the GitHub Pages origin and require the configured Firebase admin account.
8. Upload limit: 50 MiB per file. Download links are public/shareable; do not upload private or sensitive files.

## Website
1. Host on GitHub Pages and add its domain to Firebase Authentication's Authorized domains.
2. Platform labels: Windows, Android, iOS, macOS, Linux, and Universal. Select only platforms supported by each file.
3. The admin dashboard appears only for the configured admin account.
4. File data is stored in R2; metadata and download URL are stored in Firestore.
5. Only upload files you have permission to distribute.
