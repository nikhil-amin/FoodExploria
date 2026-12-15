# Deploying FoodExploria to AWS

Everything to do with the live site is in this folder, and this page is the one guide for it. The
whole setup is made by one command, `./setup.sh`, and every script asks before anything that costs
money or deletes data.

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

## Set it up

You need a bash terminal with the **AWS CLI (v2)** and **`jq`**: AWS CloudShell, macOS, Linux, or WSL
on Windows. The scripts don't run in Command Prompt or PowerShell. CloudShell (the icon at the top of
the AWS console) already has everything and is signed in, so you can skip step 1 there.

1. Sign in to the `foodexploria` project. No access keys needed.

   ```bash
   aws login
   ```

2. Get the scripts.

   ```bash
   git clone https://github.com/nikhil-amin/FoodExploria.git
   cd FoodExploria/deploy
   ```

3. See what it would do, then do it.

   ```bash
   ./setup.sh --dry-run
   ./setup.sh
   ```

That's the whole setup. `setup.sh` makes whatever is missing, in this order, and leaves what's already
there alone, so it's safe to run again at any time:

1. **S3 bucket** for dish photos (public) and database backups (private, deleted after 30 days).
2. **The app's IAM user**, allowed only to write those two folders.
3. **Lightsail server**, Ubuntu 24.04, 2 GB. It shows the price and asks before creating it.
4. **Firewall** (ports 22, 80, 443) and a **static IP**.
5. **DNS**: points the site's name at the server on Cloudflare if `CLOUDFLARE_API_TOKEN` is set (a
   token that can edit DNS for the zone). Otherwise it prints the record to add.
6. **GitHub deploy settings** (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_KNOWN_HOSTS`, `APP_DOMAIN`).
7. **The server itself**, over SSH with a short-lived key from Lightsail: Docker, swap and security
   updates; the app's `.env` with a new database password and a new access key for the app (both go
   straight to the server and are never shown); a deploy key; and the nightly backup (2:30 AM India time).
8. **The first deploy**, which builds the app and starts it.

Steps 6 to 8 happen by themselves when the GitHub CLI is signed in on that computer (`gh auth login`).
Without it, `setup.sh` prints the GitHub settings to add by hand, saves the deploy key to a private
file in your home folder for you to paste into GitHub, and you start the Deploy workflow from the
Actions tab. The first time it writes `.env`, it asks for your email, which Let's Encrypt uses for
certificate notices.

**On the live site today**, a dry run should create nothing. The server already has Docker, `.env` and
the backup, so those are left alone. It looks for its deploy key by its label (`foodexploria-deploy`), so
it won't recognise the one you added by hand and offers to make a new one: answer no to keep yours, or
yes to swap it for a new one (GitHub gets the new one too, so deploys keep working).

## Pause it to save money, and bring it back

Lightsail bills a stopped server the same as a running one, so stopping alone saves nothing. Pausing
takes a snapshot, deletes the server and releases the static IP.

```bash
./teardown.sh --dry-run
./teardown.sh
```

While paused, the site is offline, the snapshot costs about $0.05 per GB a month (a few dollars at
most) and the bucket a few cents. To bring it back with all its data, run `./setup.sh` again: it uses
the newest snapshot. The server gets a new IP address, which `setup.sh` updates in Cloudflare and
GitHub, or prints for you.

To remove everything instead, run `./teardown.sh --everything`. It pauses first, then asks about the
snapshots, the bucket (every dish photo and backup) and the app's user one at a time. For each, you
type its name to delete it; anything else keeps it. It also removes everyone's access made by
`access.sh`. The AWS project itself is closed in AWS Settings > Projects.

## Give someone access

**Full access, with their own console sign-in**, for someone you'd trust with everything in the
project: in AWS Settings, choose **Team > Invite new team member**, enter their email and pick the
`foodexploria` project. They need an AWS Builder ID and have 14 days to accept. A team member can do
anything in the project except invite people or touch billing. To take it back, remove them on the same
page. AWS only offers this in AWS Settings, so there's no script for it.

**Limited access, from the command line**, for someone who should only look, or only restart the server:

```bash
./access.sh grant ravi                 # viewer
./access.sh grant ravi operator        # change ravi to operator (same key)
./access.sh list                       # who has access, at which level
./access.sh revoke ravi                # their key stops working right away
```

| Level | Can | Can't |
| --- | --- | --- |
| viewer | See the server's state, metrics, snapshots and IP; list and download dish photos | Change anything |
| operator | All of that, plus start, stop, restart and snapshot the server, upload and delete dish photos | Delete the server, read database backups, change access or see billing |

`grant` saves their access key to a private file in your home folder. Send that file to them privately,
then delete your copy. They set it up with `aws configure --profile foodexploria`. Neither level can SSH
into the server: to allow that, add their public key to `~/.ssh/authorized_keys` on the server.

## Other commands

| Command | What it does |
| --- | --- |
| `./status.sh` | Shows what exists right now and roughly what it costs a month. Changes nothing. |
| `./server.sh --new-deploy-key` | Replaces the deploy key. `server.sh` is the last part of `setup.sh`; run it on its own only to redo one of its steps. |

Every script takes `--dry-run` (change nothing), `--yes` (don't ask the yes/no questions; deleting data
still needs typing) and `--no-github` (don't use the GitHub CLI even if it's signed in). `--help` lists
the rest.

## In your own AWS account

The names the scripts use (bucket, server, Region, domain and so on) default to the live site's, so the
live setup needs no settings file. To set FoodExploria up somewhere else:

1. **Make an AWS project.** With no AWS account yet, run `aws signup` (AWS CLI 2.41 or later): it makes
   an AWS Builder ID and a first project and signs the CLI in. With a Builder ID already, add a project
   in AWS Settings > Projects > Create project, then `aws login`. Either way, turn on MFA for the
   Builder ID in AWS Settings.
2. **Fork this repository** on GitHub, so the Deploy workflow runs for your server, and run
   `gh auth login`.
3. **Copy `settings.example.env` to `settings.env`** in this folder and set at least `BUCKET` (bucket
   names are shared by everyone on AWS, so it must be your own), `DOMAIN`, `DNS_ZONE` and `GITHUB_REPO`.
4. **Run `./setup.sh --dry-run`, then `./setup.sh`**, as above.

If you have more than one project, put `EXPECTED_ACCOUNT=<the project's account ID>` in `settings.env`
and the scripts stop if they're signed in to any other one.

## On the server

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

## What's in this folder

| Path | What it is |
| --- | --- |
| `setup.sh`, `teardown.sh`, `access.sh`, `status.sh` | The commands above |
| `server.sh` | Gets the server ready over SSH; `setup.sh` runs it |
| `lib.sh`, `settings.example.env` | Shared code and the names the scripts use |
| `aws/` | The bucket, lifecycle and IAM policies the scripts apply |
| `server/` | Files that end up on the server: `compose.prod.yml`, `Caddyfile` and `backup-db.sh` (copied by every deploy), `install.sh` (run once by `server.sh`) and `.env.example` (what `.env` holds) |
| `test/` | Tests for the scripts |

## Testing the scripts

```bash
bash deploy/test/run-tests.sh
```

This runs every script against a pretend AWS account, a pretend server and a pretend GitHub CLI, so
nothing real is touched. It checks that dry runs change nothing, that a second setup creates nothing
new, that teardown keeps what it should and only deletes what you typed, and that access changes touch
only the person's own user. With `shellcheck` installed it lints the scripts, and with the AWS CLI
installed it checks every command the scripts sent against the CLI's own rules, offline.

## Sources

- [Invite team members to collaborate in AWS Settings](https://docs.aws.amazon.com/accounts/latest/reference/invite-team-members.html)
- [A practical guide to AWS permissions for AI coding agents](https://builder.aws.com/content/3Ly2ztSthDlROc0vMUoWcP1JlxW/a-practical-guide-to-aws-permissions-for-ai-coding-agents) (IAM users in a project are for programmatic access only)
- [Sign up for AWS (new)](https://docs.aws.amazon.com/accounts/latest/reference/sign-in-new.html) (`aws signup`, `aws login`)
- [Create a project in AWS Settings](https://docs.aws.amazon.com/accounts/latest/reference/create-project.html) (console only)
- [Lightsail actions, resources and condition keys](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazonlightsail.html)
