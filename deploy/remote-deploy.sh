#!/bin/sh
# Runs ON THE SERVER (piped over SSH by .gitlab-ci.yml): sh -s -- <image>
# Rolls the live portfolio onto an image that is already in the registry. Swarm starts the new
# version next to the old one and switches once it is healthy, or goes back to the old one.
set -eu

IMAGE="${1:?image}"
SERVICE=bryan-portfolio_web

docker service inspect "$SERVICE" >/dev/null 2>&1 || {
  echo "ERROR: no service $SERVICE. Create it from cognix2/infra: ansible-playbook playbooks/ship.yml -e system=bryan-portfolio"
  exit 1
}

echo "==> Rolling $SERVICE to $IMAGE"
docker service update --quiet --detach=false --with-registry-auth --image "$IMAGE" "$SERVICE"

state=$(docker service inspect -f '{{if .UpdateStatus}}{{.UpdateStatus.State}}{{end}}' "$SERVICE")
running=$(docker service inspect -f '{{.Spec.TaskTemplate.ContainerSpec.Image}}' "$SERVICE")
case "$state" in
  rollback_*|paused) echo "ERROR: the new version was not healthy ($state). Still running $running"; exit 1 ;;
esac
case "$running" in
  "$IMAGE"|"$IMAGE"@*) echo "Live: $running" ;;
  *) echo "ERROR: expected $IMAGE, running $running"; exit 1 ;;
esac
