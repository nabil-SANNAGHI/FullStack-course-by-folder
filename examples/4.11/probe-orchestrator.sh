#!/usr/bin/env bash
# file: examples/4.11/probe-orchestrator.sh
# This script only prints; save with > probe-orchestrator-output.txt (and -run1).
# Parses pod-probes.yaml for syntax (yq, PyYAML) and runs nested-timeouts.mts twice.
# Run from the repository root; output saved twice (-output.txt, -output-run1.txt).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
f=examples/4.11/pod-probes.yaml
echo '$ bash examples/4.11/probe-orchestrator.sh'
yq -r '.spec.containers[0].startupProbe
  | .periodSeconds * .failureThreshold' $f \
  | sed 's/^/startup budget (s): /'
python3 -I -c 'import sys, yaml
c = yaml.safe_load(open(sys.argv[1]))["spec"]["containers"][0]
for k in ("startupProbe", "livenessProbe", "readinessProbe"):
    print(k, c[k]["httpGet"]["path"])' $f
grace=$(yq -r '.spec.terminationGracePeriodSeconds' $f)
pre=$(yq -r '.spec.containers[0].lifecycle.preStop.exec.command[1]' $f)
env -u NODE_OPTIONS node examples/4.11/nested-timeouts.mts "$grace" "$pre"
env -u NODE_OPTIONS node examples/4.11/nested-timeouts.mts 15 "$pre"
