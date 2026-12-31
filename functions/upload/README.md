# Upload helper (Neon Function)

Lets admins upload lesson videos from the static site. The browser can't hold storage
keys, so this function:

1. checks the caller's Neon Auth sign-in token and that their profile role is `admin`,
2. returns a one-time upload address (presigned PUT, valid 1 hour) for a lesson video (`videos/lessons/<random>.mp4`, max 2 GB) or a course cover picture (`videos/covers/<random>.jpg`, max 10 MB),
3. can delete a file the site uploaded (when a lesson or course is deleted or the video replaced).

The browser then uploads straight to Neon storage. Videos live in the **public** `videos`
bucket, so anyone with a video's address can watch it (the address is random and long).

| Branch | Function URL |
|---|---|
| dev  | https://br-curly-wildflower-boe9kilf-upload.compute.c-11.us-east-2.aws.neon.tech/ |
| main | https://br-cold-lab-bolgok8p-upload.compute.c-11.us-east-2.aws.neon.tech/ |

Allowed sites are in the `ALLOWED_ORIGINS` config variable
(`https://yhwhdesign.github.io,http://localhost:3000`). Add the real domain here at go-live.

## Redeploy after editing `index.ts`

```bash
cd functions/upload
npm install
npm run build                      # writes dist/index.mjs
neon functions deploy upload --src dist/index.mjs --no-bundle --branch dev
neon functions deploy upload --src dist/index.mjs --no-bundle --branch main
```

(Claude can also redeploy it through the Neon connection.)

**Temporary:** Neon's free plan has 5 GB of storage and 5 GB of data out per month for the
whole project, shared with the database. Heavy video watching can use that up and pause the
site until the next month. Move videos to real hosting (Cloudflare R2, Bunny, Mux…) before launch.
