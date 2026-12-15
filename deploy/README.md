# Deploying Food Exploria to AWS

The production setup is one small server plus one storage bucket, which keeps it cheap and easy to
understand while still running the way real apps do: HTTPS everywhere, images built by CI, private
database, nightly backups.

```
browser ──https──▶ Lightsail server (Ubuntu, Docker)
                    ├── Caddy          ports 80 and 443, free Let's Encrypt certificate
                    ├── nginx          React site, passes /api and /images on
                    ├── Spring Boot    the API
                    └── PostgreSQL     data on the server's disk, dumped to S3 every night
                                 │
                    S3 bucket ◀──┘ dish photos (public) and database backups (private)

GitHub Actions: CI passes on master ─▶ build images ─▶ push to ghcr.io ─▶ SSH to server ─▶ pull and restart
```

| What | AWS service | Cost |
| --- | --- | --- |
| Server, 2 GB memory, 60 GB disk, static IP, 1.5 TB transfer in Sydney | Lightsail | $12 a month |
| Dish photos and backups | S3 | a few cents a month at this size |
| Certificates | Let's Encrypt via Caddy | free |
| Images | GitHub Container Registry | free |

## Files here

| File | Where it goes | What it does |
| --- | --- | --- |
| `compose.prod.yml` | server, `~/foodexploria/` | The four containers and their settings |
| `Caddyfile` | server, `~/foodexploria/` | HTTPS and the http to https redirect |
| `.env.example` | server, copied to `~/foodexploria/.env` | Passwords, bucket name and keys; never commit the real one |
| `server-setup.sh` | run once on a new server | Installs Docker, adds swap, turns on security updates |
| `backup-db.sh` | server, `~/foodexploria/`, run by cron | Nightly database dump to the bucket |
| `aws/bucket-policy.json` | S3 bucket policy | Lets anyone read photos under `dishes/`, nothing else |
| `aws/app-user-policy.json` | IAM policy for the app's user | Lets the app write photos and backups, nothing else |
| `aws/backups-lifecycle.json` | S3 lifecycle rule | Deletes backups after 30 days |
| `aws/people-viewer-policy.json` | IAM policy, used by `infra/aws/access.sh` | Lets a viewer see the server and dish photos |
| `aws/people-operator-policy.json` | IAM policy, used by `infra/aws/access.sh` | Lets an operator also restart and snapshot the server |

The deploy workflow (`.github/workflows/deploy.yml`) copies the first three server files on every deploy.

## Steps

The full beginner walkthrough, with the console clicks for each step, is in the guide shared with this PR.

1. In AWS Settings, create a project named `foodexploria` (one project per app), turn on MFA for your AWS Builder ID, and add a monthly budget alert.
2. Create the S3 bucket in your project's Region (`ap-southeast-2`, Sydney), add `aws/bucket-policy.json` and the lifecycle rule.
3. Create an IAM user for the app with only `aws/app-user-policy.json` and make one access key.
4. Create a Lightsail instance (Ubuntu 24.04, 2 GB, Sydney), attach a static IP, open port 443.
5. Copy `server-setup.sh` to the server and run it; then copy the three server files and fill in `.env`.
6. Add an `A` record for `foodexploria` pointing at the static IP wherever the domain's DNS is managed.
7. Add the deploy variables and secrets listed at the top of `deploy.yml` in the repository settings.
8. Run the Deploy workflow from the Actions tab. It builds the images, starts the app and checks HTTPS.
9. Add the nightly backup to cron.

## Everyday commands on the server

```bash
cd ~/foodexploria
docker compose -f compose.prod.yml ps                 # what is running and healthy
docker compose -f compose.prod.yml logs -f backend    # follow the API's logs
docker compose -f compose.prod.yml restart backend    # restart one part
./backup-db.sh                                        # take a backup now
```

Restore a backup into an empty database:

```bash
gunzip -c ~/backups/foodexploria-<date>.sql.gz | docker compose -f compose.prod.yml exec -T db psql -U foodexploria foodexploria
```

## Scripts for all of this

[`infra/aws`](../infra/aws) has scripts that do steps 2 to 4 and 6 to 7 from the command line, pause the
site to save money (snapshot, then delete the server and release the IP), bring it back from the
snapshot, remove everything, and give or take away someone's access. See
[`infra/aws/README.md`](../infra/aws/README.md).

## Tearing it down

`infra/aws/teardown.sh` does this. By hand: delete the Lightsail instance and its static IP (an
unattached static IP is billed), empty and delete the S3 bucket, delete the IAM user and its key, and
remove the DNS record. Nothing else is left running.
