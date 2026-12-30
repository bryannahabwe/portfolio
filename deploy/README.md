# Deploying bryan.umbatech.com

The portfolio is live in one place, built from the `main` branch:

| Address | Host | How it deploys |
|---|---|---|
| https://bryan.umbatech.com | cognix server, Docker Swarm stack `bryan-portfolio` | Push `main` to GitLab `cognix2/myportfolio` → `.gitlab-ci.yml` builds the image and rolls the live service onto it |

The old GitHub Pages copy (bryannahabwe.github.io) is retired. GitHub still hosts the source and
runs a build check on it, so push `main` to both remotes.

The server side (stack, nginx site, certificate, health check) is defined in the infra repo:
`systems/bryan-portfolio.yml` in `cognix2/infra`. This repo only provides the `Dockerfile` and
`container-nginx.conf` (nginx inside the image, with caching rules).

## Go back to an earlier version

In GitLab, open the pipeline of the earlier commit and run its `deploy` job again. If its image has
been cleaned up, run its `build-image` job first.

## Deploy by hand

When CI is unavailable (for example, the group is out of CI minutes), push `main` to GitLab, then
from a clone of the infra repo with the vault password at `~/.config/cognix-infra/vault-pass`:

```bash
ansible-playbook playbooks/build.yml -e system=bryan-portfolio
```

That builds the image and writes its tag to `releases/bryan-portfolio.yml`. Then, from this repo:

```bash
ssh root@SERVER_IP sh -s -- registry.gitlab.com/cognix2/myportfolio:TAG < deploy/remote-deploy.sh
```

## CI setup

`SERVER_IP` and `SERVER_SSH_KEY` (base64) in cognix2/myportfolio → Settings → CI/CD → Variables.
