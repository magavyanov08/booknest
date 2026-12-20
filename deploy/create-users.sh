#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

: "${LIBRARIAN_EMAIL:?Задайте LIBRARIAN_EMAIL}"
: "${LIBRARIAN_PASSWORD:?Задайте LIBRARIAN_PASSWORD}"
: "${MEMBER_EMAIL:?Задайте MEMBER_EMAIL}"
: "${MEMBER_PASSWORD:?Задайте MEMBER_PASSWORD}"

docker compose exec -T \
  -e LIBRARIAN_EMAIL -e LIBRARIAN_PASSWORD -e MEMBER_EMAIL -e MEMBER_PASSWORD \
  api python -m app.cli create-demo-users
