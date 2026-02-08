# Download Hub (Tailwind frontend)

A single-page app-style file catalog for managing direct download links.

## Features
- Admin login required for create/delete/edit actions.
- Guest mode (`?guest=1`) showing only items marked as public.
- File and nested folder support.
- Download counter per file.
- MD5 and SHA256 metadata fields per file.
- Public/private toggles.

## Run locally
```bash
cd tools/download-portal
python3 -m http.server 4173
```
Then open `http://localhost:4173`.

Default admin credentials:
- Username: `admin`
- Password: `admin123`

> Data is persisted in browser `localStorage` for demo purposes.
