# Dejan Gajic — readable website edition

This folder is a self-contained, responsive version of the academic website. The original Sitely export in the neighbouring `Website` folder has not been changed.

## What is included

- Readable layouts for the homepage, research, teaching, activities, team, vita, and the Leipzig GR & PDE seminar.
- All 27 research papers, with an abstract dialog and arXiv/journal links. Published titles and references are normalised against publisher-supplied DOI metadata.
- Updated collaborator profile links.
- Lecture notes presented before the course archive, with prominent PDF links.
- The existing public Google Calendar embedded in the seminar page.
- Recent seminar talks and all abstracts available in the public calendar at the time of this rebuild.
- A form-based editor for publications, lecture notes, courses, seminar talks, team members, activities, vita, homepage text, links, images, and colours.

## Edit the website without HTML

1. Double-click `Open Website Editor.command`. Keep its small terminal window open while editing.
2. Choose a section in the left-hand menu and edit the fields.
3. Use **Save draft** while working. Drafts stay in that browser.
4. Use **Preview** to open a private local preview of the draft.
5. Choose **Save website files** when ready. This updates `data/content.js` directly.
6. Choose **Prepare Cyberduck folder** when the preview is ready to publish.

The launcher also makes portrait images and PDFs save into the correct website folders. No page templates or HTML need to be changed for ordinary content updates. If macOS asks whether to open the launcher, choose **Open**.

Opening `editor.html` directly still works as a fallback, but browsers cannot put uploaded files directly into this folder in that mode. The editor will download the files and tell you where to move them.

## Publish with Cyberduck

1. Open the editor with `Open Website Editor.command` and make the changes.
2. Preview the website, then choose **Prepare Cyberduck folder**. This saves the latest content and creates a sibling folder called `Upload to Leipzig`.
3. The folder opens automatically in Finder. It contains only public website pages, images, fonts and PDFs; the editor, launcher and local helper are deliberately excluded.
4. In Cyberduck, open the existing remote directory that contains the Leipzig website.
5. Drag everything **inside** `Upload to Leipzig` into that remote directory and allow Cyberduck to replace files with the same names.

Choose **Prepare Cyberduck folder** again after later edits. The generated folder is refreshed completely, so removed or renamed local files do not remain in the upload package.

Only PDFs that are actually linked from the website are included. Extra or superseded files left in the working `download` folder are not made public.

If the complete editor folder was ever uploaded previously, delete `editor.html`, `editor.js`, `editor.css`, `Open Website Editor.command`, `README.md`, and the `tools` directory from the Leipzig server once. They are not included in new Cyberduck packages, but uploading replacement files does not automatically remove old remote files.

### Add or update a journal reference from a DOI

1. In **Research → Papers**, enter either a bare DOI such as `10.1016/j.jfa.2023.110058` or a complete `https://doi.org/...` link.
2. Choose **Fetch DOI reference** on that paper.
3. The editor retrieves publisher-supplied metadata from Crossref and fills the published title, full journal name, volume, issue, page range or article number, publication year, and canonical journal link.
4. Review the result and choose **Save draft**. The generated reference remains fully editable.

The DOI lookup requires an internet connection. If a new paper has not yet been registered with Crossref, leave its DOI and journal reference empty and add them later.

The **Backup JSON** button creates an extra portable backup. **Import** can restore a JSON backup or a `content.js` file previously produced by the editor.

## Add a PDF or image

Open the editor with `Open Website Editor.command`, then:

- Use **Research → Papers → Upload preprint PDF** for a paper.
- Use **Teaching → Lecture notes → Upload PDF** for lecture notes.
- Use **Site & colours → Homepage portrait → Choose new portrait** for the homepage photograph.

The chosen file is copied automatically into `download` or `assets`, and its website path is filled in for you. After a PDF has been uploaded, use **Rename PDF file** beside it to change its actual filename in `download`; the website link is updated automatically.

## Seminar calendar

The embedded Google Calendar updates automatically when its public calendar changes. The separate clickable talk cards and abstract dialogs are editable under **GR & PDE seminar → Talks**. Add a talk there when you want its abstract to appear below the calendar.

## Folder structure

- `data/content.js` — all editable content and colour settings
- `editor.html` — no-code editor
- `Open Website Editor.command` — recommended editor launcher with direct file saving
- `app.js` — shared page rendering and dialogs
- `styles.css` — responsive public design
- `editor.css` and `editor.js` — editor interface
- `assets` — images and fonts
- `download` — PDFs
- `../Upload to Leipzig` — generated public-only folder for Cyberduck (created when requested)

## Browser support

The public site works in current versions of Safari, Firefox, Chrome, and Edge. The editor works in the same browsers. The supplied launcher uses the Python 3 installation on the Mac to provide direct local saving; opening `editor.html` directly provides a normal download fallback.
