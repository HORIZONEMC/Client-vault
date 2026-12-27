# ClientVault setup
1. Create a Firebase project and register a web app. Copy its public web config into firebase-config.js.
2. Enable Email/Password and Google in Authentication > Sign-in method. Add your hosting domain to authorized domains.
3. Create Firestore. Deploy firestore.rules with your own Firebase Auth UID substituted for REPLACE_ADMIN_UID.
4. Create Cloud Storage (requires Blaze billing plan; charges may apply). Deploy storage.rules with the same UID. Do not use public write rules.
5. Register your own account, copy its UID from Authentication > Users into adminUid and both rules files. The UI check is not the access control; rules enforce writes.
6. Host the static files on Firebase Hosting or GitHub Pages. For GitHub Pages use the repository's main branch root and add the domain to Firebase authorized domains.
7. Discord and phone login are not implemented yet. Phone SMS may incur charges. Discord requires a server-side OAuth integration; do not put secrets in the frontend.
8. Upload only files you have permission to distribute. Download URLs are shareable; this version is not a private file delivery system.
