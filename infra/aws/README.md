# FoodExploria on AWS, as scripts

Four scripts do what was first done by hand in the AWS console. Each one shows which AWS account it's
about to change and asks before anything that costs money or deletes data. Every script takes
`--dry-run`, which shows what it would do and changes nothing. Start with that.

| Script | What it does |
| --- | --- |
| `setup.sh` | Builds the whole setup, or fills in whatever is missing. Safe to run again. |
| `teardown.sh` | Pauses the site to save money (snapshot, then delete the server), or removes everything. |
| `access.sh` | Gives someone limited access, changes it, lists who has it, or takes it away. |
| `status.sh` | Shows what exists right now and roughly what it costs a month. Changes nothing. |

The policies the scripts use are the JSON files in [`deploy/aws`](../../deploy/aws). The names they use
(bucket, server, Region, domain and so on) default to the live site's, listed at the top of
[`lib.sh`](lib.sh). To use other names, copy [`settings.example.env`](settings.example.env) to
`settings.env` and edit it, or change one for a single run, for example `BUCKET=other-name ./setup.sh --dry-run`.

## Where to run them

**AWS CloudShell is the easiest.** Open the AWS console in the `foodexploria` project and choose the
CloudShell icon at the top. It's already signed in to the project, Region `ap-southeast-2`, and has the AWS
CLI and git. Then:

```bash
git clone https://github.com/nikhil-amin/FoodExploria.git
cd FoodExploria/infra/aws
./status.sh
```

If `jq` is missing there, install it with `sudo dnf install -y jq`.

**On your own computer** you need bash (on Windows, use WSL), [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
and `jq`. Sign in with `aws login` and pick the `foodexploria` project in the browser. No access keys
needed for you. If you have more than one project, add `EXPECTED_ACCOUNT=<the project's account ID>` in
front of a command and the script stops if it's pointed at the wrong one.

## Set it up

```bash
./setup.sh --dry-run          # see what's missing
./setup.sh                    # make it; asks before creating the server ($12 a month)
```

On the live setup today, a dry run should create nothing. It still lists the bucket settings it writes
on every run to match `deploy/aws`; those are the same values you set by hand (the backups rule gets the
ID from the file, with the same 30 days).

Useful extras:

- `--new-app-key` makes a new access key for the app's own IAM user and saves it to a private file in
  your home folder (never in the repo). Put it in the server's `.env`, then delete the file.
- `--github` sets `DEPLOY_HOST`, `DEPLOY_USER`, `APP_DOMAIN` and `DEPLOY_KNOWN_HOSTS` in GitHub for you. It needs the
  GitHub CLI signed in (`gh auth login`). Without it, the script prints the values to paste.
- With `CLOUDFLARE_API_TOKEN` set to a Cloudflare token that can edit DNS for `nikhilamin.com`, it also
  points `foodexploria.nikhilamin.com` at the server. Without it, it prints what to change.

A brand new server still needs the one-time steps on the server itself: run `deploy/server-setup.sh`,
fill in `.env`, add the deploy key and the backup cron. The script lists them at the end, and
[`deploy/README.md`](../../deploy/README.md) has the details.

## Starting from nothing, in someone else's AWS account

`setup.sh` works on an empty AWS account: it creates the bucket and its rules, the app's IAM policy and
user (and key, with `--new-app-key`), the Lightsail server, its firewall and the static IP. A new person
does these parts themselves:

1. Sign up at AWS with an AWS Builder ID, turn on MFA, create a project (for example `foodexploria`) and
   note its Region in AWS Settings > Projects.
2. Fork this repository on GitHub, so the Deploy workflow runs for their server.
3. Copy `settings.example.env` to `settings.env` here and set at least `BUCKET` (bucket names are shared
   by everyone on AWS, so it must be their own), `REGION`, `DOMAIN`, `DNS_ZONE` and `GITHUB_REPO`. If the
   bucket name is taken, `setup.sh` stops and says so.
4. In CloudShell: `./setup.sh --dry-run`, then `./setup.sh --new-app-key --github`.
5. Point their domain at the server (with `CLOUDFLARE_API_TOKEN` it's done for them on Cloudflare).
6. On the server: `deploy/server-setup.sh`, the `.env` (the script prints the values to use), the deploy
   key and its `DEPLOY_SSH_KEY` secret, the first Deploy run and the backup cron, as `deploy/README.md`
   describes.

## Pause it to save money, and bring it back

Lightsail bills a stopped server the same as a running one, so stopping alone saves nothing. Pausing
means: stop the server, take a snapshot, delete the server, release the static IP.

```bash
./teardown.sh --dry-run
./teardown.sh --github        # --github also stops deploys from trying while it's down
```

While paused, the snapshot costs about $0.05 per GB a month (a few dollars at most), the bucket a few
cents, and the site is offline. To bring it back with all its data:

```bash
./setup.sh --from-snapshot foodexploria-20270101-1200 --github
```

The server comes back with its database, `.env`, deploy key and backup cron. It gets a new IP address,
which the script puts in Cloudflare (with the token) and GitHub (with `--github`), or prints for you.

To remove everything instead, run `./teardown.sh --everything`. It pauses first, then asks about the
snapshots, the bucket (every dish photo and backup) and the app's user one at a time. For each, you type
its name to delete it; anything else keeps it. It also removes everyone's access made by `access.sh`.
The AWS project itself is closed in AWS Settings >
Projects.

## Give someone access

There are two ways, and they're for different people.

**Full access, with their own console sign-in.** For someone you'd trust with everything in the project.
In AWS Settings, choose **Team > Invite new team member**, enter their email and pick the `foodexploria`
project. They need an AWS Builder ID, and they have 14 days to accept. A team member can create, change
and delete anything in the project, but can't invite people or touch billing. To take it back, remove them
on the same Team page. AWS's guide only describes doing this in AWS Settings, so it isn't in the
scripts.

**Limited access, from the command line.** For someone who should only look, or only restart the server.
This is what `access.sh` does:

```bash
./access.sh grant ravi                 # viewer
./access.sh grant ravi operator        # change ravi to operator (same key)
./access.sh list                       # who has access, at which level, with which key
./access.sh revoke ravi                # their key stops working right away
```

| Level | Can | Can't |
| --- | --- | --- |
| viewer | See the server's state, metrics, snapshots and IP; list and download dish photos | Change anything |
| operator | All of that, plus start, stop, restart and snapshot the server, upload and delete dish photos | Delete the server, read database backups, change access or see billing |

`grant` makes an IAM user (`foodexploria-ravi`) in a group for that level and an access key, saved to a
private file in your home folder. Send that file to the person privately, then delete your copy. They set
it up with `aws configure --profile foodexploria`. IAM users in a project can only use the command line,
not the console.

Neither level can SSH into the server. To give someone that, add their public key to
`~/.ssh/authorized_keys` on the server, and remove the line to take it away.

## Testing the scripts

```bash
bash infra/aws/test/run-tests.sh
```

This runs every script against a pretend AWS account (`test/fake-aws`), so nothing reaches AWS. It checks
that dry runs change nothing, that a second setup creates nothing new, that teardown keeps what it should
and only deletes what you typed, and that access changes touch only the person's own user. With
`shellcheck` installed it lints the scripts, and with the AWS CLI installed it checks every command the
scripts sent against the CLI's own rules, offline.

## Sources

- [Invite team members to collaborate in AWS Settings](https://docs.aws.amazon.com/accounts/latest/reference/invite-team-members.html)
- [A practical guide to AWS permissions for AI coding agents](https://builder.aws.com/content/3Ly2ztSthDlROc0vMUoWcP1JlxW/a-practical-guide-to-aws-permissions-for-ai-coding-agents) (IAM users in a project are for programmatic access only)
- [Sign in to the new AWS experience](https://docs.aws.amazon.com/accounts/latest/reference/sign-in-new.html) (`aws login`)
- [Lightsail actions, resources and condition keys](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazonlightsail.html)
