# file: examples/5.7/exercises/scratch.sh
# Sourced by run-all.sh, repeat.sh and probe-exercise-mutants.sh (Section 5.7.14). The
# exercises import the LIVE acme-orders files (a decorated class needs the compiled
# form, Section 5.3.3), and the compiled files must find `acme-orders` and `@nestjs` by
# walking up to an acme-orders folder. So the build happens in a SCRATCH COPY: the
# live acme-orders sources (no dist), the exercises and the solutions, with links to the
# installed packages. The live tree is never written. After `make_scratch`: $S is the
# folder, $X the compiled examples, `build` compiles (with or without the type check).
root=$PWD
make_scratch() {
  S=$(mktemp -d)
  mkdir -p "$S/examples/5.7" "$S/acme-orders"
  cp -a acme-orders/package.json acme-orders/tsconfig.json acme-orders/src \
    acme-orders/server acme-orders/api-express acme-orders/api-contract \
    acme-orders/api-nest "$S/acme-orders/"
  rm -rf "$S/acme-orders/api-nest/dist"
  cp -a examples/5.7/exercises examples/5.7/solutions "$S/examples/5.7/"
  cp examples/tsconfig.nest.json "$S/examples/"
  ln -s "$root/acme-orders/node_modules" "$S/acme-orders/node_modules"
  ln -s "$root/node_modules" "$S/node_modules"
  X=$S/acme-orders/.exdist/examples/5.7
}
build() { # build [--noCheck]; exit code of tsc
  rm -rf "$S/acme-orders/.exdist"
  (cd "$S" && "$root/node_modules/.bin/tsc" \
    -p examples/5.7/exercises/tsconfig.build.json "$@")
}
