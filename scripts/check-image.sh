#!/usr/bin/env bash
# Build one of kb's images and check that its container starts: scripts/check-image.sh ui|api|pipeline
# (make image-check IMAGE=…; CI runs it for each). No pacod-id, database or secrets: the
# services start without them and say that they are not set up.
set -euo pipefail
cd "$(dirname "$0")/.."

which=${1:-}
image="kb-$which:check"
name="kb-check-$which-$$"

fail() { echo "FAILED: $*" >&2; exit 1; }

cleanup() {
	status=$?
	if [ "$status" -ne 0 ]; then docker logs "$name" 2>&1 | tail -50 || true; fi
	docker rm -f "$name" >/dev/null 2>&1 || true
	exit "$status"
}

# start <container port> <health path> <docker run options…>: sets $url once it answers.
start() {
	local port=$1 path=$2
	shift 2
	trap cleanup EXIT
	docker run -d --name "$name" -p "127.0.0.1::$port" "$@" "$image" >/dev/null
	url="http://$(docker port "$name" "$port/tcp" | head -1)"
	for _ in $(seq 1 30); do
		if curl -sf "$url$path" >/dev/null; then return; fi
		sleep 1
	done
	fail "$which does not answer $path"
}

# says <path> <text>: the answer holds the text.
says() {
	local body
	body=$(curl -sf "$url$1") || fail "$1 is not a 2xx"
	case "$body" in *"$2"*) ;; *) fail "$1 says $body, not $2" ;; esac
}

# runs_as <uid>: docker top's ps needs the pid column.
runs_as() {
	local uid
	uid=$(docker top "$name" -o pid,uid | awk 'END { print $2 }')
	[ "$uid" = "$1" ] || fail "runs as uid $uid, not $1"
}

case "$which" in
ui)
	docker build -t "$image" ui
	# Locked down as compose runs it.
	start 3000 /kb/healthz --read-only --tmpfs /tmp:size=16m --cap-drop ALL \
		--security-opt no-new-privileges:true
	says /kb/healthz '"identity":"off"'
	status=$(curl -s -o /dev/null -w '%{http_code}' "$url/kb/login")
	[ "$status" = 503 ] || fail "/kb/login answers $status, not 503 (sign-in is not set up)"
	runs_as 1000
	;;
api)
	docker build -f Dockerfile.api -t "$image" .
	start 8000 /health
	says /health '"ready":false'
	runs_as 10001
	;;
pipeline)
	docker build -t "$image" .
	# Its API loads BGE-M3 when it starts, so here only what it imports, psycopg2 included.
	docker run --rm "$image" kb --help >/dev/null
	docker run --rm "$image" python -c "import pipeline.api, psycopg2"
	# Its own user, who can write what was root's before the image had one, once compose's kb-volumes
	# has run, and RapidOCR's models, which it downloads into its package; but not its code.
	trap 'docker volume rm -f "$name" >/dev/null 2>&1' EXIT
	docker run --rm --user 0:0 -v "$name:/data/kb" "$image" sh -c 'umask 077; mkdir /data/kb/old; echo old >/data/kb/old/file'
	alpine=$(sed -n '/^  kb-volumes:/,/^    image:/s/^    image: *//p' docker-compose.yml)
	docker run --rm --network none -v "$PWD/docker/volumes/own.sh:/own.sh:ro" -v "$name:/own/data/kb" \
		--entrypoint sh "$alpine" /own.sh 10001
	docker run --rm -v "$name:/data/kb" "$image" sh -euc '
		[ "$(id -u)" = 10001 ]
		[ "$(cat /data/kb/old/file)" = old ]
		echo new >/data/kb/old/file
		touch /data/kb/file /model-cache/file
		cd /app/.venv/lib/python*/site-packages/rapidocr/models && touch file
		[ ! -w /app/pipeline ]' || fail "the pipeline's user cannot write its data, or can write its code"
	;;
*)
	echo "usage: scripts/check-image.sh ui|api|pipeline" >&2
	exit 2
	;;
esac
echo "$image: ok"
