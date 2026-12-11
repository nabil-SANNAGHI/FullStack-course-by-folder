# file: examples/3.6/actions-app/show-tags.sed
# Shortens the Action IDs and drops the two button attributes that repeat the form's.
s/_ID_[0-9a-f]+/_ID_.../
s/ form(EncType|Method)="[^"]*"//g
