#!/usr/bin/env bash
# file: examples/4.11/lab-b-yaml.sh
# Parses acme-orders/server/deploy/pod.yaml for syntax (yq, PyYAML): not a schema check.
# Run from the repository root; output saved twice (-output.txt, -output-run1.txt).
f=acme-orders/server/deploy/pod.yaml
echo '$ bash examples/4.11/lab-b-yaml.sh'
yq -r '.spec.terminationGracePeriodSeconds' $f | sed 's/^/terminationGracePeriodSeconds: /'
python3 -I -c 'import sys, yaml
c = yaml.safe_load(open(sys.argv[1]))["spec"]["containers"][0]
for k in ("startupProbe", "livenessProbe", "readinessProbe"):
    print(k, c[k]["httpGet"]["path"], c[k]["httpGet"]["port"])
print("preStop", *c["lifecycle"]["preStop"]["exec"]["command"])
print("memory", c["resources"]["requests"]["memory"], c["resources"]["limits"]["memory"])' $f
