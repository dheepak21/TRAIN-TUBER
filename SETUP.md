# Train Tuber on GitHub Pages

The site works with plain HTML, CSS and JavaScript. It uses one train data source, [Rappid](https://rappid.in/apis/train.php?train_no=12675). The endpoint returned running status without registration or a key during testing. It is unofficial. Free access, usage limits and availability can change.

## Enable scheduled updates

1. Extract the ZIP. Merge the contents into the root of your existing public GitHub Pages repository. Keep your existing `CNAME`, `images/` and any other site files. Leave Hostinger DNS unchanged.
2. Include **`.github/workflows/pages.yml`** and **`tools/`**. The .github folder is hidden on some systems. If using the web editor, use **Add file → Create new file** and enter `.github/workflows/pages.yml` as the file name, then paste the supplied workflow. Use only one Pages publishing workflow. The supplied workflow assumes a default branch named `main` and a site at the repository root.
3. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**. Verify the existing custom domain is still listed. Enable Actions if disabled.
4. In **Actions → Train Tuber Pages**, select **Run workflow** on the default branch. Check that the deployment succeeds. On the public site, open **Train schedules** and verify the timestamp. Open `rail-data.json` at your site root to inspect the underlying data.

The workflow publishes the root HTML, CSS, SVG and JS files, rail-data.json, CNAME and images. Extend the staging step if your site also needs other folders. No Git commits are made by the workflow. The snapshot stored in the repository stays unchanged between manual file edits. Standard GitHub-hosted runners are free for public repositories. Check your Actions allowance before using this schedule on a private repository.

## How updates work

Rappid does not allow direct cross-origin reads from GitHub Pages. The workflow requests the six listed trains and publishes a JSON file alongside the site roughly every 10 minutes. GitHub can delay or skip runs and can disable scheduled workflows after 60 days without public repository activity. Re-enable them under Actions if needed. A failed scheduled refresh of all trains leaves the last deployment in place.

While visible, the page rechecks the published file every five minutes. **Refresh** retrieves that file immediately. The timestamp is the time of the data request in India, not the time of the last sighting. Rappid’s own report can be older. The detailed view shows the provider’s update age at the time of the check when supplied. After 30 minutes without a successful check, the site hides running times and platforms. Without a running message it shows the timetable. A missing destination time is left blank with a dash. The API reports one planned and one running time per stop, with no separate arrival/departure pair or reliable journey date. Verify travel details through [NTES](https://enquiry.indianrail.gov.in/mntes/).

## Optional on-demand lookup

For on-demand checks by any five-digit train number, deploy `tools/rail.mjs` as a JavaScript module Worker in a Cloudflare Workers account. This is optional and separate from hosting and DNS. The module uses the same Rappid endpoint. It caches successful results for 60 seconds. Set request limits appropriate to your account before public use.

1. Create a Worker, replace its starter code with the entire contents of `tools/rail.mjs`, and deploy.
2. Check that the Worker URL with `?train=12675` appended returns a JSON record.
3. Set `liveEndpoint` at the top of `trains.js` to the Worker's HTTPS URL without a query string. Commit the change to publish. No credentials belong in this file.

With the Worker enabled, entering a five-digit train number or opening a train requests an individual update. Name and station search still cover the listed services. Without the Worker, the six featured services use the GitHub Pages schedule above.

## Local checks

Use Node.js 22 or newer and Python 3 from the project directory.

```sh
node --test tools/test.mjs
node tools/refresh.mjs
python3 -m http.server 8080 --bind 127.0.0.1
```

Visit http://127.0.0.1:8080/ in a browser. Opening HTML directly from disk can block JSON reads and YouTube embeds. The site includes a saved timetable for that case.

## Video

The two featured uploads are [Kerala Super Fast Express](https://www.youtube.com/watch?v=BQhfYPrWyxg) and [the WDS-6 at Tiruchirappalli](https://www.youtube.com/watch?v=h1xthOzyvno). Video titles and channel attribution were checked against public embed metadata. The blog text is original. The homepage picks one of the two stories at random. Click a cover on the Video page to load the embedded player. A direct YouTube link remains available if embedding is restricted.
