#!/usr/bin/env bash
# file: examples/3.11/clinic/debug.sh
# Usage: bash examples/3.11/clinic/debug.sh <container> <host-port>
# The four checks of Section 3.11.12, in order, against one container. The container
# needs a --health-cmd for command 3 to report anything but "none".
name=$1 port=$2
echo "1. what the server says"
echo "\$ docker logs $name 2>&1 | head -n 6"
docker logs "$name" 2>&1 | head -n 6
echo "2. what answers inside the container"
echo "\$ docker exec $name node -e 'fetch(\"http://127.0.0.1:3000/api/health\")..."
docker exec "$name" node -e \
  'fetch("http://127.0.0.1:3000/api/health").then((r) => console.log(r.status))'
echo "3. what Docker thinks"
echo "\$ docker inspect --format '{{.State.Health.Status}}' $name"
docker inspect --format '{{.State.Health.Status}}' "$name"
echo "4. what the host sees"
echo "\$ curl -sI --max-time 3 localhost:$port/api/health; echo \"exit code: \$?\""
curl -sI --max-time 3 "localhost:$port/api/health"
echo "exit code: $?"
