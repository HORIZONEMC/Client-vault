# ClientVault setup
1. Firebase Authentication: enable Email/Password and Google; add your GitHub Pages domain to Authorized domains.
2. Create Firestore and deploy the repository's firestore.rules in Firebase Console > Firestore Database > Rules.
3. Create Firebase Storage. Storage may require the Blaze plan and charges may apply; do not upgrade unless a trusted adult/account owner has reviewed billing.
4. Deploy the repository's storage.rules in Firebase Console > Storage > Rules. Both rules files now contain the configured admin UID. Publish the rules after checking that UID belongs to your admin account.
5. The matching UID is also configured in firebase-config.js. The admin dashboard appears only for that signed-in account.
6. Platform choices: Windows, Android, iOS, macOS, Linux, and Universal. These are labels for the uploaded file; choose only platforms the file actually supports.
7. Host on GitHub Pages. Add the Pages domain to Firebase Authentication's Authorized domains.
8. Discord and phone login are not implemented. Upload only files you have permission to distribute. Download URLs are shareable, not private delivery links.
