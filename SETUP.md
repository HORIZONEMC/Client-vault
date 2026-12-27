# ClientVault — Appwrite setup

The website is hosted on GitHub Pages. Authentication, metadata, and file storage use Appwrite.

## Appwrite project
- Endpoint: https://sgp.cloud.appwrite.io/v1
- Project ID: 6b316bf9001ec84a1de1
- Database ID: clientvault-db
- Table ID: clients
- Storage bucket ID: 6b316d160025865635b7
- Admin team ID: 6b317641000487ec7d38

## Required Appwrite platform
In Appwrite Console > Project > Platforms, add a Web platform with hostname: horizonemc.github.io

## Table columns
- name — Varchar, 150, required
- version — Varchar, 50, required
- platforms — Varchar, 255, required (JSON array string)
- description — Varchar, 1000, optional
- files — Varchar, 5000, required (JSON array of file metadata)
- createdAt — Varchar, 40, required
- adminId — Varchar, 50, required

## Permissions
Table clients: Any = Read; Team 6b317641000487ec7d38 = Create, Update, Delete.
Storage bucket: Any = Read; Team 6b317641000487ec7d38 = Create, Update, Delete.
Keep File Security OFF so bucket-level read permissions apply to uploaded files.

Never put an Appwrite API key in browser code. The website uses the public Project ID only.

## Admin account
Create your user in Appwrite Auth and add that user to the ClientVault Admins team. The membership must be confirmed before the dashboard appears. Registration from the website does not automatically grant admin access.

## Deploy and test
1. Add a Web platform in Appwrite with hostname horizonemc.github.io.
2. Wait for GitHub Pages to deploy the latest commit.
3. Open https://horizonemc.github.io/Client-vault/
4. Log in with the Appwrite Auth account.
5. Test a small upload, then multiple files, and public downloads in a signed-out/private browser session.

The upload form limits each file to 50 MiB. Appwrite bucket and plan limits still apply. Published files are publicly downloadable; do not upload private or sensitive files.
