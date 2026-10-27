#!/bin/sh
set -eu

topic="${KAFKA_TOPIC:-claude-console.events}"
case "$topic" in
  ''|.|..|-*|*[!A-Za-z0-9._-]*) echo 'Invalid local Kafka topic name' >&2; exit 1 ;;
esac
[ "${#topic}" -le 249 ] || { echo 'Kafka topic name exceeds 249 characters' >&2; exit 1; }

# The REST proxy does not create missing topics. Provision the local broker
# explicitly; never delete/reset an existing topic or its records.
rpk cluster info --brokers redpanda:9092 >/dev/null
if rpk topic describe "$topic" --brokers redpanda:9092 >/dev/null 2>&1; then
  echo 'Local Kafka topic already exists; retained.'
else
  rpk topic create "$topic" --brokers redpanda:9092 --partitions 1 --replicas 1
  rpk topic describe "$topic" --brokers redpanda:9092 >/dev/null
fi
