#!/usr/bin/env bash
set -euo pipefail
# Run from root of the pinned Beta checkout, with server dependencies already installed.
dir=$(dirname "$(realpath "$0")")
pw="Synthetic-$(cat /proc/sys/kernel/random/uuid)!Aa1"
id=$(docker run --rm -d -p 127.0.0.1::1433 -e ACCEPT_EULA=Y -e "MSSQL_SA_PASSWORD=$pw" mcr.microsoft.com/mssql/server:2022-latest@sha256:cf8f0ab2ebe61feec2eed2629061a07d247f791c2a8ddda74a4ac9f06a291718)
trap 'docker rm -f "$id" >/dev/null 2>&1 || true' EXIT
port=$(docker port "$id" 1433/tcp)
[[ "$port" =~ ^127\.0\.0\.1:([0-9]+)$ ]]
export AB_PORT=${BASH_REMATCH[1]} AB_PASSWORD="$pw"
for i in $(seq 1 60); do
  if docker exec -e "SQLCMDPASSWORD=$pw" "$id" /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -Q 'CREATE DATABASE [SyntheticSessionAB]' >/dev/null 2>&1; then
    node "$dir/bench.cjs" --run
    exit
  fi
  sleep 2
done
exit 1
